import { readFileSync, writeFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'

const round = (value, digits) => Number(value.toFixed(digits))

let state = 20260101
const random = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const levels = JSON.parse(
  readFileSync(new URL('../node_modules/d3-celestial/data/mw.json', import.meta.url)),
).features
const density = [0.08, 0.2, 0.4, 0.68, 1]
const dots = []
for (let i = 0; i < 520000; i++) {
  const point = [random() * 360 - 180, (Math.asin(random() * 2 - 1) * 180) / Math.PI]
  let level = 0
  while (level < levels.length && geoContains(levels[level], point)) level++
  if (level > 0 && random() < density[level - 1]) dots.push([round(point[0], 2), round(point[1], 2)])
}
writeFileSync(new URL('../src/data/milkyway.json', import.meta.url), JSON.stringify(dots))
