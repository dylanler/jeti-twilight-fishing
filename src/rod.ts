import * as T from 'three'
import { brass, varnish, hemp } from './surfaces'
import { Batch, canvasTex, group, pi, Point, tau, vec } from './craft'
const amber = 0xf4a33f,
  red = 0xc52318,
  ink = 0x232032,
  silver = 0xe4d2bd

function line(parent: T.Object3D, color: number, radius: number) {
  const path = new T.CatmullRomCurve3([vec(), vec(0, 0, 1), vec(0, 0, 2)])
  const geometry = new T.TubeGeometry(path, 36, radius, 5, false)
  const m = new T.Mesh(geometry, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.86 }))
  m.frustumCulled = false
  parent.add(m)
  return (start: T.Vector3, control: T.Vector3, end: T.Vector3, drawScale: number) => {
    const curve = new T.QuadraticBezierCurve3(start, control, end)
    const frames = curve.computeFrenetFrames(36, false)
    const p = geometry.attributes.position,
      point = vec()
    for (let i = 0; i <= 36; i++) {
      const a = curve.getPoint(i / 36)
      const thickness = Math.max(radius, (5.55 - a.z) * 0.00055 * drawScale)
      for (let j = 0; j < 6; j++) {
        point
          .copy(a)
          .addScaledVector(frames.normals[i], thickness * Math.cos((j * tau) / 5))
          .addScaledVector(frames.binormals[i], thickness * Math.sin((j * tau) / 5))
        p.setXYZ(i * 6 + j, point.x, point.y, point.z)
      }
    }
    p.needsUpdate = true
  }
}
function rodMesh(rod: T.Group) {
  const body = new Batch(rod, varnish),
    metal = new Batch(rod, brass)
  const shaft = (h: number): Point => [0, h, Math.max(0, h - 1) ** 2 * -0.017]
  const radius = (h: number) => 0.016 - 0.00395 * h
  for (let k = 0; k < 38; k++) {
    const a = 0.18 + k * 0.089,
      b = a + 0.09
    body.rod(shaft(a), shaft(b), radius(a), ink, radius(b), 12)
  }
  const handle = (a: number, b: number, r: number, c: number, rt = r) =>
    body.rod([0, a, 0], [0, b, 0], r, c, rt, 18)
  handle(-0.52, 0.014, 0.026, 0x392438)
  handle(-0.47, -0.272, 0.032, amber)
  handle(-0.27, -0.035, 0.029, ink)
  handle(-0.037, 0.246, 0.024, 0x282232)
  handle(0.246, 0.425, 0.025, 0xb87139, 0.021)
  for (let k = 0; k < 11; k++)
    handle(0.251 + 0.015 * k, 0.253 + 0.015 * k, 0.025 - 0.00032 * k, k % 3 === 0 ? 0x683734 : 0xd49954)
  for (let y of [-0.036, 0.025, 0.186, 0.229, 0.242, 0.405, 0.427]) handle(y, y + 0.009, 0.026, amber)
  for (let y of [0.446, 0.524, 0.749, 1.261, 1.994, 2.684, 3.112, 3.475]) {
    const r = radius(y)
    const band = (a: number, w: number, c: number) =>
      body.rod(shaft(y + a), shaft(y + a + w), r + 0.0009, c, r + 0.0008, 12)
    band(0, 0.052, red)
    band(0.006, 0.0063, amber)
    band(-0.009, 0.004, amber)
    band(0.046, 0.009, amber)
  }
  const grip=new Batch(rod,hemp)
  grip.disc(0,.324,0,.026,.151,0x245463,.023,32)
  for(let i=0;i<16;i++) {
    const a=tau*i/16
    const mark=(u:number,h:number):Point=>[Math.sin(u)*(.0323-h*.02),h,Math.cos(u)*(.0323-h*.02)]
    for(const s of [-1,1])
      metal.rod(mark(a,.267),mark(a+s*.39,.356),.001,0xffcc66)
  }
  grip.build()
  for(const y of [.235,.252,.381,.399])metal.disc(0,y,0,.027,.006,amber,.027,32)
  const eyes:{loop:T.Mesh,z:number}[]=[]
  const guideFinish=new T.MeshStandardMaterial({ color: 0xa37241, metalness:.86, roughness:.23 })
  let prev: Point = [-0.069, 0.167, 0.002]
  for (const y of [0.513, 0.776, 1.32, 2.046, 2.738, 3.168, 3.556]) {
    const r = 0.024 - y * 0.0047,
      dy = r * 1.85
    const mid: Point = [-r * 2.22, y, shaft(y)[2]]
    metal.rod(shaft(y - dy), [mid[0] + 0.55 * r, y, mid[2]], 0.0026, amber)
    metal.rod(shaft(y + dy), [mid[0] + 0.55 * r, y, mid[2]], 0.0025, ink)
    const loop = new T.Mesh(
      new T.TorusGeometry(r, 0.0014 + 0.00045 * (3.54 - y), 6, 15),
      guideFinish,
    )
    loop.position.set(...mid)
    loop.rotation.x = pi / 2
    rod.add(loop)
    eyes.push({loop,z:mid[2]})
    metal.rod(prev, mid, 0.00097, 0xffdfaf)
    prev = mid
  }
  // spinning reel
  metal.bar([-0.012, 0.064, 0], [-0.087, 0.072, 0], 0.018, 0.014, silver)
  // Turned brass and black anodised aluminium, winding drum and ratchet.
  const drum=(y:number,r:number,h:number,tint:number,r2=r)=>
    metal.disc(-.087,y,0,r,h,tint,r2,36)
  metal.orb([-.087,.046,0],[.042,.062,.044],0x294453,24)
  drum(-.012,.021,.009,0x002f36,.022)
  drum(-.008,.027,.01,amber,.029)
  drum(.003,.031,.014,ink,.033)
  drum(.015,.033,.01,amber,.036)
  drum(.032,.04,.02,ink,.045)
  drum(.068,.045,.052,0x25434e,.039)
  drum(.094,.04,.008,silver)
  drum(.108,.043,.023,0x152734,.046)
  drum(.126,.047,.014,amber,.045)
  drum(.151,.036,.044,0xa2cbba)
  drum(.173,.04,.009,ink,.045)
  drum(.182,.047,.009,amber)
  drum(.19,.032,.01,ink,.026)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    metal.rod([-.087+.043*Math.cos(a),.10,.043*Math.sin(a)],
      [-.087+.046*Math.cos(a+.12),.117,.046*Math.sin(a+.12)],.0029,amber)
    drum(.133+i*.0025,.0365,.0009,silver)
  }
  metal.rope(
    [
      [-0.133, 0.096, 0],
      [-0.141, 0.173, 0],
      [-0.08, 0.194, 0.043],
      [-0.033, 0.12, 0],
    ],
    0.004,
    silver,
  )
  metal.rod([-0.087, 0.048, 0], [-0.087, 0.048, 0.064], 0.016, silver)
  const crank = group(rod, -0.087, 0.048, 0.062)
  const c = new Batch(crank, brass)
  metal.rod([-.087,.048,.046],[-.087,.048,.06],.023,amber,.023,24)
  metal.rod([-.087,.048,.061],[-.087,.048,.071],.017,ink,.016,24)
  c.rod([0, 0, 0], [0.102, 0.02, 0], 0.011, amber, 0.008)
  c.rod([0.102, 0.02, 0], [0.102, 0.02, 0.049], 0.016, ink)
  c.orb([.102,.02,.049],[.016,.021,.027],0xa35922,16)
  c.disc(0,0,0,.019,.021,amber)
  c.build()
  const shaftMesh = body.build()
  const parts = [shaftMesh,metal.build()]
  // Apply the same cantilever curve to the blank, every guide and the knot.
  // Keeping rest vertices avoids accumulated error on repeated casts.
  const bent = parts.map((part)=>{
    const position=part.geometry.attributes.position as T.BufferAttribute
    const rest=position.clone()
    const normal=part.geometry.attributes.normal as T.BufferAttribute
    const original=normal.clone()
    position.setUsage(T.DynamicDrawUsage)
    normal.setUsage(T.DynamicDrawUsage)
    return {position,rest,normal,original}
  })
  const end=vec(...prev)
  const restZ=end.z
  const span=(y:number)=>Math.max(0,(y-.46)/3.096)
  const bendAt=(u:number)=>.5*u*u*(3-u)
  function flex(amount:number) {
    for (const {position,rest,normal,original} of bent) {
      for (let i=0;i<rest.count;i++) {
        const y=rest.getY(i)
        if(y<.46) continue
        const u=span(y)
        const slope=amount*u*(3-1.5*u)/3.096
        position.setZ(i,rest.getZ(i)-amount*bendAt(u))
        normal.setY(i,original.getY(i)+slope*original.getZ(i))
        normal.setZ(i,original.getZ(i)-slope*original.getY(i))
      }
      position.needsUpdate=normal.needsUpdate=true
    }
    for (const {loop,z} of eyes) {
      const u=span(loop.position.y)
      loop.position.z=z-amount*bendAt(u)
      loop.rotation.x=pi/2-amount*u*(3-1.5*u)/3.096
    }
    end.z=restZ-amount
  }
  return { crank, end, flex }
}

