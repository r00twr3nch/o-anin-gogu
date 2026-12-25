import type { Font } from 'opentype.js'
import type { Point } from '../core/projection'

export type Command =
  | ['M', number, number]
  | ['L', number, number]
  | ['C', number, number, number, number, number, number]
  | ['Z']

export type Shape =
  | { kind: 'path'; commands: Command[]; fill?: string; stroke?: string; width?: number }
  | { kind: 'dots'; fill: string; dots: [number, number, number][] }

export type Scene = { width: number; height: number; bleed: number; shapes: Shape[] }

const K = 0.5522847498

export function circle(x: number, y: number, r: number): Command[] {
  return [
    ['M', x + r, y],
    ['C', x + r, y + r * K, x + r * K, y + r, x, y + r],
    ['C', x - r * K, y + r, x - r, y + r * K, x - r, y],
    ['C', x - r, y - r * K, x - r * K, y - r, x, y - r],
    ['C', x + r * K, y - r, x + r, y - r * K, x + r, y],
    ['Z'],
  ]
}

export function box(x: number, y: number, w: number, h: number): Command[] {
  return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]
}

export function moonLit(x: number, y: number, r: number, light: number, angle: number): Command[] {
  const t = r * (1 - 2 * light)
  const local: Command[] = [
    ['M', 0, -r],
    ['C', r * K, -r, r, -r * K, r, 0],
    ['C', r, r * K, r * K, r, 0, r],
    ['C', t * K, r, t, r * K, t, 0],
    ['C', t, -r * K, t * K, -r, 0, -r],
    ['Z'],
  ]
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return local.map((command) => {
    const out: (string | number)[] = [command[0]]
    for (let i = 1; i < command.length; i += 2) {
      const px = command[i] as number
      const py = command[i + 1] as number
      out.push(x + px * cos - py * sin, y + px * sin + py * cos)
    }
    return out as Command
  })
}

export function write(font: Font, text: string, x: number, y: number, size: number, tracking = 0) {
  const commands: Command[] = []
  let at: Point = [0, 0]
  const options = { kerning: true, letterSpacing: tracking }
  for (const c of font.getPath(text, x, y, size, options).commands) {
    if (c.type === 'Z') {
      commands.push(['Z'])
      continue
    }
    if (c.type === 'Q') {
      commands.push([
        'C',
        at[0] + (2 / 3) * (c.x1 - at[0]),
        at[1] + (2 / 3) * (c.y1 - at[1]),
        c.x + (2 / 3) * (c.x1 - c.x),
        c.y + (2 / 3) * (c.y1 - c.y),
        c.x,
        c.y,
      ])
    } else if (c.type === 'C') commands.push(['C', c.x1, c.y1, c.x2, c.y2, c.x, c.y])
    else commands.push([c.type, c.x, c.y])
    at = [c.x, c.y]
  }
  return commands
}

export function measure(font: Font, text: string, size: number, tracking = 0) {
  return font.getAdvanceWidth(text, size, { kerning: true, letterSpacing: tracking })
}

export function wrap(font: Font, text: string, size: number, width: number, tracking = 0) {
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && measure(font, next, size, tracking) > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}
