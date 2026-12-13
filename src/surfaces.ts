import * as T from 'three'

export function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function tiled(texture: T.Texture) {
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// Derive the finish and grain relief from the same marks as the pigment.
// Roughness is stored in green, height in red, with linear sampling.
function finish(map: T.Texture, amount: number, base: number) {
  const image = map.image as HTMLImageElement | HTMLCanvasElement
  const detail = canvasTex(image.width, image.height, (ctx) => {
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, image.width, image.height)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const light = data[i] * .38 + data[i+1] * .53 + data[i+2] * .09
      data[i] = light
      data[i+1] = base + (156 - light) * amount
    }
    ctx.putImageData(pixels, 0, 0)
  })
  detail.colorSpace = T.NoColorSpace
  return tiled(detail)
}

export const timber = tiled(new T.TextureLoader().load('/timber.webp', (image) => {
  const detail = finish(image, .71, 133)
  wood.roughnessMap = wood.bumpMap = detail
  wood.needsUpdate = true
}))
timber.colorSpace = T.SRGBColorSpace
export const wood = new T.MeshStandardMaterial({
  map: timber, vertexColors: true, side: T.DoubleSide, roughness: .88, bumpScale: .009,
})

let seed = 3497153
const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

function patina(woven: boolean) {
  const pigment = tiled(canvasTex(512, 512, (ctx) => {
    ctx.fillStyle = '#eeeae6'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5000; i++) {
      const x = noise() * 512, y = noise() * 512
      ctx.fillStyle = noise() < .5 ? '#6d4c3517' : '#ffffffad'
      const length = noise() ** 3 * (woven ? 37 : 114)
      ctx.fillRect(x, y, length, .38 + noise() * 1.3)
      if (x + length > 512) ctx.fillRect(x - 512, y, length, 1)
    }
    const pixels = ctx.getImageData(0, 0, 512, 512)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const x = i / 4 % 512, y = Math.floor(i / 2048)
      const thread = Math.sin((x + y * 2) * Math.PI / 4)
      const wear = woven ? thread * 25 : 0
      const grain = (noise()-.5)*32 + wear - Math.pow(noise(), 39)*77
      for (let ch = 0; ch < 3; ch++) pixels.data[i+ch] += grain
    }
    ctx.putImageData(pixels, 0, 0)
  }))
  const detail = finish(pigment, .6, woven ? 245 : 229)
  return { map: pigment, roughnessMap: detail, bumpMap: detail }
}
const paint = patina(false)
const thread = patina(true)
const common = { vertexColors: true, side: T.DoubleSide } as const
export const solid = new T.MeshStandardMaterial({ ...common, ...paint, roughness: .89, bumpScale: .003 })
export const brass = new T.MeshStandardMaterial({
  ...common, ...paint, metalness: .75, roughness: .4, bumpScale: .00018,
})
export const varnish = new T.MeshStandardMaterial({
  ...common, ...paint, metalness: .16, roughness: .35, bumpScale: .00016,
})
export const hemp = new T.MeshStandardMaterial({
  ...common, ...thread, roughness: .98, bumpScale: .0017,
})
export function patterned(map: T.Texture, depth = .002, roughness = .72) {
  const relief = finish(map, .42, 190)
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map, roughnessMap: relief, roughness, bumpMap: relief, bumpScale: depth, side: T.DoubleSide,
  })
}
