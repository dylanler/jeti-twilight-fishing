import * as T from 'three'
import { film } from './render'

// Retain the image AND depth of the village on slow software WebGL implementations.
// Depth lets the real water, boats, line and float continue to move in front of,
// between, and behind the piles. Free-moving cameras always use the full scene.
export function backdrop(renderer: T.WebGLRenderer, scene: T.Scene) {
  const post = film(renderer)
  const gl = renderer.getContext()
  renderer.setClearAlpha(0)
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software = ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: post.samples,
    type: post.type,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const uniforms = {
    picture: { value: target.texture },
    depth: { value: target.depthTexture },
    offset: { value: 0 },
  }
  const layer = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
      uniform sampler2D picture,depth;
      varying vec2 coord;
      uniform float offset;
      void main(){
        vec2 st=coord+vec2(0.,offset);
        gl_FragDepth=texture2D(depth,st).r;
        vec4 c=texture2D(picture,st);
        gl_FragColor=vec4(c.rgb/max(.001,c.a),1.);
      }`,
    }),
  )
  layer.frustumCulled = false
  layer.renderOrder = -9999
  layer.visible = false
  scene.add(layer)
  let stored = false
  let frame = 0
  function render(camera: T.PerspectiveCamera, changing: boolean, skew: number, reflect: () => void) {
    const stable = post.hdr && software && !changing
    if (
      !software ||
      changing ||
      !stored ||
      target.width !== renderer.domElement.width ||
      target.height !== renderer.domElement.height ||
      frame++ % 18 === 0
    )
      reflect()
    if (stable) {
      const { width, height } = renderer.domElement
      if (!stored || target.width !== width || target.height !== height) {
        target.setSize(width, height)
        camera.layers.set(1)
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
        stored = true
      }
      layer.visible = true
      uniforms.offset.value = skew
      camera.layers.set(0)
    } else {
      stored = false
      camera.layers.enable(1)
    }
    post.draw(scene, camera)
    layer.visible = false
    camera.layers.enable(1)
  }
  return { render, software, resize: post.resize }
}
