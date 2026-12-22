// Draws the README's GIFs from the mod's own scenes: node scripts/draw-previews.mjs
// Needs Node 22.18 or later, which runs TypeScript as it is.
import { writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

// The mod's imports name no suffix.
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\/(?:[\w-]+\/)*[\w-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context),
})

const { SCENE_COLUMNS, SCENE_ROWS, sceneAt } = await import('../hooks/scenes.ts')

const SCALE = 8
const MARGIN = 1
const GROUND = '#0d1117'
// Hundredths of a second: the mod's own 170 ms.
const DELAY = 17

const word = value => [value & 255, value >> 8]

// GIF's LZW, its codes packed low bit first.
const compress = (pixels, depth) => {
  const clear = 1 << depth
  const bytes = []
  let size = depth + 1
  let table = new Map()
  let next = clear + 2
  let held = 0
  let bits = 0
  const emit = code => {
    held |= code << bits
    bits += size
    while (bits >= 8) {
      bytes.push(held & 255)
      held >>= 8
      bits -= 8
    }
  }

  emit(clear)
  let prefix = pixels[0]
  for (const pixel of pixels.slice(1)) {
    const key = prefix * 256 + pixel
    const known = table.get(key)
    if (known !== undefined) {
      prefix = known
      continue
    }
    emit(prefix)
    if (next < 4096) {
      table.set(key, next)
      if (next === 1 << size && size < 12) {
        size += 1
      }
      next += 1
    } else {
      emit(clear)
      table = new Map()
      next = clear + 2
      size = depth + 1
    }
    prefix = pixel
  }
  emit(prefix)
  emit(clear + 1)
  if (bits > 0) {
    bytes.push(held & 255)
  }

  const blocks = [depth]
  for (let at = 0; at < bytes.length; at += 255) {
    const block = bytes.slice(at, at + 255)
    blocks.push(block.length, ...block)
  }

  return [...blocks, 0]
}

// `frames` are grids of colors, all of one size.
const gif = frames => {
  const rows = frames[0].length
  const columns = frames[0][0].length
  const colors = [...new Set([GROUND, ...frames.flat(2)])]
  const depth = Math.max(2, Math.ceil(Math.log2(colors.length)))
  const indexes = new Map(colors.map((color, index) => [color, index]))
  const width = columns * SCALE
  const height = rows * SCALE
  const bytes = [
    ...Buffer.from('GIF89a'),
    ...word(width), ...word(height), 0xf0 | (depth - 1), 0, 0,
    ...Array.from({ length: 1 << depth }, (_, index) =>
      [1, 3, 5].map(at => parseInt((colors[index] ?? GROUND).slice(at, at + 2), 16)),
    ).flat(),
    // Loops for ever.
    0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0,
  ]

  for (const frame of frames) {
    const pixels = []
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        pixels.push(indexes.get(frame[Math.floor(y / SCALE)][Math.floor(x / SCALE)]))
      }
    }
    bytes.push(0x21, 0xf9, 4, 4, ...word(DELAY), 0, 0)
    bytes.push(0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0)
    for (const byte of compress(pixels, depth)) {
      bytes.push(byte)
    }
  }

  return Buffer.from([...bytes, 0x3b])
}

// Scenes side by side on the ground color.
const frameOf = (cast, tick) =>
  Array.from({ length: SCENE_ROWS - 1 + 2 * MARGIN }, (_, y) =>
    cast.flatMap(([kind, order]) => {
      const scene = sceneAt(kind, order, tick)

      return Array.from(
        { length: SCENE_COLUMNS + 2 * MARGIN },
        (_, x) => scene[y - MARGIN]?.[x - MARGIN] ?? GROUND,
      )
    }),
  )

const draw = (name, cast, ticks) => {
  const frames = Array.from({ length: ticks }, (_, tick) => frameOf(cast, tick))
  const file = new URL(`../assets/${name}.gif`, import.meta.url)
  writeFileSync(file, gif(frames))
  console.log(`${name}.gif`, `${frames.length} frames`)
}

// Each alone runs for a whole number of its scene's rounds, so its loop has no seam.
draw('reading', [['reading', 0]], 36)
draw('writing', [['writing', 1]], 48)
draw('running', [['running', 2]], 24)
draw('searching', [['searching', 3]], 30)
draw('thinking', [['thinking', 4]], 32)
draw(
  'office',
  [['writing', 0], ['searching', 1], ['running', 2], ['reading', 5], ['thinking', 3]],
  72,
)
