import { warung, festoon, cloth } from './heritage'
import * as T from 'three'
import { Batch, bright, canvasTex, glow, group, pi, pick, Point, rnd, tau, wood } from './craft'

const pole = 0x75443b,
  black = 0x362532,
  railing = 0xac734e
const jalur = canvasTex(560, 280, (c) => {
  c.fillStyle = '#fff4d7'
  c.fillRect(0, 0, 560, 280)
  c.fillStyle = '#f32932'
  for (let i = 0; i < 7; i++) c.fillRect(0, i * 40, 560, 20)
  c.fillStyle = '#172575'
  c.fillRect(0, 0, 280, 160)
  c.fillStyle = '#ffd92c'
  c.beginPath()
  c.arc(109, 80, 60, 0, tau)
  c.fill()
  c.fillStyle = '#172575'
  c.beginPath()
  c.arc(122, 80, 53, 0, tau)
  c.fill()
  c.fillStyle = '#ffd92c'
  c.beginPath()
  for (let k = 0; k < 28; k++) {
    const r = k % 2 ? 22 : 53
    c.lineTo(178 + Math.sin((k * pi) / 14) * r, 80 + Math.cos((k * pi) / 14) * r)
  }
  c.fill()
})
export const flagMat = new T.MeshBasicMaterial({ map: jalur, vertexColors:true, side: T.DoubleSide, toneMapped: false })
export function flag(parent: T.Object3D, x: number, y: number, z: number, size: number, rot: number) {
  const geo = new T.PlaneGeometry(size, size / 2, 24, 5).translate(size / 2, -size / 4, 0)
  const folds=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
  geo.setAttribute('color',folds)
  const mesh = new T.Mesh(geo, flagMat)
  mesh.name = 'flag'
  parent.add(mesh)
  mesh.position.set(x, y, z)
  mesh.rotation.y = rot
  return (t: number) => {
    const p = geo.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const u = (i % 25) / 24,
        v = Math.floor(i / 25) / 5
      p.setXYZ(
        i,
        u * size * (0.87 + 0.024 * Math.sin(t * 3)),
        size * (-v * 0.5 - u * 0.105 + 0.037 * u * Math.sin(u * 8 - t * 3)),
        size *
          (0.095 * Math.sin(u * 9 - t * 4 + v * 0.95) + 0.052 * Math.sin(u * 13 - t * 4.3)) *
          Math.sqrt(u),
      )
      const light=.78+u*.25*Math.sin(u*9-t*4+v*.95)
      folds.setXYZ(i,light,light,light*.96)
    }
    folds.needsUpdate=true
    p.needsUpdate = true
  }
}
const interior=canvasTex(384,384,(ctx)=>{
  const light=ctx.createRadialGradient(170,146,0,180,168,236)
  light.addColorStop(0,'#ffdf89')
  light.addColorStop(.48,'#ff901c')
  light.addColorStop(1,'#ad3d09')
  ctx.fillStyle=light
  ctx.fillRect(0,0,384,384)
  ctx.fillStyle='#5d190d66'
  ctx.fillRect(0,295,384,89)
  for(let i=0;i<20;i++) ctx.fillRect(0,i*6,384,2)
  ctx.fillStyle='#401310a0'
  for(let i=0;i<9;i++){
    const x=(i*93)%325
    const h=25+(i*73)%65
    ctx.fillRect(x,295-h,12,h)
    ctx.fillRect(x+3,295-h-11,6,12)
  }
  ctx.fillRect(0,295,384,14)
  ctx.fillRect(0,358,384,24)
  ctx.fillRect(172,0,4,85)
  ctx.beginPath()
  ctx.moveTo(154,80)
  ctx.lineTo(195,80)
  ctx.lineTo(238,110)
  ctx.lineTo(110,110)
  ctx.fill()
  ctx.fillStyle='#fffedd'
  ctx.beginPath()
  ctx.arc(174,113,12,0,pi)
  ctx.fill()
})
const windowLight = new T.MeshBasicMaterial({
  map:interior,vertexColors:true,color:new T.Color(2.4,1.96,1.55),
})

