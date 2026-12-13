import * as T from 'three'
import { Batch, bright, canvasTex, glow, group, pi, Point, rnd, shade, tau } from './craft'
import { flag } from './kampung'

function sampan(
  parent: T.Object3D,
  x: number,
  z: number,
  rot: number,
  scale: number,
  color: number,
  trim: number,
  main = false,
  trawler = false,
) {
  const hull = group(parent, x, 0, z, rot, scale)
  const b = new Batch(hull),
    lit = bright(hull)
  const dark = 0x352734,
    teak = 0xa3643e,
    yellow = 0xffb326
  const point = (u: number, s: number, v: number): Point => {
    const f = Math.abs(u),
      width = (0.858 - f * f * 0.606 - Math.max(0, f - 0.72) * 0.71) * (1 - Math.pow(1 - v, 3) * 0.38)
    return [u * (2.93 + 0.268 * v), -0.154 + v * (0.711 + 0.572 * f ** 3 - (u > 0 ? 0.23 * f : 0)), width * s]
  }
  const bands = [0, 0.37, 0.43, 0.786, 0.9, 1]
  for (let k = 0; k < 20; k++) {
    const a = k * 0.1 - 1,
      e = a + 0.1
    for (const s of [-1, 1]) {
      const colors = [0x583035, 0xf9bf69, color, trim, color]
      for (let j = 0; j < 5; j++) {
        const v = bands[j],
          w = bands[j + 1]
        b.face([point(a, s, v), point(a, s, w), point(e, s, w), point(e, s, v)], colors[j])
      }
      b.rod(point(a, s, 1), point(e, s, 1), 0.037, yellow)
      if (k % 2 === 0) b.rod(point(a, s, 0.98), point(a, s * 0.66, 0.17), 0.032, teak)
    }
    b.face([point(a, 1, 0.32), point(a, -1, 0.32), point(e, -1, 0.32), point(e, 1, 0.32)], teak)
  }
  for (const s of [-1, 1]) {
    b.rod(point(s, 0, 0), point(s, 0, 1), 0.101, trim, 0.069)
    b.rod(point(s * 0.98, -1, 1), point(s * 0.98, 1, 1), 0.09, dark)
  }
  for (let k = 0; k < 5; k++) {
    const u = (k - 2) * 0.35
    b.bar(point(u, -1, 0.908), point(u, 1, 0.908), 0.22, 0.071, teak)
  }
  const tyre = new T.TorusGeometry(0.163, 0.056, 12, 28)
  const tyreMat = new T.MeshStandardMaterial({ color: 0x24212e, roughness:.77 })
  for (const k of [-0.55, 0.11, 0.62]) {
    const p = point(k, 1, 0.71)
    const t = new T.Mesh(tyre, tyreMat)
    hull.add(t)
    t.position.set(p[0], p[1], p[2] + 0.069)
    t.rotation.y = k * 0.65
    b.rod([p[0], p[1] + 0.11, p[2] + 0.078], point(k, 1, 1), 0.018, teak)
  }
  if (trawler) {
    b.box([0.69, 1, 0], [1.76, 1.04, 1.29], 0xffdc91)
    b.box([0.69, 1.589, 0], [2.09, 0.136, 1.59], trim)
    for (let i = 0; i < 3; i++) lit.box([0.14 + i * 0.473, 1.246, 0.656], [0.377, 0.404, 0.044], 0xffae43)
    glow(hull, [0.69, 1.35, 0.76], 1.56)
    for (const p of [-1.25, 1.48]) {
      b.rod([p, 0.42, 0], [p, 3.263, 0], 0.036, dark)
      b.rod([p - 1, 2.73, 0], [p + 0.99, 2.73, 0], 0.042, dark)
      b.rod([p, 3.23, 0], [2.76, 0.67, 0], 0.014, dark)
      b.rod([p, 3.23, 0], [-2.85, 0.85, 0], 0.017, dark)
      lit.orb([p, 3.29, 0], [0.057, 0.075, 0.057], 0xff9531)
    }
  } else {
    // Outboard motor, fuel tank and oar
    b.rounded([2.235, 0.692, 0], [0.451, 0.515, 0.419], .095, dark, [0, 0, 0.15])
    b.rounded([2.23, 0.787, 0], [0.464, 0.101, 0.428], .048, trim, [0, 0, 0.15])
    b.bar([2.2, 0.549, 0], [3.57, 0.061, 0], 0.066, 0.098, dark)
    b.rounded([1.58, 0.556, 0.17], [0.486, 0.438, 0.5], .065, trim)
    b.rod([-1.21, 0.738, 0.32], [1.535, 0.714, -0.54], 0.036, teak)
    b.rod([-2.92, 0.965, 0], [-2.84, 1.45, 0], 0.038, teak)
    b.rod([-2.95, 0.841, 0], [-2.85, 1.27, 0], 0.061, trim)
  }
  if (main) {
    b.rod([1.728, 0.425, 0], [1.83, 2.971, 0], 0.03, teak)
    b.rope(
      [
        [1.825, 2.641, 0],
        [0.66, 1.83, 0],
        [-1.94, 0.71, 0],
      ],
      0.013,
      dark,
    )
    lit.orb([1.792, 1.595, 0.021], [0.091, 0.12, 0.094], 0xffcc5c)
    glow(hull, [1.79, 1.61, 0.067], 1.545)
    b.bar([-2.24, 0.62, 0.4], [-2.24, 1.1, 0.4], 0.048, 0.042, teak)
    lit.orb([-2.24, 1.138, 0.4], [0.078, 0.1, 0.078], 0xffe07b)
    glow(hull, [-2.24, 1.138, 0.51], 1.45)
  }
  if (main || (x < 0 && z > -11)) {
    // A long-tail fishing sampan with a lashed bow, registration board,
    // cork floats, net and an awning bent over a pair of bamboo hoops.
    const bow=main?0xffba32:0x43beb7
    b.rod([-3.13,.58,0],[-3.32,1.42,0],.089,teak,.041,14)
    for(let i=0;i<8;i++)
      b.disc(-3.295+.008*i,1.328-i*.028,0,.066,i%2?.027:.018,i%3?trim:yellow)
    b.rope([[-3.32,1.38,0],[-3.22,.968,.104],[-2.8,.68,.24],[-2.41,.61,.46]],.027,bow)
    for(const s of [-1,1]) {
      for(let j=0;j<19;j++) {
        const a=j*.1-.96
        for (const y of [.49,.705])
          b.rod(point(a,s,y),point(a+.1,s,y),.008,dark)
      }
    }
    const board=canvasTex(448,96,(ctx)=>{
      ctx.fillStyle='#0b333c'
      ctx.fillRect(0,0,448,96)
      ctx.lineWidth=6
      ctx.strokeStyle='#ffc870'
      ctx.strokeRect(2,2,444,92)
      ctx.fillStyle='#fff1bd'
      ctx.font='bold 72px sans-serif'
      ctx.textAlign='center'
      ctx.fillText(main?'SLF 2086':'SLF 1965',224,74)
    })
    const reg=new T.Mesh(new T.PlaneGeometry(1.19,.254),new T.MeshStandardMaterial({
      map:board,roughness:.62,emissiveMap:board,emissive:0xffcf7f,emissiveIntensity:.57,
    }))
    hull.add(reg)
    reg.position.set(-.757,.338,.852)
    reg.rotation.y=-.105
    const rig=new Batch(hull)
    const twine=0x899378
    const net=(t:number,v:number):Point=>[.636+1.05*t+.11*v,.61+.12*t-.47*v-.16*Math.sin(t*pi),.908-.136*t+.041*Math.sin(v*pi)]
    for(let i=0;i<14;i++) {
      const t=i/13
      rig.rod(net(t,0),net(t,1),.009,twine)
      if(i%2===0)rig.orb(net(t,0),[.074,.071,.079],i%4?0xf25216:0xffd276,12)
    }
    for(let i=0;i<6;i++)
      rig.rope([net(0,i/5),net(.5,i/5),net(1,i/5)],.009,twine,10)
    for (const u of [-1.48,-1.02]) {
      rig.disc(u,.642,.161,.282,.311,0x9d5223,.22,16)
      rig.disc(u,.825,.161,.232,.043,yellow,.232,16)
    }
    if (main) {
      const arch=(x:number,t:number):Point=>[x,1.449+.208*Math.sin(t*pi),t*1.64-.82]
      for(const x of [.04,1.58]){
        for(const s of [-1,1])rig.rod([x,.46,.61*s],[x,1.46,.81*s],.032,teak)
        rig.rope([arch(x,0),arch(x,.5),arch(x,1)],.036,teak,12)
      }
      const shadeCloth = new Batch(hull)
      for(let i=0;i<9;i++){
        const a=i*.212-.12, end=a+.213, stripe=i%2?0x157572:0xf5c97c
        for(let j=0;j<8;j++) {
          const t=j/8
          shadeCloth.face([arch(a,t),arch(end,t),arch(end,t+.125),arch(a,t+.125)],stripe)
        }
        shadeCloth.face([arch(a,1),arch(end,1),[end,1.33,.824],[a+.106,1.276,.829],[a,1.33,.824]],stripe)
      }
      shadeCloth.build()
      for (let i=0;i<5;i++) {
        const p:Point=[.04+i*.385,1.319-.16*Math.sin(i*pi*.25),.856]
        lit.orb(p,[.035,.051,.035],0xffb042,8)
      }
      rig.rope([[.04,1.357,.832],[.8,1.21,.863],[1.58,1.357,.832]],.013,dark)
    }
    rig.build()
  }
  const fly = main ? flag(hull, 1.82, 2.899, 0, 1.09, -rot) : null
  b.build()
  lit.build()
  const shadow = shade(parent, [x, 0.013, z], 11.29 * scale, 3.96 * scale)
  shadow.rotation.order = 'YXZ'
  shadow.rotation.y = rot
  return (t: number) => {
    hull.position.y = 0.042 * Math.sin(t * 1.6 + x)
    hull.rotation.x = 0.044 * Math.sin(t * 1.14 + z)
    hull.rotation.z = 0.015 * Math.sin(t * 1.53 + x)
    if (fly) fly(t)
  }
}

