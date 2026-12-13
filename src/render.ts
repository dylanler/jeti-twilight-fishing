import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { sun } from './sea'

// A stable, prefiltered light probe. The lower lobe represents the dark
// mangroves and water. The warm horizon and cool zenith light different facets.
export function illuminate(renderer: T.WebGLRenderer, scene: T.Scene, key: T.DirectionalLight) {
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.025
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.position.set(-7.5, 14, -44)
  key.target.position.set(0, 1.5, -6)
  scene.add(key.target)
  key.castShadow = true
  const shadow = key.shadow
  Object.assign(shadow.camera, { left: -20, right: 20, top: 12, bottom: -12, near: 1, far: 70 })
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.set(2048, 2048)
  shadow.bias = -0.00019
  shadow.normalBias = 0.014
  // Fixed sun and shore geometry. Moving objects receive the map and have
  // separate waterline shadows. Avoid redrawing it for every reflection.
  shadow.autoUpdate = false
  shadow.needsUpdate = true
  if (!renderer.extensions.has('EXT_color_buffer_float')) return
  const probe = new T.Scene()
  const sky = new T.Mesh(new T.SphereGeometry(5, 32, 16), new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { sun: { value: sun } },
    vertexShader: `
      varying vec3 dir;
      void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 dir;
      uniform vec3 sun;
      void main(){
        vec3 n=normalize(dir);
        float h=abs(n.y);
        float glow=max(0.,dot(n,sun));
        vec3 zenith=vec3(.35,.58,1.12);
        vec3 sky=mix(vec3(1.3,.69,.54),zenith,smoothstep(.0,.42,h));
        vec3 shore=mix(vec3(.04,.064,.09),vec3(.08,.21,.29),smoothstep(.08,.5,h));
        vec3 light=mix(shore,sky,smoothstep(-.04,.16,n.y));
        light+=vec3(2.,.75,.19)*(pow(glow,13.)+13.*pow(glow,560.));
        gl_FragColor=vec4(light,1.);
      }`,
  }))
  probe.add(sky)
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(probe, 0, 0.1, 12, { size: 128 }).texture
  pmrem.dispose()
  sky.material.dispose()
  sky.geometry.dispose()
}

const screenVertex = `
  varying vec2 v;
  void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`

// Linear HDR downsample pyramid. Suppress diffuse light in the first level
// before filtering, so small filament lights and glints retain their colour.
export function film(renderer: T.WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const samples = Math.min(4, renderer.capabilities.maxSamples)
  const frame = new T.WebGLRenderTarget(1, 1, { type, samples })
  const mips = [2, 4, 8, 16, 32].map(() => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }))
  const filter = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      source: { value: frame.texture },
      spread: { value: new T.Vector2() },
      first: { value: false },
    },
    vertexShader: screenVertex,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D source;
      uniform vec2 spread;
      uniform bool first;
      vec3 sampleLight(vec2 coord){
        vec3 c=texture2D(source,coord).rgb;
        if(first){
          float peak=max(c.g,max(c.r,c.b));
          c*=smoothstep(1.48,3.25,peak)*min(1.,8./max(peak,.01));
        }
        return c;
      }
      void main(){
        vec2 d=spread, e=vec2(-d.x,d.y);
        vec3 light=sampleLight(v+d)+sampleLight(v-d)+sampleLight(v+e)+sampleLight(v-e);
        gl_FragColor=vec4(light*.25,1.);
      }`,
  })
  const output = new T.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      source: { value: frame.texture },
      glow: { value: mips.map((m) => m.texture) },
    },
    vertexShader: screenVertex,
    fragmentShader: `
      uniform sampler2D source;
      uniform sampler2D glow[5];
      varying vec2 v;
      void main(){
        vec3 col=texture2D(source,v).rgb;
        vec3 bloom=texture2D(glow[0],v).rgb*.12+texture2D(glow[1],v).rgb*.20+
          texture2D(glow[2],v).rgb*.25+texture2D(glow[3],v).rgb*.24+texture2D(glow[4],v).rgb*.19;
        col+=bloom*.268;
        float edge=dot(v-.5,v-.5);
        col*=1.-edge*edge*.98;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        float luma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        gl_FragColor.rgb=mix(vec3(luma),gl_FragColor.rgb,1.095)+vec3(.002,.004,.008)*(1.-luma);
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor.rgb+=(grain-.5)/255.;
      }`,
  })
  const quad = new FullScreenQuad(filter)
  return {
    type, samples, hdr,
    resize(width: number, height: number) {
      if (!hdr) return
      frame.setSize(width, height)
      mips.forEach((m, i) => {
        const scale = 2 ** (i + 1)
        m.setSize(Math.ceil(width / scale), Math.ceil(height / scale))
      })
    },
    draw(scene: T.Scene, camera: T.Camera) {
      if (!hdr) {
        renderer.render(scene, camera)
        return
      }
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      quad.material = filter
      mips.forEach((m, i) => {
        const source = i === 0 ? frame : mips[i-1]
        filter.uniforms.first.value = i === 0
        filter.uniforms.source.value = source.texture
        const radius = i === 0 ? .54 : 1.17
        filter.uniforms.spread.value.set(radius/source.width, radius/source.height)
        renderer.setRenderTarget(m)
        quad.render(renderer)
      })
      renderer.setRenderTarget(null)
      quad.material = output
      quad.render(renderer)
    },
  }
}