function house(
  parent: T.Object3D,
  x: number,
  z: number,
  rot: number,
  scale: number,
  paint: number,
  roof: number,
  hero = false,
) {
  const home = group(parent, x, 0, z, rot, scale)
  const b = new Batch(home),
    w = new Batch(home, wood),
    windows = new Batch(home,windowLight),
    lights = bright(home)
  // Tidal platform, diagonal braces and belian piles
  for (const xx of [-3.43, -1.72, 0, 1.72, 3.43]) {
    for (const zz of [-2.6, 0.08, 2.3, 3.83]) {
      w.rod([xx, -0.14, zz], [xx + rnd(-0.12, 0.12), 1.57, zz], 0.104, pole, 0.097)
      b.disc(xx, 0.12, zz, 0.113, 0.43, black)
    }
    w.box([xx, 1.26, 0.54], [0.14, 0.17, 6.91], pole)
    if (xx < 3) w.bar([xx, 0.2, 3.82], [xx + 1.72, 1.4, 3.82], 0.093, 0.099, railing)
  }
  for (const zz of [2.3, 3.85]) w.box([0, 1.4, zz], [7.48, 0.15, 0.17], railing)
  for (let i = 0; i < 29; i++) w.box([0, 1.512, -2.88 + i * 0.25], [7.48, 0.127, 0.244], 0xcc936a)
  b.box([0, 2.855, -0.2], [5.97, 2.64, 5.17], black)
  for (let i = 0; i < 28; i++) {
    const px = -2.89 + i * 0.214,
      height = 2.69 + 1.77 * (1 - Math.abs(px) / 3)
    const col = new T.Color(paint).multiplyScalar(rnd(0.69, 1.25))
    b.box([px, 1.558 + height / 2, 2.42], [0.214, height, 0.092], col)
    if (i < 24)
      for (let sign of [-1, 1]) {
        b.box([3.015 * sign, 2.89, -2.66 + i * 0.214], [0.102, 2.67, 0.214], col)
      }
  }
  w.box([0, 4.155, 2.48], [6.28, 0.147, 0.128], railing)
  for (let s of [-1, 1]) w.box([s * 3.042, 2.86, 2.45], [0.129, 2.67, 0.18], railing)
  function window(xx: number, yy: number, width: number, height: number, d: number, side = false) {
    const dims = (w: number, h: number, f: number): Point => (side ? [f, h, w] : [w, h, f])
    const loc = (a: number, y: number, f: number): Point => (side ? [d + f, y, a] : [a, y, d + f])
    b.box(loc(xx, yy, 0), dims(width + 0.23, height + 0.21, 0.09), black)
    windows.box(loc(xx, yy, 0.049), dims(width, height, 0.053), pick([0xffeac7, 0xffdfc7, 0xfffcf5]))
    glow(home, loc(xx, yy, 0.13), 2.22)
    for (const s of [-1, 1]) {
      b.box(loc(xx, yy + s * height * 0.5, 0.084), dims(width + 0.31, 0.083, 0.18), railing)
      b.box(loc(xx + s * width * 0.5, yy, 0.081), dims(0.094, height, 0.17), railing)
      if (!side && width > 1.1) {
        b.box(loc(xx + s * width * 0.75, yy, 0.05), dims(width * 0.35, height, 0.089), 0x446865)
        for (let k = 0; k < 9; k++)
          b.box(
            loc(xx + s * width * 0.75, yy + (k - 4) * 0.12, 0.103),
            dims(width * 0.315, 0.09, 0.034),
            0x3e5856,
          )
      }
    }
    b.box(loc(xx, yy, 0.102), dims(0.052, height, 0.062), pole)
    b.box(loc(xx, yy + 0.15, 0.102), dims(width, 0.049, 0.064), pole)
  }
  window(-1.74, 2.936, 1.18, 1.24, 2.51)
  window(1.73, 2.936, 1.18, 1.24, 2.51)
  for (let k = 0; k < 2; k++) window(-1.46 + 2.25 * k, 2.96, 1.15, 1.2, 3.09, true)
  b.box([0, 2.629, 2.5], [1.11, 2.2, 0.18], black)
  windows.box([-0.17, 2.62, 2.598], [0.55, 2.03, 0.04], 0xf4bd7c)
  windows.build()
  w.box([0.236, 2.58, 2.66], [0.68, 2.108, 0.12], 0x9c6546, [0, 0.34, 0], true)
  for (let s of [-1, 1]) {
    const a: Point = [0, 6.07, 0],
      e: Point = [s * 3.67, 3.94, 0]
    for (let i = 0; i < 12; i++) {
      const zz = -3.26 + 0.537 * i
      const col = new T.Color(roof).multiplyScalar(rnd(0.76, 1.21))
      b.bar([0, 6.07, zz], [s * 3.67, 3.94, zz], 0.12, 0.542, col)
      if (hero)
        for (let k = 0; k < 4; k++)
          b.rod(
            [0, 6.14, zz + 0.13 * k - 0.238],
            [s * 3.67, 4.013, zz + 0.13 * k - 0.238],
            0.023,
            col,
            0.023,
            5,
          )
    }
    for (const zz of [-3.52, 2.97]) {
      a[2] = e[2] = zz
      w.bar(a, e, 0.184, 0.118, 0xe0a97b)
      b.bar([0, 6.156, zz], [s * 3.72, 4.01, zz], 0.055, 0.144, roof)
    }
    b.box([s * 3.65, 3.916, -0.28], [0.094, 0.15, 6.51], railing)
  }
  b.rod([0, 6.112, -3.55], [0, 6.112, 3], 0.102, roof)
  for (let k = 0; k < 4; k++) b.box([0, 4.55 + k * 0.139, 2.52], [1.15 - 0.11 * k, 0.076, 0.111], black)
  // Lean-to roof and verandah
  for (let i = 0; i < 13; i++) {
    const x = -3.42 + 0.57 * i
    b.box(
      [x, 3.96, 3.394],
      [0.573, 0.089, 1.99],
      new T.Color(roof).multiplyScalar(0.76 + 0.22 * Math.sin(6.1 * i)),
      [0.28, 0, 0],
    )
    b.box([x + 0.28, 4.018, 3.394], [0.024, 0.03, 1.99], roof, [0.28, 0, 0])
  }
  w.box([0, 3.649, 4.29], [7.52, 0.122, 0.134], railing)
  for (const xx of [-3.42, -1.03, 1.03, 3.42]) {
    w.box([xx, 2.6, 3.96], [0.095, 2.33, 0.124], 0xc28b61, undefined, true)
    b.bar([xx, 3.04, 3.96], [xx + Math.sign(xx) * 0.47, 3.69, 3.96], 0.069, 0.073, railing)
  }
  for (let s of [-1, 1]) {
    w.box([s * 2.23, 2.432, 3.92], [2.44, 0.087, 0.145], 0xdfb88c)
    for (let k = 0; k < 8; k++) b.box([s * (1.213 + k * 0.268), 1.987, 3.92], [0.053, 0.814, 0.054], railing)
  }
  for (let k = 0; k < 6; k++) w.box([0, 1.451 - 0.25 * k, 4.22 + k * 0.25], [1.49, 0.118, 0.314], 0xe8bd86)
  for (let s of [-1, 1]) w.bar([s * 0.61, 0.021, 5.65], [s * 0.61, 1.53, 4.04], 0.114, 0.13, pole)
  if(!hero) for (let i = 0; i < 9; i++) {
    const px = -3.36 + 0.84 * i
    const y = 3.21 + 0.35 * Math.pow(px / 3.6, 2)
    lights.orb([px, y, 4.31], [0.055, 0.081, 0.055], 0xffe08a, 6)
    glow(home, [px, y, 4.33], 0.64)
  }
  b.rope(
    [
      [-3.63, 3.608, 4.31],
      [0, 3.29, 4.31],
      [3.63, 3.608, 4.31],
    ],
    0.012,
    black,
  )
  if (!hero && x > 0) {
    // Shade the verandah with a striped awning and hang the washing to dry.
    for (let j = 0; j < 19; j++) {
      const px = -3.42 + j * 0.38
      const dye = j % 2 === 0 ? 0xbdc19a : 0x125a59
      b.box([px, 3.96, 3.431], [0.381, 0.04, 1.997], dye, [0.28, 0, 0])
      b.face(
        [
          [px - 0.189, 3.71, 4.423],
          [px + 0.189, 3.71, 4.423],
          [px + 0.189, 3.491, 4.46],
          [px, 3.412, 4.465],
          [px - 0.189, 3.491, 4.46],
        ],
        dye,
      )
    }
    for (let k = 0; k < 5; k++) {
      b.box(
        [1.39 + 0.412 * k, 2.1 + rnd(-0.11, 0.06), 4.08],
        [0.35, rnd(0.69, 0.97), 0.041],
        [0x7483a0, 0xe09354, 0xe4d098, 0x9a4230, 0x757d65][k],
        [0.16, rnd(-0.32, 0.15), 0],
      )
    }
  }
  if (hero) {
    warung(home)
    const awning = new T.Mesh(new T.PlaneGeometry(2.29,.68),cloth)
    awning.position.set(-2.24,2.144,4.04)
    home.add(awning)
    // TV aerial and the sun-faded life ring on the railing.
    b.rod([-1.27, 5.112, -1.22], [-1.29, 7.47, -1.22], 0.025, black)
    b.rod([-2.32, 7.45, -1.22], [-0.39, 7.45, -1.22], 0.021, black)
    for (let i = 0; i < 6; i++) {
      const x = -2.167 + i * 0.316
      b.rod([x, 7.47, -1.65], [x, 7.47, -0.76], 0.021, black)
    }
    for (let i = 0; i < 24; i++) {
      const point = (j: number): Point => [
        2.67 + 0.36 * Math.cos((j * pi) / 12),
        2.13 + 0.36 * Math.sin((j * pi) / 12),
        4.09,
      ]
      b.rod(point(i), point(i + 1), 0.093, i % 6 < 2 ? 0xffebb4 : 0xe94b30)
    }
    for (const x of [-2.97, -2.3]) {
      b.disc(x, 1.77, 3.524, 0.172, 0.42, 0x913c26, 0.284)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.364
        b.rod(
          [x, 1.88, 3.524],
          [x + Math.sin(a) * r, 2.17 + 0.26 * Math.sin(i), 3.524 + Math.cos(a) * r],
          0.089,
          i % 3 ? 0x475428 : 0x275032,
          0.009,
          5,
        )
      }
    }
    w.disc(3.57, 3.144, 3.38, 0.049, 6.44, 0xe0b881)
    b.rope(
      [
        [-3.65, 3, 4.21],
        [-4.73, 2.56, 4.81],
        [-6.6, 3.19, 5.1],
      ],
      0.017,
      black,
    )
    for (let i = 0; i < 6; i++)
      b.box(
        [-3.96 - i * 0.407, 2.19 + rnd(-0.11, 0.06), 4.67 + i * 0.06],
        [0.391, rnd(0.75, 0.94), 0.041],
        pick([0x1a5460, 0xb74937, 0xd07a38, 0xffe9b3]),
        [0.16, rnd(-0.32, 0.15), 0],
      )
    for (let k = 0; k < 3; k++)
      w.box([2.61 + 0.32 * k, 1.88 + 0.29 * (k % 2), 3.163], [0.71, 0.623, 0.61], 0xbf9a7c)
  }
  w.build()
  b.build()
  lights.build()
  if(hero){
    const wave=flag(home,3.57,6.18,3.38,1.835,-rot+.12)
    const lanterns=festoon(home,[-3.59,3.65,4.43],[3.59,3.65,4.43],.21,.404)
    return (t:number)=>{wave(t);lanterns(t)}
  }
}

