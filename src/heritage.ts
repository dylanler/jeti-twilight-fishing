import * as T from 'three'
import { Batch, bright, canvasTex, glow, group, pi, Point, shade, tau, vec } from './craft'
import { brass, hemp, patterned } from './surfaces'

const gold = '#ffc966'
function blossom(c: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  for (let i = 0; i < 8; i++) {
    c.rotate(pi / 4)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-.42, -.55, 0, -.9)
    c.quadraticCurveTo(.42, -.55, 0, 0)
    c.fillStyle = ink
    c.fill()
    c.beginPath()
    c.arc(.355, -.864, .055, 0, tau)
    c.fillStyle = gold
    c.fill()
  }
  c.beginPath()
  c.arc(0, 0, .2, 0, tau)
  c.fill()
  c.restore()
}

const batik = canvasTex(512, 512, (c) => {
  c.fillStyle = '#07495c'
  c.fillRect(0, 0, 512, 512)
  c.strokeStyle = '#d1bb73'
  c.lineWidth = 2
  for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) {
    const x = i*128, y = j*128
    c.beginPath()
    c.moveTo(x, y+64)
    c.bezierCurveTo(x, y, x+128, y, x+128, y+64)
    c.bezierCurveTo(x+128, y+128, x, y+128, x, y+64)
    c.stroke()
    blossom(c, x+64, y+64, 48, (i+j)%2 ? '#56c4ae' : '#f37d4a')
    blossom(c, x, y, 22, '#ffe3a3')
  }
  for (const offset of [0, 464]) {
    c.fillStyle = '#a33227'
    c.fillRect(0, offset, 512, 48)
    c.fillStyle = gold
    for (const y of [4, 10, 36, 42]) c.fillRect(0, offset+y, 512, 2)
    for (let j = 0; j < 16; j++) blossom(c, j*32, offset+24, 14, '#ffe498')
  }
})
export const cloth = patterned(batik, .001)

export function creel(deck: T.Group) {
  const basket = group(deck, 1.11, 1.025, .89, -.29, .9)
  const weave = new Batch(basket, hemp)
  const dark = 0x57301b, cane = 0xcb8e4b
  const radius = (t: number) => .298 + .073*Math.sin(t*2.52)
  const wall = (a: number, h: number, offset = 0): Point => {
    const r = radius(h)+offset
    return [Math.cos(a)*r, .026+h*.466, .806*Math.sin(a)*r]
  }
  // Alternating over-under strips around the upright rattan stakes.
  const stakes = 44
  for (let j = 0; j < stakes; j++) {
    const a = tau*j/stakes
    weave.rod(wall(a, 0), wall(a, .62), .012, dark)
    weave.rod(wall(a, .62), wall(a, 1), .012, cane)
    for (let i = 0; i < 20; i++) {
      const w = .008*((i+j)%2 ? 1 : -1), y = i/20
      const b = a + tau/stakes
      weave.face([wall(a,y,w),wall(a,y+.047,w),wall(b,y+.047,-w),wall(b,y,-w)],
        i === 3 || i === 16 ? 0x562913 : [0xe3ac6b,0xbf7e44,0xffc670,0xf1b266][(j+3*i)%4])
    }
  }
  for (const h of [0,.065,.975,1.02]) {
    weave.rope(Array.from({length: 49}, (_, i) => wall(tau*i/48,h,.009)), .017, h === 1.02 ? cane : dark, 56)
  }
  for (const s of [-1,1]) {
    const handle: Point[] = []
    for (let i = 0; i <= 24; i++) {
      const a = pi*i/24
      handle.push([Math.cos(a)*.356, .418+.378*Math.sin(a), -.072*Math.sin(a)+s*.014])
    }
    weave.rope(handle,.014,s>0 ? cane : dark,32)
  }
  weave.disc(0,.032,0,.256,.024,dark)
  weave.build()
  const towel = new T.PlaneGeometry(1,1,32,28)
  const pos = towel.attributes.position
  for (let i=0; i<pos.count; i++) {
    const u = pos.getX(i), v = .5-pos.getY(i)
    const fold = .013*Math.sin(u*21+v*2)+.008*Math.cos(u*36)
    pos.setXYZ(i, .038+u*.402-v*.046, .544-.37*Math.pow(Math.abs(v-.54)*1.97,1.6)+fold,
      .226+.144*Math.tanh((v-.42)*5)+fold-.141*u*u)
  }
  towel.computeVertexNormals()
  basket.add(new T.Mesh(towel, cloth))
  shade(deck, [1.1,1.019,.87],1.42,1.09)
  shade(deck, [1.1,1.02,.87],1.04,.77)
}

