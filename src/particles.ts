import * as T from 'three'
import { rnd, tau } from './craft'

// Sun glitter tracks individual patches of water. Tiny suspended droplets
// use the same material and a ballistic trajectory from each impact.
export function sparkles(parent: T.Scene) {
  const count = 280,
    splashCount = 48
  const seed = Array.from({ length: count }, () => [
    rnd(-10, 10),
    rnd(-18, -0.4),
    rnd(0.22, 1.95),
    rnd(0, tau),
  ])
  const drops = Array.from({ length: splashCount }, () => [rnd(0, tau), rnd(0.23, 2.68), rnd(1.26, 4.42)])
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array((count + splashCount) * 3), 3)
  const sizes = new T.BufferAttribute(new Float32Array(count + splashCount), 1)
  geo.setAttribute('position', positions)
  geo.setAttribute('radius', sizes)
  const mat = new T.ShaderMaterial({
    uniforms: { night: { value: 0 }, screen: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute float radius;
      varying float strength;
      uniform float screen;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(screen*radius/(-p.z),1.,24.);
        strength=min(radius*32.,1.);
      }`,
    fragmentShader: `uniform float night;
      varying float strength;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float a=exp(-dot(p,p)*4.65)*1.57+.42*exp(-abs(p.x*p.y)*28.)*(1.-smoothstep(.12,1.,length(p)));
        gl_FragColor=vec4(mix(vec3(2.4,1.45,.526),vec3(.23,1.47,1.95),night),a*strength);
      }`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  parent.add(points)
  const launch = new T.Vector3()
  let last = 0
  return (t: number, night: number, height: number, age: number, anchor: T.Vector3) => {
    mat.uniforms.night.value = night
    mat.uniforms.screen.value = height
    if (age < last) launch.copy(anchor)
    last = age
    seed.forEach(([x, z, f, phase], i) => {
      const firefly=i%5===0 && Math.abs(x)>2.1
      const fade = firefly ? (.32+night*.86) : (.19+night*.81) + (1-night)*.81*Math.exp(-Math.abs(x+.5)*.32)
      const blink = Math.max(0, Math.cos(phase + f * t)) ** 9
      positions.setXYZ(
        i,
        x + (firefly?.39:.032) * Math.sin(t * f),
        firefly ? 1.23+Math.cos(phase)*.87+Math.sin(t*f)*.31 : .025+.013*Math.sin(f*t),
        z + 0.061 * Math.sin(t + phase),
      )
      sizes.setX(i, (firefly?.23+blink*.74:blink) * fade * .128)
    })
    drops.forEach(([a, speed, rise], j) => {
      const i = j + count
      const y = (rise - 5.4 * age) * age
      positions.setXYZ(i, launch.x + Math.cos(a) * speed * age, y, launch.z + Math.sin(a) * speed * age)
      sizes.setX(i, y < 0 ? 0 : 0.145 * (1 - age))
    })
    positions.needsUpdate = sizes.needsUpdate = true
  }
}

// Shafts of low mist catch the changing sky near the shore. The upper layer
// drifts independently, with a small, faster column at the cookhouse.
export function harbourAir(scene:T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width=256
  canvas.height=128
  const c=canvas.getContext('2d')!
  for(let i=0;i<190;i++) {
    const x=rnd(43,213), y=64+rnd(-26,26)*Math.sin(x/256*Math.PI)
    const g=c.createRadialGradient(x,y,0,x,y,32)
    g.addColorStop(0,'#ffffff42')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle=g
    c.fillRect(x-32,y-32,64,64)
  }
  const map=new T.CanvasTexture(canvas)
  const banks=Array.from({length:17},(_,i)=>{
    const material=new T.SpriteMaterial({map,depthWrite:false,fog:false})
    const puff=new T.Sprite(material)
    const width=rnd(11,24)
    puff.scale.set(width,rnd(1.3,3.1),1)
    puff.position.set((i-8)*4.91,rnd(.14,1.81),rnd(-54,-32))
    scene.add(puff)
    return {puff,x:puff.position.x}
  })
  const steam=Array.from({length:7},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,color:0xffdbba}))
    scene.add(puff)
    return puff
  })
  const warm=new T.Color(0xff904e), cool=new T.Color(0x4873b9), dawn=new T.Color(0xffeadd)
  return (t:number,weights:T.Vector4,scale:number)=>{
    banks.forEach(({puff,x},i)=>{
      puff.position.x=x+3.2*Math.sin(t*.069+i*.82)
      puff.material.color.copy(warm).lerp(cool,weights.z+weights.y*.65).lerp(dawn,weights.w)
      puff.material.opacity=(.096+.2*weights.w)*(.73+.27*Math.cos(i+t*.16))
    })
    steam.forEach((s,i)=>{
      const u=(t*.198+i/steam.length)%1
      s.position.set((-13.43+u*u*2.4+.18*Math.sin(t+i))*scale,5.05+u*2.62,-16.55)
      s.material.opacity=.085*Math.sin(u*Math.PI)
      s.scale.set(.52+u*2.15,.72+u*2.35,1)
      s.material.rotation=.09*Math.sin(t+u*4)
    })
  }
}