function palm(b: Batch, x: number, z: number, height: number) {
  const bend = rnd(-0.25, 0.25),
    a = x + bend * height,
    h = height
  const r = h * 0.016
  const trunk = (u: number): Point => [x + bend * h * u * u, h * u, z]
  for (let i = 0; i < 11; i++)
    b.rod(
      trunk(i / 11),
      trunk((i + 1) / 11),
      r * (1.27 - 0.052 * i),
      pick([0x523337, 0x583633, 0x613e3e]),
      r * (1.17 - 0.052 * i),
    )
  for (let i = 0; i < 16; i++) {
    const angle = (tau * i) / 16 + rnd(-0.15, 0.15),
      len = h * rnd(0.235, 0.439)
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      slope = rnd(0.38, 1.15),
      sag = rnd(0.65, 1.15)
    const point = (u: number, w = 0, drop = 0): Point => [
      a + dx * u * len + dz * w,
      h + (slope * u - sag * u * u) * len - drop,
      z + dz * len * u - dx * w,
    ]
    for (let k = 0; k < 6; k++) b.bar(point(k / 6), point((k + 1) / 6), 0.028, 0.03, 0x3a3134)
    const color = pick([0x213136, 0x1e3331, 0x353f2c, 0x364635, 0x383c2b])
    for (let j = 0; j < 25; j++) {
      const t = j * 0.037
      const width = (Math.sin(t * pi) * 0.68 + 0.32) * len * rnd(0.067, 0.124)
      for (let sign of [-1, 1]) {
        const u = t + rnd(0.065, 0.156)
        b.face(
          [
            point(t),
            point(t + 0.069),
            point(u + 0.017, sign * width, width * 0.59),
            point(u - 0.026, sign * width, width * 0.73),
          ],
          color,
        )
      }
    }
  }
}
// Clustered sprays with holes between leaves keep the mangrove skyline fine,
// even in the planar reflection. Each bough uses two crossed, cutout planes.
function foliage(scene:T.Object3D) {
  const map=canvasTex(256,256,(ctx)=>{
    for(let i=0; i<58;i++){
      const angle=i*2.4
      const r=98*Math.sqrt(i/58)
      const x=128+Math.sin(angle)*r, y=128+Math.cos(angle)*r
      for(let k=0;k<18;k++){
        const a=k*2.39+i
        ctx.beginPath()
        ctx.ellipse(x+Math.sin(a)*k*1.38,y+Math.cos(a)*k*1.04,4.6,9.2,a,0,tau)
        ctx.fillStyle=['#e0c881','#a5ceab','#8dbba2','#aaaa77'][(i+k)%4]
        ctx.fill()
      }
    }
  })
  return new Batch(scene,new T.MeshStandardMaterial({
    vertexColors:true,map,alphaTest:.5,side:T.DoubleSide,roughness:1,
  }))
}
function mangroves(b: Batch, leaves: Batch, x: number, z: number, w: number) {
  for (let k = 0; k < 20; k++) {
    const p = x + rnd(-w, w),
      d = z + rnd(-2, 2),
      h = rnd(2.24, 4.54)
    b.rod([p, 0.5, d], [p, h, d], 0.122, black, 0.074)
    for (let i = 0; i < 6; i++)
      b.rope(
        [
          [p, 1.5, d],
          [p + rnd(-0.7, 0.7), 1, d + 0.4],
          [p + rnd(-1.2, 1.2), -0.1, d + rnd(0.61, 1.45)],
        ],
        0.058,
        black,
        4,
        4,
      )
    for (let i = 0; i < 8; i++) {
      const x=p+rnd(-1.37,1.37), y=h+rnd(-.72,.815), z=d+rnd(-1.12,1.12)
      const color = pick([0x2b512f,0x1e3736,0x375637,0x44532b])
      for (let side of [-1,1]) {
        const u=1.45*side
        leaves.face([[x-u,y-1.19,z-1.16],[x+u,y-1.12,z+1.16],
            [x+u,y+1.31,z+1.16],[x-u,y+1.22,z-1.16]],color)
      }
    }
  }
}
export function village(scene: T.Object3D) {
  const plants = new Batch(scene)
  const leaves = foliage(scene)
  const animateFlag = house(scene, -14.48, -16.72, 0.745, 1.06, 0x238481, 0x983e34, true)!
  house(scene, -14.04, -26, 0.88, 0.91, 0x429491, 0x523a4d)
  house(scene, -14.26, -34.6, 0.38, 0.824, 0xc3875d, 0xa22c25)
  house(scene, -16.8, -45, 0.23, 0.93, 0x8d5040, 0x475261)
  house(scene, -25, -13.3, 0.17, 1.08, 0x427878, 0x4c485a)
  house(scene, 27.35, -30.6, -0.82, 1.19, 0x589e94, 0xb63e31)
  house(scene, 25.52, -40, -0.71, 0.866, 0xbd704a, 0x663446)
  house(scene, 37, -28, -0.5, 0.75, 0xd79a61, 0x3a4751)
  house(scene, 44, -22, -0.41, 1.1, 0x35797a, 0x884138)
  for (const p of [
    [-20, -20, 12.5],
    [-17, -18, 10.95],
    [-18, -28, 13],
    [-14, -39, 10.04],
    [-19, -42, 12.4],
    [31, -39, 9.8],
    [26, -38, 8.55],
    [20, -47, 10.8],
    [-23, -12, 13],
    [31, -29, 8.2],
  ])
    palm(plants, p[0], p[1], p[2])
  mangroves(plants,leaves, -18, -28, 5.4)
  mangroves(plants,leaves, 25, -45, 7.5)
  mangroves(plants,leaves, 33, -26, 6)
  for (let k = 0; k < 8; k++) {
    const a = -18 + k * 1.58
    plants.rod([a, -0.1, -21.12], [a + rnd(-0.17, 0.17), 1.48, -21.1], 0.093, black)
  }
  plants.box([-13, 0.96, -21.1], [12.2, 0.22, 1.8], railing)
  plants.rod([-8, -0.1, -19], [-8.08, 1.65, -19], 0.113, pole)
  // A string of working lights between the stilts
  for (let k = 0; k < 3; k++) {
    const p: Point = [17.42 + 4.1 * k, 3.57, -34.88 + 3.8 * k]
    plants.rod([p[0], -0.06, p[2]], p, 0.074, pole, 0.062)
    if (k === 2) break
    const rope: Point[] = [p, [p[0] + 2.05, 2.87, p[2] + 1.9], [p[0] + 4.1, 3.57, p[2] + 3.8]]
    plants.rope(rope, 0.022, black)
    const lights = bright(scene)
    for (let j = 0; j < 7; j++) {
      const t = j / 7,
        y = 2.84 + Math.pow(t * 2 - 1, 2) * 0.693
      const pt: Point = [p[0] + 4.1 * t, y, p[2] + 3.8 * t]
      lights.orb(pt, [0.079, 0.111, 0.079], 0xffe297, 6)
      glow(scene, pt, 1.11)
    }
    lights.build()
  }
  plants.build()
  leaves.build()
  return animateFlag
}

export function islands(scene: T.Object3D) {
  const hills: T.MeshBasicMaterial[] = []
  for (let i = 0; i < 3; i++) {
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      fog: false,
      toneMapped: false,
    })
    hills.push(mat)
    const b = new Batch(scene, mat)
    const rad = 159 - i * 32
    function peak(a: number): Point {
      let height = 0.05 + 0.021 * i
      for (let k = 0; k < 8; k++)
        height += Math.pow(0.574, k) * 0.037 * Math.sin(a * 14 * Math.pow(2.1, k) + i * 7.3 + k * 4)
      const gap = Math.max(0, Math.abs(a + 0.069) - 0.084 - 0.077 * i)
      height = Math.max(-0.001, height * Math.min(1, gap * 2.37) * .73 - .009 * i)
      return [rad * Math.sin(a), rad * height, -rad * Math.cos(a)]
    }
    for (let k = -1260; k < 1260; k++) {
      const p = peak(k / 520),
        q = peak((k + 1) / 520)
      if (p[1] <= .22 && q[1] <= .22) continue
      b.face([[p[0], 0, p[2]], p, q, [q[0], 0, q[2]]], 0xffffff)
    }
    b.build()
  }
  return hills
}
