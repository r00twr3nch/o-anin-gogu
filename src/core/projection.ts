import type { Vec } from './sky'

export type Point = [number, number]
export type Rect = { x: number; y: number; w: number; h: number }
export type Segment = [Point, Point]

const RAD = Math.PI / 180
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export function stereographic(
  azimuth: number,
  altitude: number,
  scale: number,
  origin: Point,
): (v: Vec) => Point | null {
  const a = azimuth * RAD
  const h = altitude * RAD
  const center: Vec = [Math.cos(h) * Math.cos(a), -Math.cos(h) * Math.sin(a), Math.sin(h)]
  const up: Vec = [-Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a), Math.cos(h)]
  const right: Vec = [-Math.sin(a), -Math.cos(a), 0]
  return (v) => {
    const depth = 1 + dot(center, v)
    if (depth < 0.25) return null
    const k = (2 * scale) / depth
    return [origin[0] + k * dot(right, v), origin[1] - k * dot(up, v)]
  }
}

export function clipToHorizon(a: Vec, b: Vec): [Vec, Vec] | null {
  if (a[2] < 0 && b[2] < 0) return null
  if (a[2] >= 0 && b[2] >= 0) return [a, b]
  const t = a[2] / (a[2] - b[2])
  const mix = a.map((value, i) => value + (b[i] - value) * t) as Vec
  const length = Math.hypot(...mix)
  const edge = mix.map((value) => value / length) as Vec
  return a[2] >= 0 ? [a, edge] : [edge, b]
}

export function trim([a, b]: Segment, start: number, end: number): Segment | null {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (length <= start + end) return null
  const ux = (b[0] - a[0]) / length
  const uy = (b[1] - a[1]) / length
  return [
    [a[0] + ux * start, a[1] + uy * start],
    [b[0] - ux * end, b[1] - uy * end],
  ]
}

export function outside([a, b]: Segment, rect: Rect): Segment[] {
  let enter = 0
  let leave = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const sides: Point[] = [
    [-dx, a[0] - rect.x],
    [dx, rect.x + rect.w - a[0]],
    [-dy, a[1] - rect.y],
    [dy, rect.y + rect.h - a[1]],
  ]
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) return [[a, b]]
      continue
    }
    const t = q / p
    if (p < 0) enter = Math.max(enter, t)
    else leave = Math.min(leave, t)
  }
  if (enter >= leave) return [[a, b]]
  const at = (t: number): Point => [a[0] + dx * t, a[1] + dy * t]
  const parts: Segment[] = []
  if (enter > 0) parts.push([a, at(enter)])
  if (leave < 1) parts.push([at(leave), b])
  return parts
}

export function contains(rect: Rect, [x, y]: Point, pad = 0) {
  return (
    x > rect.x - pad && x < rect.x + rect.w + pad && y > rect.y - pad && y < rect.y + rect.h + pad
  )
}
