import { festoon } from './heritage'
import { sparkles, harbourAir } from './particles'
import { illuminate } from './render'
import { backdrop } from './backdrop'
import * as T from 'three'
import { makeRod } from './rod'
import { createSea, paintedSky } from './sea'
import { village, islands, flagMat } from './kampung'
import { buildJetty } from './jetty'
import { boats } from './boats'
import { Fishing, now } from './game'
import { interfaceFor } from './ui'
import { vec, timber } from './craft'

const game = new Fishing()
const canvas = document.querySelector('canvas')!
const controls = interfaceFor(game, canvas)
const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
const scene = new T.Scene()
const cam = new T.PerspectiveCamera(54, 1, 0.026, 580)
const fog = (scene.fog = new T.FogExp2(0xff866e, 0.012))
const sea = createSea(scene, renderer)
const staticStart = scene.children.length
const hills = islands(scene)
const sunLight = new T.DirectionalLight(0xffba73, 2.7)
illuminate(renderer, scene, sunLight)
const ambient = new T.HemisphereLight(0xffd6ed, 0xad88bb, 1.4)
scene.add(sunLight, ambient)
const jetty = buildJetty(scene)
const shore = new T.Group()
scene.add(shore)
const fly = village(shore)
for (const child of scene.children.slice(staticStart)) {
  child.traverse((object) => {
    if (object instanceof T.Mesh && object.material instanceof T.MeshStandardMaterial) {
      object.castShadow = true
      object.receiveShadow = true
    }
    if (object instanceof T.Light) object.layers.enable(1)
    else if (object.name !== 'flag' && !object.parent?.userData.sway) object.layers.set(1)
  })
}
const cache = backdrop(renderer, scene)
const fleet = boats(scene)
const garland = new T.Group()
scene.add(garland)
const lanterns = festoon(garland,[.91,4.52,1.79],[4.83,4.41,1.21],.70,.401)
const rod = makeRod(scene)
const splash = sparkles(scene)
const air = harbourAir(scene)

const colors = [
  [0xc76764, 0xec7950, 0x9b3d52, 0x452342, 0xffb05b, 0xffe4ee, 0x979ddc],
  [0xc1629e, 0xc6628a, 0x904282, 0x603768, 0xf77d7f, 0xc89dff, 0x9480ff],
  [0x274271, 0x294066, 0x1c325b, 0x11223d, 0x89c2fe, 0x799eff, 0x6273c0],
  [0xffdfcb, 0xf8d2bf, 0xd7bcbc, 0x8c8694, 0xffdec8, 0xfff2e8, 0x99bde5],
].map((row) => row.map((col) => new T.Color(col)))
const lightColors = [
  fog.color,
  ...hills.map((h) => h.color),
  sunLight.color,
  ambient.color,
  ambient.groundColor,
]
const weights = sea.uniforms.period.value
function lighting(dt: number) {
  weights.lerp(
    new T.Vector4(+(game.period === 0), +(game.period === 1), +(game.period === 2), +(game.period === 3)),
    1 - Math.exp(-dt * (cache.software ? 4.9 : 2.5)),
  )
  const amounts = weights.toArray()
  for (let j = 0; j < lightColors.length; j++) {
    const c = lightColors[j].setRGB(0, 0, 0)
    for (let k = 0; k < 4; k++) {
      const a = amounts[k],
        v = colors[k][j]
      c.r += a * v.r
      c.g += a * v.g
      c.b += a * v.b
    }
  }
  flagMat.color.setScalar(0.92 * weights.x + 0.45 * weights.y + 0.15 * weights.z + 0.85 * weights.w)
  fog.density = 0.0095 * weights.x + 0.016 * weights.y + 0.013 * weights.z + 0.032 * weights.w
  sunLight.intensity = 3.95 * weights.x + 2.21 * weights.y + 1.14 * weights.z + 3.33 * weights.w
  ambient.intensity = 0.53 * weights.x + 0.54 * weights.y + 0.82 * weights.z + 0.72 * weights.w
  scene.environmentIntensity = .69 * weights.x + .43 * weights.y + .14 * weights.z + .75 * weights.w
}
function resize() {
  const w = innerWidth,
    h = innerHeight
  cam.aspect = w / h
  garland.position.x = (cam.aspect - 1.61) * 1.53
  // Compress the offshore spacing on portrait displays, keeping the rods,
  // cast distances and foreground objects in world units.
  const portrait = 1-T.MathUtils.smoothstep(cam.aspect,.43,1.36)
  const inset=1-.422*portrait
  shore.scale.x=inset
  sunLight.shadow.needsUpdate=true
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(4600000 / (w * h))))
  renderer.setSize(w, h)
  sea.resize(canvas.width, canvas.height)
  cache.resize(canvas.width, canvas.height)
}
resize()
window.addEventListener('resize', resize)

