import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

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

const starNames = source('starnames.json')
save(
  'starnames.json',
  source('stars.6.json')
    .features.filter((f) => f.properties.mag <= 2.1 && starNames[f.id]?.name)
    .sort((x, y) => x.properties.mag - y.properties.mag)
    .map((f) => [
      round(f.geometry.coordinates[0], 3),
      round(f.geometry.coordinates[1], 3),
      starNames[f.id].name,
      f.properties.mag,
    ]),
)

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

console.log({ cities: cities.length, constellations: constellations.size })
