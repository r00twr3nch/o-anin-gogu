declare module 'opentype.js' {
  export type PathCommand = {
    type: 'M' | 'L' | 'C' | 'Q' | 'Z'
    x: number
    y: number
    x1: number
    y1: number
    x2: number
    y2: number
  }
  export type TextOptions = { kerning?: boolean; letterSpacing?: number }
  export class Font {
    getPath(
      text: string,
      x: number,
      y: number,
      size: number,
      options?: TextOptions,
    ): { commands: PathCommand[] }
    getAdvanceWidth(text: string, size: number, options?: TextOptions): number
  }
  export function parse(buffer: ArrayBuffer): Font
}