function eagle(scene: T.Scene, index: number) {
  const bird = group(scene)
  const body = new Batch(bird)
  const feather = 0x2b202e
  body.orb([0, 0, 0], [0.105, 0.078, 0.32], feather, 6)
  body.face(
    [
      [-0.18, 0, 0.37],
      [0.18, 0, 0.37],
      [0.054, 0, 0.051],
      [-0.054, 0, 0.051],
    ],
    feather,
  )
  body.build()
  const wings = [-1, 1].map((side) => {
    const w = new Batch(bird)
    w.face(
      [
        [0, 0, 0.142],
        [0, 0, -0.11],
        [0.48 * side, 0.19, -0.17],
        [0.56 * side, 0.18, 0.104],
      ],
      feather,
    )
    w.face(
      [
        [0.48 * side, 0.19, -0.17],
        [0.804 * side, 0.147, -0.108],
        [1.04 * side, -0.031, 0.132],
        [0.51 * side, 0.18, 0.104],
      ],
      feather,
    )
    for (let j = 0; j < 5; j++)
      w.face(
        [
          [0.733 * side, 0.145, -0.11 + j * 0.047],
          [0.72 * side, 0.138, -0.031 + j * 0.048],
          [(1.093 - 0.013 * j) * side, -0.066, -0.055 + j * 0.066],
        ],
        feather,
      )
    return w.build()
  })
  const r = rnd(4, 8.94),
    x = index < 3 ? -11 + index * 3.4 : 7.5 + (index - 3) * 2.5
  const h = index < 3 ? 12.47 + index * 1.977 : rnd(11.5, 16)
  return (t: number) => {
    const a = t * 0.127 + index * 0.82 - 0.8
    bird.position.set(x + r * Math.sin(a), h + 0.77 * Math.sin(2 * a), -43 - index * 2 + r * Math.cos(a))
    bird.rotation.y = a * -0.83 - 0.33
    bird.rotation.z = 0.32 * Math.cos(a)
    wings.forEach(
      (w, i) =>
        (w.rotation.z =
          (i * 2 - 1) *
          (0.114 + Math.sin(t * 3.74 + index) * 0.364 * Math.pow(Math.max(0, Math.cos(a * 3)), 4))),
    )
  }
}

