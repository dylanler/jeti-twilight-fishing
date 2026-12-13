import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wood, solid, canvasTex } from './surfaces'
export { wood, timber, canvasTex } from './surfaces'

export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const pi = Math.PI
export const tau = 2 * pi
let seed = 452460
export const rnd = (lo = 0, hi = 1) => lo + (hi - lo) * ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296)
export const pick = <A>(a: A[]) => a[Math.floor(rnd() * a.length)]
export type Point = [number, number, number]
export type Tint = string | number | T.Color
const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: new T.Color(4.4, 3.15, 2.2) })
const haze = canvasTex(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.09, '#ffffffac')
  g.addColorStop(0.26, '#ffffff50')
  g.addColorStop(0.6, '#ffffff17')
  g.addColorStop(1, '#ffffff00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const sunburst = new T.SpriteMaterial({
  color: 0xff982e,
  map: haze,
  depthWrite: false,
  blending: T.AdditiveBlending,
  opacity: 0.44,
  toneMapped: false,
  fog: false,
})
export function glow(group: T.Object3D, p: Point, size: number, mat = sunburst) {
  const sprite = new T.Sprite(mat)
  sprite.position.set(...p)
  sprite.scale.setScalar(size)
  group.add(sprite)
  return sprite
}
export function shade(group: T.Object3D, p: Point, w: number, d: number, opacity = 0.86) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: haze,
      color: 0x100713,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  )
  plane.rotation.x = -pi / 2
  plane.position.set(...p)
  group.add(plane)
  return plane
}
const cube = new T.BoxGeometry()
const transforms = new T.Matrix4(),
  quat = new T.Quaternion(),
  up = vec(0, 1, 0)
const cyl = new Map<number, T.CylinderGeometry>()
// Bake all rigid parts into a single vertex-coloured mesh per material.
export class Batch {
  private pos: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private tint = new T.Color()
  constructor(
    public parent: T.Object3D,
    private material: T.Material = solid,
  ) {}
  private shape(
    g: T.BufferGeometry,
    p: T.Vector3,
    q: T.Quaternion,
    scale: T.Vector3,
    c: Tint,
    vertical = false,
    uvSize = scale,
  ) {
    transforms.compose(p, q, scale)
    const v = vec(),
      start = this.pos.length / 3
    const { position, uv } = g.attributes
    const { r, g: green, b } = this.tint.set(c)
    const isWood = this.material === wood
    const ox = isWood ? rnd() : 0,
      oy = isWood ? rnd() : 0
    for (let i = 0; i < position.count; ++i) {
      v.fromBufferAttribute(position, i).applyMatrix4(transforms)
      this.pos.push(v.x, v.y, v.z)
      this.colors.push(r, green, b)
      let u = uv.getX(i),
        w = uv.getY(i)
      if (vertical) [u, w] = [w, u]
      if (isWood) {
        u = ox + u * (vertical ? uvSize.y : uvSize.x) * 0.29
        w = oy + w * (vertical ? uvSize.x * 5 : Math.max(uvSize.z, 0.07)) * 0.98
      }
      this.uv.push(u, w)
    }
    if (g.index) for (let i = 0; i < g.index.count; ++i) this.indices.push(g.index.getX(i) + start)
    else for (let i = 0; i < position.count; i++) this.indices.push(start + i)
    return this
  }
  rounded(p: Point, dim: Point, radius: number, color: Tint, rot: Point = [0, 0, 0]) {
    return this.shape(
      new RoundedBoxGeometry(...dim, 2, radius), vec(...p),
      quat.setFromEuler(new T.Euler(...rot, 'YXZ')), vec(1, 1, 1), color, false, vec(...dim),
    )
  }
  box(p: Point, dim: Point, color: Tint, rot: Point = [0, 0, 0], vertical = false) {
    return this.shape(
      cube,
      vec(...p),
      quat.setFromEuler(new T.Euler(...rot, 'YXZ')),
      vec(...dim),
      color,
      vertical,
    )
  }
  bar(a: Point, b: Point, w: number, d: number, color: Tint) {
    const A = vec(...a),
      B = vec(...b),
      dir = B.clone().sub(A)
    const length = dir.length()
    return this.shape(
      cube,
      A.lerp(B, 0.5),
      quat.setFromUnitVectors(up, dir.normalize()),
      vec(w, length, d),
      color,
      true,
    )
  }
  rod(a: Point, b: Point, r: number, color: Tint, rt = r, sides = 8) {
    const taper = Math.round((rt / r) * 100),
      key = sides * 10000 + taper
    if (!cyl.has(key)) cyl.set(key, new T.CylinderGeometry(taper / 100, 1, 1, sides))
    const A = vec(...a),
      B = vec(...b),
      dir = B.clone().sub(A)
    const l = dir.length()
    return this.shape(
      cyl.get(key)!,
      A.lerp(B, 0.5),
      quat.setFromUnitVectors(up, dir.normalize()),
      vec(r, l, r),
      color,
      true,
    )
  }
  disc(x: number, y: number, z: number, r: number, h: number, c: Tint, r2 = r, sides = 12) {
    return this.rod([x, y - h / 2, z], [x, y + h / 2, z], r, c, r2, sides)
  }
  orb(p: Point, dim: Point, c: Tint, seg = 9) {
    return this.shape(
      new T.SphereGeometry(1, seg, Math.floor(seg * 0.7)),
      vec(...p),
      quat.identity(),
      vec(...dim),
      c,
    )
  }
  face(points: Point[], c: Tint, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const start = this.pos.length / 3
    this.tint.set(c)
    for (let i = 0; i < points.length; i++) {
      this.pos.push(...points[i])
      this.uv.push(uv[2 * i] ?? 0.5, uv[i * 2 + 1] ?? 1)
      this.colors.push(this.tint.r, this.tint.g, this.tint.b)
      if (i >= 2) this.indices.push(start, start + i - 1, start + i)
    }
    return this
  }
  rope(pts: Point[], radius: number, c: Tint, n = 16, sides = 6) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => vec(...p)))
    const tube = new T.TubeGeometry(curve, n, radius, sides)
    return this.shape(tube, vec(), quat.identity(), vec(1, 1, 1), c)
  }
  build() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, this.material)
    mesh.receiveShadow = this.material instanceof T.MeshStandardMaterial
    this.parent.add(mesh)
    return mesh
  }
}
export const bright = (parent: T.Object3D) => new Batch(parent, lit)
export function group(parent: T.Object3D, x = 0, y = 0, z = 0, rotY = 0, scale = 1) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY
  g.scale.setScalar(scale)
  parent.add(g)
  return g
}
