import type { Kind } from '../types'
import { HEAD_ROWS, PEOPLE } from './people'
import type { Grid, Palette, Person } from './people'

export const SCENE_COLUMNS = 16
// Seven rows of picture and a last one that is always empty: it keeps a scene
// off the head of the person in the row below.
export const SCENE_ROWS = 8

// A color, or null where the terminal shows through.
export type Pixel = string | null
export type Pixels = Pixel[][]
export type Span = { text: string; color?: string; backgroundColor?: string }

const PROPS: Palette = {
  // Desk, screen and its frame
  d: '#9a6a43',
  m: '#8c94a6',
  n: '#1b2338',
  // Paper, print and cover
  p: '#f3ecd9',
  q: '#b3a78c',
  c: '#b8433b',
  // Steel, wood, anvil, hot iron, spark
  g: '#c3cad6',
  h: '#b07a45',
  a: '#69718a',
  o: '#ff7a33',
  y: '#ffd24a',
  // Lens and its ring
  l: '#c9efff',
  r: '#e8b84a',
  // Thought bubble and its dots
  w: '#dfe6f2',
  k: '#4d5876',
}

const CODE = ['#7fd4ff', '#ffcf6b', '#9be38a', '#ff9fc2', '#c7b3ff']
const CODE_WIDTHS = [4, 2, 5, 3, 4, 2, 5, 1]
const BOOKS = ['#7d3a34', '#365a82', '#8a6a30', '#3f6a4b', '#5d4878', '#805035']

const pick = <T>(list: readonly T[], index: number): T =>
  list[index % list.length] as T

export const personAt = (order: number): Person => pick(PEOPLE, order)

type Canvas = {
  dot: (x: number, y: number, color: string | undefined) => void
  // `letters` read in the props' colors, then the person's.
  stamp: (x: number, y: number, grid: Grid) => void
}

const reading = ({ dot, stamp }: Canvas, tick: number): void => {
  const page = Math.floor(tick / 18)
  const turn = tick % 18

  stamp(8, 2, ['ppp.ppp', page % 2 ? 'pqqcqpp' : 'pqpcqqp', page % 2 ? 'pqpcqqp' : 'pqqcpqp', 'ccccccc'])
  stamp(6, 4, ['.F', 'UF'])

  // A leaf goes over from right to left.
  if (turn < 4) {
    const x = pick([13, 12, 10, 9], turn)
    const top = turn === 0 || turn === 3 ? 1 : 0
    for (let y = top; y < top + 3; y += 1) {
      dot(x, y, PROPS.p)
    }
  }
}

const writing = ({ dot, stamp }: Canvas, tick: number): void => {
  stamp(9, 0, ['mmmmmmm', 'mnnnnnm', 'mnnnnnm', 'mnnnnnm', 'mmmmmmm', '...m...'])
  stamp(7, 6, ['ddddddddd'])
  stamp(8, 5, ['gg'])
  stamp(6, 4, tick % 2 ? ['.F', 'U.'] : ['..', 'UF'])

  // The last line is being typed, the two before it have scrolled up.
  const line = Math.floor(tick / 6) + 2

  for (let row = 0; row < 3; row += 1) {
    const index = line - 2 + row
    const width = pick(CODE_WIDTHS, index)
    const typed = row === 2 ? Math.min(width, tick % 6) : width

    for (let x = 0; x < typed; x += 1) {
      dot(10 + x, 1 + row, pick(CODE, index + (x > 1 ? 1 : 0)))
    }
  }
}

const running = ({ dot, stamp }: Canvas, tick: number): void => {
  const beat = tick % 6

  stamp(10, 5, ['aaaaaa', '.aaaa.'])
  stamp(11, 4, ['oooo'])

  if (beat < 3) {
    // The hammer is up.
    stamp(6, 0, ['.ggg', '..h.', '..F.', '.U..', 'U...'])
  } else {
    // The blow, and its sparks while the hammer rests.
    stamp(6, 2, ['.....gg', '..Fhhgg', 'UU.....'])

    if (beat < 5) {
      const spread = beat - 3
      dot(10 - spread, 2 - spread, PROPS.y)
      dot(13 + spread, 2 - spread, PROPS.y)
      dot(14 + spread, 3 - spread, PROPS.o)
    }
  }
}