// Closed-form critically damped motion stays stable across variable frame times.
function spring(initial: T.Vector3) {
  const value = initial.clone(), velocity = vec(), offset = vec(), delta = vec()
  return (target: T.Vector3, frequency: number, dt: number) => {
    const decay = Math.exp(-frequency * dt)
    offset.subVectors(value, target)
    delta.copy(velocity).addScaledVector(offset, frequency)
    value.copy(target).addScaledVector(offset, decay).addScaledVector(delta, dt * decay)
    velocity.addScaledVector(delta, -dt * frequency).multiplyScalar(decay)
    return value
  }
}
const view = spring(vec(1,0,0))
const action = spring(vec())
const track = spring(vec(0,2,1.6))
const smooth = T.MathUtils.smoothstep
let closeWeight = 0
function camera(dt: number, t: number) {
  const modes = view(vec(+(game.camera === 0), +(game.camera === 1), +(game.camera === 2)), cache.software ? 12 : 8.1, dt)
  closeWeight = modes.z
  const slim = 1 - smooth(cam.aspect, 0.55, 1.34)
  const sway = game.sway && !cache.software ? Math.sin(t * .563)*.012 : 0
  const bob = rod.bob.position
  const hook = game.stage === 'reeling' ? Math.exp(-game.elapsed*7) : 0
  const focus = action(vec(game.flight,game.pull,game.bend+.82*hook),11,dt)
  const recoil = game.sway && !cache.software ? focus.z*.055-game.cast*.044 : 0
  const eye = vec(sway*.9,2.62+sway+recoil,5.55)
  const pan = game.aim*slim*focus.x
  const aim = vec(pan*2.56,2.02-slim*.75+sway*2,-4.45)
  const side = vec(3.58,2.41+sway+recoil,4.51)
  const sideAim = vec(-.13+slim*.44+(1.56+game.aim*1.31)*focus.x,1.86-.4*focus.x,-1.06)
  // Track the float's horizontal flight directly, but filter its vertical
  // motion so a strike can duck underwater without taking the camera with it.
  const tracked = track(bob,14,dt)
  const follow = bob.clone().lerp(tracked,.19).add(vec(-.88,0,1.76))
  follow.y = Math.max(.48,T.MathUtils.lerp(bob.y,tracked.y,.73)+.51)
  const target = bob.clone().add(vec(0,.055,0))
  target.y = Math.max(.014,target.y)
  const shake = game.sway ? game.bend*.0041*Math.sin(t*22) : 0
  cam.position.copy(eye).multiplyScalar(modes.x).addScaledVector(side,modes.y).addScaledVector(follow,modes.z)
  const look = aim.multiplyScalar(modes.x).addScaledVector(sideAim,modes.y).addScaledVector(target,modes.z)
  cam.lookAt(look)
  cam.rotation.z += shake
  const lens = game.sway && !cache.software ? focus.y*2.72-focus.x*1.25-focus.z*1.62 : 0
  cam.fov = (54+slim*21+lens)*modes.x+(64+slim*22)*modes.y+(38+slim*14)*modes.z
  cam.updateProjectionMatrix()
  return modes.getComponent(game.camera)<.9999 || game.camera===2 ||
    ((game.camera===1 || Math.abs(pan)>.001) && Math.abs(focus.x-game.flight)>.001)
}
let last = now(),
  t = 0
function draw() {
  requestAnimationFrame(draw)
  const stamp = now()
  const dt = Math.min(0.45, stamp - last)
  last = stamp
  if (document.hidden || !timber.image || !paintedSky.image) return
  t += dt
  game.update(dt, t)
  controls()
  lighting(dt)
  jetty(t)
  fly(t)
  fleet(t)
  lanterns(t)
  rod.update(
    t,
    cam.aspect,
    game.pull,
    game.cast,
    game.bend,
    game.aim,
    game.position,
    game.flight,
    game.spool,
    closeWeight,
  )
  const moving = camera(dt, t)
  sea.uniforms.time.value = t
  sea.uniforms.floatPos.value.copy(rod.bob.position)
  sea.uniforms.pulse.value = game.dip * 6
  sea.uniforms.splashAge.value = game.impact
  air(t,weights,shore.scale.x)
  splash(t, weights.z + weights.y * 0.65, canvas.height, game.impact, rod.bob.position)
  const skew = game.sway && cache.software ? 0.00054 * Math.sin(t * 0.563) : 0
  cache.render(cam, moving || weights.getComponent(game.period) < 0.999, skew, () => sea.reflect(renderer, cam))
}
requestAnimationFrame(draw)
