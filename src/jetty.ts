import * as T from 'three'
import { creel } from './heritage'
import { hemp, patterned, brass as metalFinish } from './surfaces'
import { Batch, bright, canvasTex, glow, group, pi, pick, Point, rnd, shade, tau, vec, wood } from './craft'

function hawser(b: Batch, pts: Point[], radius: number, revs: number) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => vec(...p)))
  const n = Math.round(revs * 8)
  const frames = curve.computeFrenetFrames(n, false)
  for (let strand = 0; strand < 3; strand++) {
    const points: Point[] = []
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        ang = revs * t * tau + (tau * strand) / 3
      points.push(
        curve
          .getPointAt(t)
          .addScaledVector(frames.normals[i], Math.cos(ang) * radius * 0.44)
          .addScaledVector(frames.binormals[i], Math.sin(ang) * radius * 0.44)
          .toArray(),
      )
    }
    b.rope(points, radius * 0.57, [0xc89158, 0xdbab6c, 0xb98051][strand], n, 6)
  }
}

export function buildJetty(scene: T.Scene) {
  const deck = group(scene)
  const w = new Batch(deck, wood),
    b = new Batch(deck),
    cord = new Batch(deck, hemp)
  const cap = canvasTex(256, 256, (c) => {
    c.fillStyle = '#ab6f48'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 57; i++) {
      c.beginPath()
      c.ellipse(129, 122, i * 2.55, i * 2.81, 0, 0, tau)
      c.strokeStyle = pick(['#40251840', '#53221367', '#ffaa7261'])
      c.lineWidth = rnd(0.5, 3)
      c.stroke()
    }
    for (let i = 0; i < 11; i++) {
      const a = rnd(0, tau)
      c.beginPath()
      for (let s = rnd(17, 90); s < 136; s += 6)
        c.lineTo(128 + Math.cos(a) * s + rnd(-3, 3), 129 + Math.sin(a) * s)
      c.strokeStyle = '#34141e'
      c.lineWidth = rnd(1, 2.5)
      c.stroke()
    }
  })
  const capMat = patterned(cap, .004)
  const edge = 0x603e32,
    nail = 0x392733
  for (let s of [-1, 1]) w.box([1.49 * s, 0.8, 3.5], [0.19, 0.28, 7.1], edge)
  for (let i = 0; i < 23; i++) {
    const z = i * 0.323 + 0.16,
      y = 1 + rnd(-0.009, 0.009),
      rot = rnd(-0.003, 0.003)
    const col = pick([0xffddc7, 0xc99e95, 0xd6aca1, 0xf4d4b7, 0xe2bfa2, 0xfadab4])
    w.rounded([rnd(-0.024, 0.024), y - 0.065, z], [rnd(3.76, 3.86), 0.13, 0.313], 0.012, col, [0, rot, 0])
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * 1.475 + rnd(-0.019, 0.019)
        b.disc(x, y + 0.002, z + sz * 0.088, 0.016, 0.005, nail)
        b.disc(x, y + 0.005, z + sz * 0.088, 0.011, 0.004, 0x725349)
      }
      for (let j = 0; j < 6; j++) {
        const start = sx * rnd(1.45, 1.81),
          end = start - sx * rnd(0.14, 0.71),
          p = z + rnd(-0.118, 0.118)
        b.face(
          [
            [start, y + 0.001, p],
            [end, y + 0.001, p + 0.002],
            [start, y + 0.001, p + rnd(0.003, 0.011)],
          ],
          pick([0x532924, 0x855043, 0x653c32]),
        )
      }
    }
  }
  for (let side of [-1, 1]) {
    const path: Point[] = []
    for (let j = 0; j < 4; j++) {
      const z = [0.22, 2.48, 4.79, 6.78][j],
        x = side * 1.88
      const h = 1.78 + rnd(-0.07, 0.05) + (j === 0 ? 0.09 : 0),
        r = j === 1 ? 0.16 : 0.145
      w.disc(x, h * 0.5 - 0.065, z, r * 1.1, h + 0.13, 0xe0b998, r, 17)
      const top = new T.Mesh(new T.CircleGeometry(r, 17), capMat)
      top.rotation.x = -pi / 2
      top.position.set(x, h + 0.002, z)
      deck.add(top)
      b.disc(x, 0.145, z, r * 1.13, 0.39, 0x443336, r * 1.09)
      for (let k = 0; k < 16; k++) {
        const a = (k * tau) / 16,
          t = rnd(0.23, 0.78)
        const u = Math.cos(a),
          v = Math.sin(a)
        b.rod(
          [x + u * r, h, z + r * v],
          [x + u * (r + 0.004 * t), h - t, z + v * (r + 0.004 * t)],
          rnd(0.001, 0.004),
          0x52352d,
          0.001,
          3,
        )
      }
      shade(deck, [x - side * 0.11, 1.013, z], 0.88, 1.2)
      const turns: Point[] = []
      for (let k = 0; k <= 72; k++) {
        const a = (k / 18) * tau
        turns.push([
          x + Math.cos(a) * (r + 0.017),
          h - 0.11 - 0.00215 * k + Math.cos(a) * 0.015,
          z + Math.sin(a) * (r + 0.017),
        ])
      }
      if (j < 2) hawser(cord, turns, 0.022, 29)
      else b.rope(turns, 0.021, 0xc79669, 70)
      if (j > 0) path.push([x - side * 0.146, 1.225, z - 1.12])
      path.push([x - side * 0.144, h - 0.19, z])
    }
    hawser(cord, path.slice(0, 5), 0.038, 27)
    b.rope(path.slice(4), 0.037, 0xcf9c67)
  }
  // A hawser laid on the planks, with one end still running out to the post.
  const coil: Point[] = [
    [-1.8, 1.074, 0.3],
    [-1.51, 1.05, 0.64],
    [-1.48, 1.05, 1.12],
  ]
  for (let k = 0; k < 127; k++) {
    const a = (k / 24) * tau + pi,
      r = 0.458 - 0.00227 * k
    coil.push([-1.057 + Math.cos(a) * r, 1.047 + k * 0.00011, 1.39 + Math.sin(a) * r * 0.77])
  }
  hawser(cord, coil, 0.029, 83)
  shade(deck, [-1.07, 1.025, 1.4], 1.68, 1.48)
  // Bake the contact footprint of the coiled rope and the lamp in deck space.
  const ao = canvasTex(1024,1024, (ctx) => {
    ctx.scale(256,256)
    ctx.translate(2,0)
    ctx.strokeStyle = '#16080b'
    ctx.fillStyle = '#100918'
    ctx.lineCap = 'round'
    for (const radius of [18,6,2]) {
      ctx.filter = 'blur('+radius+'px)'
      ctx.globalAlpha = radius===2 ? .67 : .57
      ctx.lineWidth = .056
      ctx.beginPath()
      for (const [x,,z] of coil) ctx.lineTo(x,z)
      ctx.stroke()
      for (const [x,z,w,d] of [[-1.43,.74,.172,.173],[1.11,.89,.28,.232],
        [-1.88,.22,.16,.145],[1.88,.22,.16,.145],[-1.88,2.48,.17,.17],[1.88,2.48,.17,.17]]){
        ctx.beginPath()
        ctx.ellipse(x,z,w,d,0,0,tau)
        ctx.fill()
      }
    }
  })
  const ground = new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({
    map:ao,transparent:true,depthWrite:false,
  }))
  ground.rotation.x=-pi/2
  ground.position.set(0,1.011,2)
  deck.add(ground)
  cord.build()
  w.build()
  b.build()

  creel(deck)
  const lamp = group(deck, -1.43, 1.015, 0.74, 0, 1.04)
  const frame = new Batch(lamp, metalFinish),
    glass = bright(lamp)
  const red = 0x8d2b20,
    metal = 0x412733,
    brass = 0xd98833
  frame
    .disc(0, 0.051, 0, 0.156, 0.1, red, 0.127, 24)
    .disc(0, 0.014, 0, 0.166, 0.028, metal, 0.164, 24)
    .disc(0, 0.113, 0, 0.12, 0.036, brass, 0.109, 24)
    .disc(0, 0.143, 0, 0.108, 0.026, metal, 0.141, 24)
    .disc(0, 0.439, 0, 0.144, 0.025, brass, 0.14, 24)
    .disc(0, 0.477, 0, 0.158, 0.064, red, 0.073, 24)
    .disc(0, 0.533, 0, 0.069, 0.056, metal, 0.065, 24)
    .disc(0, 0.56, 0, 0.09, 0.01, brass, 0.064, 24)
    .disc(0, 0.577, 0, 0.063, 0.024, red, 0.036, 24)
  glass
    .disc(0, 0.227, 0, 0.096, 0.149, 0xff9221, 0.124, 24)
    .disc(0, 0.36, 0, 0.124, 0.144, 0xe05406, 0.087, 24)
    .orb([0, 0.265, 0.069], [0.052, 0.118, 0.059], 0xfffbc6)
  for (let side of [-1, 1]) {
    frame.rope(
      [
        [side * 0.105, 0.062, 0],
        [side * 0.164, 0.17, 0],
        [side * 0.168, 0.433, 0],
        [side * 0.092, 0.515, 0],
      ],
      0.017,
      red,
    )
    frame.rope([
      [side*.102,.146,.069],[side*.064,.218,.104],[0,.295,.132],
      [-side*.064,.364,.109],[-side*.103,.445,.068],
    ],.005,metal)
    frame.disc(side*.145,.448,0,.027,.034,brass,.026,14)
    frame.rod([side * 0.14, 0.152, 0], [side * 0.13, 0.446, 0], 0.008, brass)
  }
  frame.rope(
    [
      [-0.146, 0.446, 0],
      [-0.154, 0.655, 0],
      [0, 0.783, 0],
      [0.154, 0.655, 0],
      [0.146, 0.446, 0],
    ],
    0.008,
    metal,
    25,
  )
  frame.disc(0,.034,0,.162,.009,brass,.164,36)
  frame.disc(0,.094,0,.141,.007,brass,.14,36)
  frame.disc(0,.454,0,.165,.011,metal,.163,36)
  for (let i=0;i<18;i++) {
    const a=i*tau/18
    frame.rod([.069*Math.cos(a),.516,.069*Math.sin(a)],[.068*Math.cos(a),.549,.068*Math.sin(a)],.006,brass)
  }
  frame.build()
  glass.build()
  glow(lamp, [0, 0.289, 0.139], 1.65)
  shade(deck, [-1.43, 1.022, 0.74], 0.93, 0.91)
  const flame = new T.PointLight(0xff7924, 1.7, 2.65, 1.6)
  flame.position.set(0, 0.3, 0.02)
  lamp.add(flame)
  return (t: number) => {
    flame.intensity = 1.42 + Math.sin(t * 5.1) * 0.083 + Math.sin(t * 11.7) * 0.056
  }
}
