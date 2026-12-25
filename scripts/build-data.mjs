import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoContains } from 'd3-geo'

const require = createRequire(import.meta.url)
const source = (name) =>
  JSON.parse(readFileSync(new URL(`../node_modules/d3-celestial/data/${name}`, import.meta.url)))
const save = (name, value) =>
  writeFileSync(new URL(`../src/data/${name}`, import.meta.url), JSON.stringify(value))
const round = (value, digits) => Number(value.toFixed(digits))

save(
  'stars.json',
  source('stars.6.json').features.map((f) => [
    round(f.geometry.coordinates[0], 3),
    round(f.geometry.coordinates[1], 3),
    f.properties.mag,
  ]),
)

const names = new Map(source('constellations.json').features.map((f) => [f.id, f]))
const constellations = new Map()
for (const f of source('constellations.lines.json').features) {
  const info = names.get(f.id)
  const entry = constellations.get(f.id) ?? {
    tr: info.properties.tr || info.properties.la,
    en: info.properties.la,
    rank: Number(info.properties.rank),
    at: info.geometry.coordinates,
    lines: [],
  }
  entry.lines.push(...f.geometry.coordinates.map((l) => l.map((p) => p.map((v) => round(v, 3)))))
  constellations.set(f.id, entry)
}
save('constellations.json', [...constellations.values()])

let state = 20260101
const random = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const levels = source('mw.json').features
const density = [0.08, 0.2, 0.4, 0.68, 1]
const dots = []
for (let i = 0; i < 520000; i++) {
  const point = [random() * 360 - 180, (Math.asin(random() * 2 - 1) * 180) / Math.PI]
  let level = 0
  while (level < levels.length && geoContains(levels[level], point)) level++
  if (level > 0 && random() < density[level - 1]) dots.push([round(point[0], 2), round(point[1], 2)])
}
save('milkyway.json', dots)

const spelling = { Istanbul: 'İstanbul', Umraniye: 'Ümraniye', Batikent: 'Batıkent' }
const cities = require('all-the-cities')
  .filter((c) => c.population >= 15000 || (c.country === 'TR' && c.population >= 500))
  .sort((a, b) => b.population - a.population)
  .map((c) => [
    c.country === 'TR' ? (spelling[c.name] ?? c.name) : c.name,
    c.country,
    c.country === 'US' ? c.adminCode : '',
    round(c.loc.coordinates[1], 3),
    round(c.loc.coordinates[0], 3),
  ])
save('cities.json', cities)

console.log({ dots: dots.length, cities: cities.length, constellations: constellations.size })