const silk = canvasTex(1024, 384, (c) => {
  const g = c.createLinearGradient(0,0,0,384)
  for (const [y, col] of [[0,'#61060e'],[.13,'#ca1007'],[.45,'#ff4d09'],
    [.67,'#ff3107'],[.88,'#c90d04'],[1,'#630318']] as const) g.addColorStop(y,col)
  c.fillStyle = g
  c.fillRect(0,0,1024,384)
  for(let i=0; i<38; i++){
    c.fillStyle='#57030050'
    c.fillRect(0,i*10,1024,2)
    c.fillStyle='#ffd38935'
    c.fillRect(0,i*10+2,1024,2)
  }
  c.fillStyle=gold
  for (const y of [38,48,334,344]) c.fillRect(0,y,1024,4)
  for (let i=0; i<16; i++){
    c.fillStyle='#41080a5e'
    c.fillRect(i*64,0,4,384)
    if(i%4===0) blossom(c, i*64,192,86,'#ffac35')
    else for(const y of [74,310]) blossom(c, i*64,y,18,gold)
  }
})
const paper = new T.MeshBasicMaterial({map:silk, vertexColors:true,color:new T.Color(1.64,1.19,.86)})
const shell = new T.SphereGeometry(.5,48,32)
const skin = shell.attributes.position
const hues:number[]=[]
for (let i=0; i<skin.count; i++){
  const a=Math.atan2(skin.getX(i),skin.getZ(i))
  const pleat=1-.024*Math.cos(a*16)
  const shade=.51+.36*Math.cos(a+1.1)+.11*Math.cos(a*16)
  hues.push(.36+shade,shade,shade)
  skin.setXYZ(i,skin.getX(i)*pleat,skin.getY(i)*.77,skin.getZ(i)*pleat)
}

shell.setAttribute('color',new T.Float32BufferAttribute(hues,3))

function lantern(parent: T.Object3D, p: Point, size: number, phase: number) {
  const lamp = group(parent,...p,phase,size)
  lamp.userData.sway = true
  const trim = new Batch(lamp,brass)
  const core = new T.Mesh(shell,paper)
  lamp.add(core)
  core.position.y=-.56
  trim.disc(0,-.116,0,.012,.221,0x271628)
  for (const h of [-.188,-.928]) {
    trim.disc(0,h,0,.173,.073,0x65171c,.173,20)
    for(const dy of [-.032,.032]) trim.disc(0,h+dy,0,.178,.016,0xffb846,.178,20)
  }
  trim.disc(0,-1.018,0,.012,.135,0xffb335)
  trim.orb([0,-1.083,0],[.054,.064,.054],0xff9a24)
  trim.disc(0,-1.283,0,.071,.334,0xe91b0f,.036,16)
  trim.disc(0,-1.144,0,.053,.043,0xffa736)
  trim.build()
  glow(lamp,[0,-.56,.13],1.82)
  return (t: number) => {
    lamp.rotation.z=.064*Math.sin(1.57*t+phase)+.031*Math.sin(2.71*t+phase)
    lamp.rotation.x=.065*Math.cos(1.37*t+phase)
    lamp.rotation.y=phase+.17*Math.sin(.71*t+phase)
  }
}

// Warm pin lights threaded between tanglung, with a catenary-like sag.
export function festoon(parent:T.Object3D, start:Point, end:Point, sag:number, size:number) {
  const cable=new Batch(parent)
  const bulbs=bright(parent)
  const point=(u:number):Point=>{
    const p=vec(...start).lerp(vec(...end),u)
    p.y-=4*sag*u*(1-u)
    return p.toArray()
  }
  cable.rope(Array.from({length:17},(_,i)=>point(i/16)),size*.018,0x261927,44)
  const swing: ((t:number)=>void)[]=[]
  for(let i=1;i<16;i++){
    const p=point(i/16)
    const s=size*(i===8?1.02:.79)
    if(i%4===0){
      swing.push(lantern(parent,p,s,i*.74))
    } else {
      cable.disc(p[0],p[1]-.04*s,p[2],.036*s,.096*s,0x25121a)
      p[1]-=.128*s
      bulbs.orb(p,[.05*s,.068*s,.05*s],0xffce63)
      glow(parent,p,.84*s)
    }
  }
  cable.build()
  bulbs.build()
  return (t:number)=>swing.forEach((move)=>move(t))
}

export function warung(parent:T.Group) {
  const plaque = canvasTex(1024,224,(c)=>{
    c.fillStyle='#063435'
    c.fillRect(0,0,1024,224)
    c.strokeStyle=gold
    c.lineWidth=7
    c.strokeRect(10,10,1004,204)
    c.lineWidth=3
    c.strokeRect(23,23,978,178)
    blossom(c,94,112,62,gold)
    blossom(c,930,112,62,gold)
    c.fillStyle='#ffdfa2'
    c.font='bold 102px Georgia, serif'
    c.textAlign='center'
    c.fillText('WARUNG SENJA',512,149,694)
  })
  const frame = new Batch(parent)
  frame.rounded([0,4.753,2.81],[3.45,.84,.16],.056,0xae6437)
  const sign = new T.Mesh(new T.PlaneGeometry(3.34,.737),new T.MeshStandardMaterial({
    map:plaque,emissiveMap:plaque,emissive:0xffb84b,emissiveIntensity:1.66,roughness:.52,
  }))
  sign.position.set(0,4.753,2.898)
  parent.add(sign)
  for(const s of [-1,1]) {
    // Paired carved bargeboards and projecting finials.
    frame.bar([0,6.06,3.12],[s*3.82,3.85,3.12],.102,.107,0xffcf79)
    frame.bar([0,5.82,3.11],[s*3.53,3.79,3.11],.084,.099,0x3a917f)
    frame.bar([s*3.31,4.14,3.11],[s*3.93,4.37,3.11],.11,.104,0xd98a42)
    for (let j=0;j<16;j++) {
      const x=.126+j*.225
      frame.box([s*x,5.876-x*.58,3.15],[.136,.136,.078],j%2?0xfac068:0x873b23,[0,0,.785])
    }
  }
  frame.disc(0,6.235,3,.064,.633,0xffbf66,.021)
  frame.orb([0,6.302,3],[.103,.13,.105],0xffce7e)
  frame.build()
}