export function makeRod(parent: T.Scene) {
  const rod = group(parent)
  const bob = group(parent)
  const { end, crank, flex } = rodMesh(rod)
  const thread = line(parent, 0xffefd4, 0.0018)
  const b = new Batch(bob)
  // Continuous lathed float with a painted waterline and gleaming varnish.
  const map = canvasTex(512,512,(ctx)=>{
    ctx.fillStyle='#f42814'
    ctx.fillRect(0,0,512,512)
    ctx.fillStyle='#fff2ca'
    ctx.fillRect(0,256,512,256)
    for (const [y,height,ink] of [[186,5,'#6e0a08'],[198,17,'#ffd363'],[220,28,'#151829'],
      [251,3,'#a16126'],[425,6,'#d18430'],[437,75,'#192131']] as const) {
      ctx.fillStyle=ink
      ctx.fillRect(0,y,512,height)
    }
    ctx.fillStyle='#473127'
    ctx.textAlign='center'
    ctx.font='bold 34px serif'
    for (let i=0;i<3;i++) ctx.fillText('S • 5g',84+i*171,335)
  })
  const lacquer = new T.MeshPhysicalMaterial({
    map, color:0xfffcf8, metalness:.08, roughness:.29,clearcoat:1,clearcoatRoughness:.14,
    emissiveMap:map,emissive:0xffedd6,emissiveIntensity:.11,
  })
  const floatMesh=new T.Mesh(new T.SphereGeometry(1,48,36),lacquer)
  floatMesh.scale.set(.049,.082,.049)
  bob.add(floatMesh)
  b.disc(0, 0.091, 0, 0.009, 0.045, ink)
    .disc(0, 0.123, 0, 0.007, 0.056, 0xff3e17)
    .disc(0, 0.153, 0, 0.009, 0.025, amber)
    .disc(0, .145, 0, .0094, .004, ink)
    .disc(0, -0.107, 0, 0.006, 0.091, ink)
    .disc(0, -0.156, 0, 0.007, 0.015, amber)
  b.build()
  const hook = group(bob)
  const h = new Batch(hook,brass)
  h.rod([0, -0.161, 0], [0, -0.245, 0], 0.0019, silver)
  h.rope(
    [
      [0, -0.242, 0],
      [0, -0.294, 0],
      [0.022, -0.31, 0],
      [0.041, -0.301, 0],
      [0.038, -0.277, 0],
    ],
    0.0032,
    silver,
  )
  h.build()
  const yAxis = vec(0, 1, 0),
    tip = vec()
  function update(
    t: number,
    aspect: number,
    pull: number,
    swing: number,
    bend: number,
    aim: number,
    castPos: T.Vector3,
    flight: number,
    spool: number,
    close: number,
  ) {
    const width = Math.min(1.12, aspect / 1.63)
    const slim = T.MathUtils.smoothstep(aspect, 0.48, 1.34)
    const idle = Math.sin(t * 1.3) * 0.012
    rod.position.set(
      (0.415 + 0.146 * (1 - slim) + 0.091 * swing) * width,
      2.309 - 0.165 * (1 - slim) + 0.042 * pull + idle,
      4.918,
    )
    const target = vec(
      (0.525 + 0.276 * (1 - slim) + 0.334 * swing + 1.48 * pull + 0.5 * bend) * width +
        Math.sin(t * 0.875) * 0.022 +
        aim * 0.52,
      3.116 + 1.89 * pull + idle - 0.27 * swing + 0.18 * bend,
      1.711,
    )
    const dir = target.sub(rod.position).normalize()
    rod.quaternion.setFromUnitVectors(yAxis, dir)
    crank.rotation.z = spool+3.39
    flex(.535*bend + .2*swing - .085*pull + .012*Math.sin(1.89*t))
    tip.copy(end).applyQuaternion(rod.quaternion).add(rod.position)
    const scale = 1 + 0.14 * (1 - slim)
    bob.scale.setScalar(scale * (1 + flight * Math.max(0, -castPos.z * 0.113) * (1 - 0.69 * close)))
    bob.position
      .copy(tip)
      .add(vec(-0.034 + 0.055 * Math.sin(t * 1.55), -1.003 - 0.013 * Math.sin(t * 1.11), 0.032))
    bob.position.lerp(castPos, flight)
    bob.rotation.z = Math.sin(t * 1.55) * 0.07 - bend * 0.27 - .37*swing*(1-flight)
    bob.rotation.x = .048*Math.cos(t*1.94)+.77*Math.sin(flight*pi)
    hook.visible = flight < 0.965
    const knot = vec(0, bob.scale.x * 0.162, 0).applyQuaternion(bob.quaternion).add(bob.position)
    const ctrl = tip.clone().lerp(knot, 0.5)
    ctrl.x -= 0.033 + flight * 0.23
    ctrl.y -= flight * (0.53 - bend * 0.55)
    thread(tip, ctrl, knot, 1 - close)
  }
  return { update, bob, rod }
}
