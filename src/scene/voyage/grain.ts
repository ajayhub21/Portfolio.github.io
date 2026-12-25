import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const SIZE = 256

/** Smooth random values that repeat every `cells` steps, so the picture tiles without a seam. */
function tileable(cells: number, rand: () => number) {
  const values = Float32Array.from({ length: cells * cells }, rand)
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  return (u: number, v: number) => {
    const x = u * cells
    const y = v * cells
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = ease(x - x0)
    const fy = ease(y - y0)
    const at = (i: number, j: number) => values[((y0 + j) % cells) * cells + ((x0 + i) % cells)]
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
  }
}

/**
 * One small picture that gives everything its texture, made in code instead of downloaded:
 * red and green hold the slope of rippled water, blue soft cloudy noise, alpha fine grain.
 */
export function createGrain(rand: () => number): DataTexture {
  const count = SIZE * SIZE
  const layers = [new Float32Array(count), new Float32Array(count), new Float32Array(count), new Float32Array(count)]

  // Water: many small waves, mostly rolling towards the viewer so their crests lie across the view, whole numbers of them so the tile repeats.
  const turn = (Math.PI * 2) / SIZE
  for (let wave = 0; wave < 44; wave++) {
    const long = 2 + (wave / 44) ** 1.6 * 24
    const angle = Math.PI / 2 + (rand() - 0.5) * 1.5
    const kx = Math.round(Math.cos(angle) * long)
    const ky = Math.round(Math.sin(angle) * long)
    const size = Math.hypot(kx, ky)
    if (!size) continue
    const strength = size ** -0.2
    const phase = rand() * Math.PI * 2
    // The angle grows evenly along a row, so each sine follows from the last two.
    const step = 2 * Math.cos(kx * turn)
    for (let y = 0; y < SIZE; y++) {
      const start = ky * y * turn + phase
      let now = Math.cos(start)
      let before = Math.cos(start - kx * turn)
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x
        layers[0][i] += (kx / size) * strength * now
        layers[1][i] += (ky / size) * strength * now
        const next = step * now - before
        before = now
        now = next
      }
    }
  }

  const cloudy = [4, 8, 16, 32, 64].map((cells) => tileable(cells, rand))
  const fine = [16, 32, 64, 128].map((cells) => tileable(cells, rand))
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x
      cloudy.forEach((noise, octave) => (layers[2][i] += noise(x / SIZE, y / SIZE) * 0.52 ** octave))
      fine.forEach((noise, octave) => (layers[3][i] += noise(x / SIZE, y / SIZE) * 0.7 ** octave))
    }

  const data = new Uint8Array(count * 4)
  layers.forEach((layer, channel) => {
    let low = Infinity
    let high = -Infinity
    for (const value of layer) {
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
    // Slopes stay centred on flat water; noise uses the full range.
    if (channel < 2) low = -(high = Math.max(high, -low))
    for (let i = 0; i < count; i++) data[i * 4 + channel] = ((layer[i] - low) / (high - low)) * 255
  })
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  // Smaller copies for the distance: this is what keeps far water calm instead of flickering.
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  // Higher settings look barely sharper and more than double the graphics card's work.
  texture.anisotropy = 2
  texture.needsUpdate = true
  return texture
}