const LENS_PATH = [[9, 0], [10, 0], [11, 0], [12, 0], [12, 1], [12, 2], [11, 2], [10, 2], [9, 2], [9, 1]] as const

const searching = ({ dot, stamp }: Canvas, tick: number): void => {
  // Two shelves of books, seen dimmer than what the lens is on.
  for (let x = 8; x < SCENE_COLUMNS; x += 1) {
    for (const [shelf, height] of [[0, 3], [4, 2]] as const) {
      const isShort = (x * 7 + shelf) % 5 === 0
      for (let y = shelf + (isShort ? 1 : 0); y < shelf + height; y += 1) {
        dot(x, y, pick(BOOKS, x * 5 + shelf))
      }
    }
    dot(x, 3, PROPS.d)
    dot(x, 6, PROPS.d)
  }

  const [x, y] = pick(LENS_PATH, Math.floor(tick / 3))
  stamp(x, y, ['.rr.', 'rllr', 'rllr', '.rr.'])
  // The glint moves with the lens.
  dot(x + 1 + (tick % 2), y + 1, '#ffffff')
  dot(x, y + 3, PROPS.h)

  for (let arm = 6; arm < x - 1; arm += 1) {
    stamp(arm, Math.max(4, y + 3), ['U'])
  }
  stamp(x - 1, Math.max(4, y + 3), ['F'])
}

const thinking = ({ dot, stamp }: Canvas, tick: number): void => {
  // A hand on the chin and an elbow out.
  stamp(5, 3, ['.F', '.U', 'UU'])
  stamp(9, 0, ['.wwwww.', 'wwwwwww', '.wwwww.'])

  const phase = Math.floor(tick / 4) % 4
  for (let index = 0; index < phase; index += 1) {
    dot(10 + index * 2, 1, PROPS.k)
  }

  dot(8, 3, PROPS.w)
  if (phase % 2 === 0) {
    dot(7, 4, PROPS.w)
  }
}

const SCENES: Record<Kind, (canvas: Canvas, tick: number) => void> = {
  reading,
  writing,
  running,
  searching,
  thinking,
}

export const sceneAt = (kind: Kind, order: number, tick: number): Pixels => {
  const person = personAt(order)
  const pixels: Pixels = Array.from({ length: SCENE_ROWS }, () =>
    Array<Pixel>(SCENE_COLUMNS).fill(null),
  )
  const isBlinking = (tick + order * 7) % 26 === 0
  const colors: Palette = {
    ...PROPS,
    ...person.palette,
    ...(isBlinking && { E: person.palette.F ?? '#000000' }),
  }
  const dot = (x: number, y: number, color: string | undefined): void => {
    const row = pixels[y]

    if (color !== undefined && row !== undefined && x >= 0 && x < SCENE_COLUMNS && y < SCENE_ROWS - 1) {
      row[x] = color
    }
  }
  const stamp = (left: number, top: number, grid: Grid): void => {
    grid.forEach((line, y) => {
      ;[...line].forEach((letter, x) => dot(left + x, top + y, colors[letter]))
    })
  }

  stamp(0, HEAD_ROWS, ['.TTTT.', 'TTTTTT', 'TTTTTT'])
  stamp(0, 0, person.head)
  SCENES[kind]({ dot, stamp }, tick + order * 5)

  return pixels
}

// Two pixel rows to a line of half blocks, equal neighbors joined in a span.
export const toLines = (pixels: Pixels): Span[][] => {
  const lines: Span[][] = []

  for (let y = 0; y < pixels.length; y += 2) {
    const spans: Span[] = []

    for (let x = 0; x < SCENE_COLUMNS; x += 1) {
      const top = pixels[y]?.[x] ?? null
      const bottom = pixels[y + 1]?.[x] ?? null
      const cell: Span =
        top === null
          ? bottom === null
            ? { text: ' ' }
            : { text: '▄', color: bottom }
          : bottom === null
            ? { text: '▀', color: top }
            : top === bottom
              ? { text: '█', color: top }
              : { text: '▀', color: top, backgroundColor: bottom }
      const last = spans.at(-1)

      if (
        last !== undefined &&
        last.color === cell.color &&
        last.backgroundColor === cell.backgroundColor &&
        last.text.startsWith(cell.text)
      ) {
        last.text += cell.text
      } else {
        spans.push(cell)
      }
    }

    lines.push(spans)
  }

  return lines
}
