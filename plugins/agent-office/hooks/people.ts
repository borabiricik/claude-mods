// Six people, facing right. One character is one pixel, '.' is transparent:
//   X hair  F skin  E eye  B beard  C cap  G glasses
//   T shirt U sleeve

export type Grid = readonly string[]
export type Palette = Readonly<Record<string, string>>
export type Person = { head: Grid; palette: Palette }

export const HEAD_COLUMNS = 6
export const HEAD_ROWS = 4

const EYE = '#231d2b'

export const PEOPLE: readonly Person[] = [
  // Short hair
  {
    head: ['.XXXX.', 'XXXFF.', 'XFFEF.', '.FFFF.'],
    palette: { X: '#5a3825', F: '#e8b48c', E: EYE, T: '#3f7fd0', U: '#2f63a8' },
  },
  // Long hair
  {
    head: ['.XXXX.', 'XXXXF.', 'XXFEF.', 'XXFFF.'],
    palette: { X: '#c8553d', F: '#f3c9a5', E: EYE, T: '#3fa58a', U: '#2f7f6a' },
  },
  // Beard
  {
    head: ['.XXXX.', 'XXFFF.', 'XFFEF.', '.BBBB.'],
    palette: { X: '#39303a', B: '#4d3f49', F: '#c98d62', E: EYE, T: '#d9883b', U: '#b06a26' },
  },
  // Cap
  {
    head: ['.CCCC.', 'CCCCCC', 'XFFEF.', '.FFFF.'],
    palette: { C: '#d64550', X: '#3a2a24', F: '#a8704a', E: EYE, T: '#8b93a7', U: '#6b7388' },
  },
  // Bun
  {
    head: ['XXXXX.', '.XXFF.', '.XFEF.', '..FFF.'],
    palette: { X: '#8a6a3f', F: '#f0c39c', E: EYE, T: '#a467c9', U: '#8149a3' },
  },
  // Gray hair and glasses
  {
    head: ['.XXXX.', 'XXFFF.', 'XGGGG.', '.FFFF.'],
    palette: { X: '#b9bcc6', F: '#e3b08a', E: EYE, G: '#3d4a66', T: '#5b8f4e', U: '#44703a' },
  },
]
