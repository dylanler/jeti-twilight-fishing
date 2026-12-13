import * as T from 'three'
import vertexShader from './world.vert?raw'
import skyShader from './sky.frag?raw'
import seaShader from './sea.frag?raw'

export const sun = new T.Vector3(-0.066, 0.083, -1).normalize()
export const paintedSky = new T.TextureLoader().load('/senja.webp')
const waves = new T.TextureLoader().load('/waves.png')
waves.wrapS = waves.wrapT = T.RepeatWrapping

export function createSea(scene: T.Scene, renderer: T.WebGLRenderer) {
  const mirrorCam = new T.PerspectiveCamera()
  mirrorCam.layers.enable(1)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const shared = {
    period: { value: new T.Vector4(1, 0, 0, 0) },
    time: { value: 0 },
    sun: { value: sun },
    skyMap: { value: paintedSky },
    surface: { value: waves },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 32, 24),
    new T.ShaderMaterial({
      uniforms: shared,
      vertexShader,
      fragmentShader: skyShader,
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  sky.renderOrder = 1001
  sky.layers.set(1)
  const uniforms = {
    ...shared,
    projection: { value: new T.Matrix4() },
    reflection: { value: target.texture },
    floatPos: { value: new T.Vector3(0, 10, 0) },
    pulse: { value: 0 },
    splashAge: { value: 10 },
  }
  const water = new T.Mesh(
    new T.PlaneGeometry(720, 720).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: seaShader,
    }),
  )
  scene.add(sky, water)
  const forward = new T.Vector3()
  const previousDir = new T.Vector3(), previousEye = new T.Vector3()
  const previousPeriod = new T.Vector4()
  let lastSample = -2
  function reflect(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    // The projected mirror remains valid for small float and rod motions.
    cam.getWorldDirection(forward)
    if (shared.time.value - lastSample < .065 && forward.distanceToSquared(previousDir)<.001 &&
        cam.position.distanceToSquared(previousEye)<.02 && shared.period.value.equals(previousPeriod)) return
    previousDir.copy(forward)
    previousEye.copy(cam.position)
    previousPeriod.copy(shared.period.value)
    lastSample=shared.time.value
    mirrorCam.position.copy(cam.position)
    mirrorCam.position.y *= -1
    forward.y *= -1
    mirrorCam.up.set(0, -1, 0)
    mirrorCam.lookAt(forward.add(mirrorCam.position))
    mirrorCam.fov = cam.fov * 1.17
    mirrorCam.aspect = cam.aspect
    mirrorCam.far = cam.far
    mirrorCam.near = cam.near
    mirrorCam.updateProjectionMatrix()
    mirrorCam.updateMatrixWorld()
    uniforms.projection.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    water.visible = false
    renderer.setRenderTarget(target)
    renderer.render(scene, mirrorCam)
    renderer.setRenderTarget(null)
    water.visible = true
  }
  return {
    uniforms,
    reflect,
    resize(w: number, h: number) {
      lastSample = -2
      const scale = Math.min(.78, 1600 / w, 1050 / h)
      target.setSize(Math.ceil(w * scale), Math.ceil(h * scale))
    },
  }
}