export function boats(scene: T.Scene) {
  const motion = [
    sampan(scene, 8.1, -10.1, -0.56, 0.86, 0x10868e, 0xeb4328, true),
    sampan(scene, -7.835, -10.55, 0.514, 0.742, 0xb42b21, 0x168390),
    sampan(scene, 12.52, -28.6, 0.34, 0.86, 0xd94422, 0x2e7d80),
    sampan(scene, -12.63, -45.64, -0.144, 0.807, 0x168890, 0xdc4343),
    sampan(scene, 3.21, -59.5, 0.29, 0.87, 0x6c3035, 0x39686c, false, true),
    sampan(scene, 19.7, -79, -0.52, 0.94, 0xb83236, 0x384d76, false, true),
    sampan(scene, -20.5, -85, -0.57, 1.16, 0xcd3331, 0x257684, false, true),
    ...Array.from({ length: 6 }, (_, i) => eagle(scene, i)),
  ]
  const posts = new Batch(scene)
  for (const [x, z, h] of [
    [10.7, -8.5, 1.76],
    [-6.13, -9.65, 1.34],
    [11.38, -9.86, 1.03],
  ]) {
    posts.rod([x, -0.11, z], [x + 0.061, h, z], 0.11, 0x633e33, 0.083)
    posts.disc(x + 0.047, h - 0.241, z, 0.101, 0.11, 0xb08155)
  }
  posts.rope(
    [
      [10.74, 1.54, -8.5],
      [10.15, 0.851, -8.54],
      [9.87, 0.612, -9.12],
    ],
    0.027,
    0xb88556,
  )
  posts.rope([[-6.1,1.19,-9.65],[-5.895,.66,-10.22],[-5.74,.48,-11.46]],.026,0xa47743)
  posts.build()
  return (time: number) => motion.forEach((m) => m(time))
}
