import type { Font } from 'opentype.js'
import constellationData from '../data/constellations.json'
import dustData from '../data/milkyway.json'
import starNameData from '../data/starnames.json'
import starData from '../data/stars.json'
import {
  clipToHorizon,
  contains,
  outside,
  stereographic,
  trim,
  type Point,
  type Rect,
  type Segment,
} from '../core/projection'
import {
  bodyPosition,
  fromAzimuth,
  moonLight,
  planetNames,
  skyRotation,
  type PlanetName,
  type Vec,
} from '../core/sky'
import { palettes, sizes, type Language, type PosterOptions, type Typeface } from './options'
import { box, circle, measure, moonLit, wrap, write, type Command, type Scene, type Shape } from './shapes'

type Constellation = {
  tr: string
  en: string
  rank: number
  at: number[]
  lines: number[][][]
}

const stars = starData as number[][]
const dust = dustData as number[][]
const namedStars = (starNameData as unknown as [number, number, string, number][]).filter(
  ([, , name], i) => i < 30 || name === 'Polaris',
)
const constellations = constellationData as Constellation[]

export type Fonts = Record<Typeface | 'metin', Font>

const words = {
  tr: {
    compass: ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'],
    Sun: 'Güneş', Moon: 'Ay', Mercury: 'Merkür', Venus: 'Venüs', Mars: 'Mars', Jupiter: 'Jüpiter', Saturn: 'Satürn',
    moon: (percent: number) => `Ay %${percent} aydınlık`,
  },
  en: {
    compass: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn',
    moon: (percent: number) => `Moon ${percent}% lit`,
  },
}

export function formatDate(date: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

export function formatCoordinates(lat: number, lon: number, language: Language) {
  const [n, , e, , s, , w] = words[language].compass
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? s : n}  ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? w : e}`
}

const tracking: Record<Typeface, number> = { kitap: -0.015, afis: -0.005, duz: -0.03 }
const leading: Record<Typeface, number> = { kitap: 1.12, afis: 1.06, duz: 1.1 }

function textBlock(
  options: PosterOptions,
  fonts: Fonts,
  area: Rect,
  titleSize: number,
  small: number,
  color: string,
  light: number,
) {
  const shapes: Shape[] = []
  const rects: Rect[] = []
  const { language, typeface } = options
  const body = fonts.metin
  const step = small * 1.42
  const put = (font: Font, text: string, x: number, y: number, size: number, spacing = 0) => {
    if (!text) return
    shapes.push({ kind: 'path', commands: write(font, text, x, y, size, spacing), fill: color })
    rects.push({ x, y: y - size * 0.8, w: measure(font, text, size, spacing), h: size * 1.05 })
  }
  const column = area.w * 0.52
  const rows = [
    [`${formatDate(options.date, language)}, ${options.time}`, formatCoordinates(options.lat, options.lon, language)],
    [options.place, words[language].moon(Math.round(light * 100))],
  ]
  let factSize = small
  while (rows.some(([left]) => measure(body, left, factSize) > column - small) && factSize > small * 0.55) {
    factSize *= 0.96
  }
  let y = area.y + area.h
  for (const [left, right] of rows.toReversed()) {
    put(body, left, area.x, y, factSize)
    put(body, right, area.x + column, y, factSize)
    y -= step
  }
  if (options.note.trim()) {
    y -= small * 0.75
    const size = small * 1.18
    for (const line of wrap(body, options.note, size, area.w).toReversed()) {
      put(body, line, area.x, y, size)
      y -= size * 1.36
    }
  }
  const title = options.title.trim()
  if (title) {
    y -= small * 0.5
    const font = fonts[typeface]
    const space = tracking[typeface]
    const room = y - area.y
    let size = titleSize * (typeface === 'afis' ? 1.28 : 1)
    let lines = wrap(font, title, size, area.w, space)
    const tooBig = () =>
      lines.length > 3 ||
      (lines.length - 1) * size * leading[typeface] + size * 1.04 > room ||
      lines.some((line) => measure(font, line, size, space) > area.w)
    while (tooBig() && size > small * 0.8) {
      size *= 0.96
      lines = wrap(font, title, size, area.w, space)
    }
    y -= size * 0.22
    for (const line of lines.toReversed()) {
      put(font, line, area.x - size * 0.03, y, size, space)
      y -= size * leading[typeface]
    }
  }
  return { shapes, rects }
}

export function compose(options: PosterOptions, utc: Date, fonts: Fonts, detailed = true): Scene {
  const palette = palettes.find((p) => p.id === options.palette) ?? palettes[0]
  const { width: W, height: H } = sizes.find((s) => s.id === options.size) ?? sizes[0]
  const phone = options.size === 'telefon'
  const bleed = options.bleed && !phone ? 3 : 0
  const language = options.language
  const place = { lat: options.lat, lon: options.lon }
  const u = Math.min(W, H / 1.34)
  const margin = u * 0.075
  const small = u * 0.0235
  const light = moonLight(utc)
  const shapes: Shape[] = []
  const dome = options.layout === 'kubbe'
  const horizon = options.layout === 'ufuk'
  const flood = options.layout === 'taskin'

  const page: Rect = { x: -bleed, y: -bleed, w: W + 2 * bleed, h: H + 2 * bleed }
  const ring = u * 0.034
  const R = dome ? Math.min((W - 2 * margin) / 2 - ring, H * 0.335) : 0
  const center: Point = dome ? [W / 2, margin + ring + R + Math.max(0, H - 1.45 * W) * 0.5] : [W / 2, H / 2]
  const ground = H * 0.65
  const dip = 14
  const scale = dome ? R / 2 : horizon ? W / 2 / 1.12 : Math.hypot(W / 2 + bleed, H / 2 + bleed) / 2
  const origin: Point = horizon
    ? [W / 2, ground + 2 * scale * Math.tan((dip * Math.PI) / 360)]
    : center
  const project = horizon
    ? stereographic(options.facing, -dip, scale, origin)
    : stereographic(180, 90, scale, origin)

  const textTop = dome ? center[1] + R + ring + small * 1.6 : horizon ? ground + small * 3.3 : H * 0.6
  const text = textBlock(
    options,
    fonts,
    { x: margin, y: textTop, w: W - 2 * margin, h: H - margin - textTop },
    u * (flood ? 0.15 : 0.115),
    small,
    flood ? palette.star : palette.ink,
    light,
  )
  const pad = small * 0.7
  const blocked: Rect[] = flood
    ? text.rects.map((r) => ({ x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad }))
    : []

  shapes.push({
    kind: 'path',
    commands: box(page.x, page.y, page.w, page.h),
    fill: dome ? palette.paper : palette.sky,
  })
  if (dome) shapes.push({ kind: 'path', commands: circle(...center, R), fill: palette.sky })

  const textBlocks = [...blocked]
  const visible = (p: Point | null, r = 0): p is Point =>
    p !== null &&
    contains(page, p, r) &&
    !blocked.some((rect) => contains(rect, p, r)) &&
    (!dome || Math.hypot(p[0] - center[0], p[1] - center[1]) + r <= R)

  const toHorizon = skyRotation(utc, place)
  const place2d = (v: Vec, r = 0) => {
    if (v[2] < 0) return null
    const p = project(v)
    return visible(p, r) ? p : null
  }

  const starRadius = (mag: number) =>
    u * (dome ? 0.00068 : 0.00088) * 1.37 ** (6 - mag) * (detailed ? 1 : 1.8)

  const labels: Shape[] = []
  const labelSize = small * 0.62
  const label = (value: string, x: number, y: number, fill: string, size = labelSize) => {
    const w = measure(fonts.metin, value, size)
    const rect = { x, y: y - size * 0.8, w, h: size }
    const corners: Point[] = [[rect.x, rect.y], [rect.x + w, rect.y], [rect.x, y], [rect.x + w, y]]
    if (corners.some((corner) => !visible(corner, size * 0.2) || !contains({ x: 0, y: 0, w: W, h: H }, corner, -size))) return false
    if (blocked.some((b) => rect.x < b.x + b.w && rect.x + w > b.x && rect.y < b.y + b.h && y > b.y)) return false
    labels.push({ kind: 'path', commands: write(fonts.metin, value, x, y, size), fill })
    const gap = size * 0.35
    blocked.push({ x: rect.x - gap, y: rect.y - gap, w: w + 2 * gap, h: size + 2 * gap })
    return true
  }

  const bodies: Shape[] = []
  if (options.planets) {
    const sun = bodyPosition('Sun', utc, place)
    const all: PlanetName[] = ['Sun', 'Moon', ...planetNames]
    for (const name of all) {
      const { at } = bodyPosition(name, utc, place)
      const r = u * (name === 'Moon' ? 0.0135 : name === 'Sun' ? 0.0125 : 0.0042)
      const p = at[2] < 0 ? null : project(at)
      if (!p || !contains(page, p, r) || textBlocks.some((rect) => contains(rect, p, r))) continue
      if (dome && Math.hypot(p[0] - center[0], p[1] - center[1]) + r > R) continue
      if (name === 'Moon') {
        const near = at.map((value, i) => value + (sun.at[i] - value) * 0.02) as Vec
        const length = Math.hypot(...near)
        const toward = project(near.map((value) => value / length) as Vec) ?? p
        const angle = Math.atan2(toward[1] - p[1], toward[0] - p[0])
        bodies.push({ kind: 'path', commands: circle(...p, r), fill: palette.dust })
        bodies.push({ kind: 'path', commands: moonLit(...p, r, light, angle), fill: palette.star })
      } else {
        bodies.push({ kind: 'path', commands: circle(...p, r), fill: palette.accent })
        if (name === 'Sun') {
          bodies.push({ kind: 'path', commands: circle(...p, r * 1.5), stroke: palette.accent, width: u * 0.0012 })
        }
      }
      const reach = name === 'Sun' ? r * 1.5 : r
      if (detailed) {
        const value = words[language][name]
        const w = measure(fonts.metin, value, labelSize)
        const gap = labelSize * 0.6
        const y = p[1] + labelSize * 0.32
        if (!label(value, p[0] + reach + gap, y, palette.star)) label(value, p[0] - reach - gap - w, y, palette.star)
      }
      blocked.push({ x: p[0] - reach * 1.4, y: p[1] - reach * 1.4, w: reach * 2.8, h: reach * 2.8 })
    }
  }

  if (options.starNames && detailed) {
    for (const [ra, dec, name, mag] of namedStars) {
      const p = place2d(toHorizon(ra, dec), starRadius(mag))
      if (!p) continue
      const value = name === 'Polaris' && language === 'tr' ? 'Kutup Yıldızı' : name
      const gap = starRadius(mag) + labelSize * 0.7
      const y = p[1] + labelSize * 0.32
      if (!label(value, p[0] + gap, y, palette.star)) {
        label(value, p[0] - gap - measure(fonts.metin, value, labelSize), y, palette.star)
      }
    }
  }

  if (options.names && detailed) {
    for (const c of constellations.toSorted((a, b) => a.rank - b.rank)) {
      const v = toHorizon(c.at[0], c.at[1])
      const p = v[2] > 0.03 ? project(v) : null
      if (!p) continue
      const size = small * (c.rank === 1 ? 0.72 : 0.6)
      label(c[language], p[0] - measure(fonts.metin, c[language], size) / 2, p[1], palette.line, size)
    }
  }

  if (options.dust) {
    const dots: [number, number, number][] = []
    const step = detailed ? 1 : 4
    const fadeEnd = flood ? Math.min(...text.rects.map((rect) => rect.y)) : Infinity
    for (let i = 0; i < dust.length; i += step) {
      const r = u * (dome ? 0.0007 : 0.0009) * (detailed ? 1 : 2.2)
      const p = place2d(toHorizon(dust[i][0], dust[i][1]), r)
      if (p && (!flood || (fadeEnd - p[1]) / (H * 0.16) > (i * 0.618034) % 1)) dots.push([p[0], p[1], r])
    }
    shapes.push({ kind: 'dots', fill: palette.dust, dots })
  }

  if (options.lines) {
    const commands: Command[] = []
    const gap = u * 0.0075
    for (const c of constellations) {
      for (const line of c.lines) {
        const points = line.map(([ra, dec]) => toHorizon(ra, dec))
        for (let i = 1; i < points.length; i++) {
          const cut = clipToHorizon(points[i - 1], points[i])
          if (!cut) continue
          const a = project(cut[0])
          const b = project(cut[1])
          if (!a || !b) continue
          const segment = trim([a, b], cut[0] === points[i - 1] ? gap : 0, cut[1] === points[i] ? gap : 0)
          if (!segment || (!contains(page, segment[0]) && !contains(page, segment[1]))) continue
          let parts: Segment[] = [segment]
          for (const rect of blocked) parts = parts.flatMap((part) => outside(part, rect))
          for (const [from, to] of parts) commands.push(['M', ...from], ['L', ...to])
        }
      }
    }
    shapes.push({ kind: 'path', commands, stroke: palette.line, width: u * (detailed ? 0.0013 : 0.004) })
  }

  const starDots: [number, number, number][] = []
  for (const [ra, dec, mag] of stars) {
    if (!detailed && mag > 4) continue
    const r = starRadius(mag)
    const p = place2d(toHorizon(ra, dec), r)
    if (p) starDots.push([p[0], p[1], r])
  }
  shapes.push({ kind: 'dots', fill: palette.star, dots: starDots }, ...bodies, ...labels)

  const compassSize = small * 0.82
  const compass = words[language].compass
  if (dome) {
    const ticks: Command[] = []
    for (let azimuth = 0; azimuth < 360; azimuth += 5) {
      const angle = (azimuth * Math.PI) / 180
      const direction: Point = [-Math.sin(angle), -Math.cos(angle)]
      if (azimuth % 90 === 0) {
        const value = compass[azimuth / 45]
        const at = R + ring * 0.58
        const x = center[0] + direction[0] * at - measure(fonts.metin, value, compassSize) / 2
        const y = center[1] + direction[1] * at + compassSize * 0.34
        if (detailed) shapes.push({ kind: 'path', commands: write(fonts.metin, value, x, y, compassSize), fill: palette.ink })
        continue
      }
      const from = R + ring * 0.24
      const to = from + ring * (azimuth % 45 === 0 ? 0.42 : 0.2)
      ticks.push(
        ['M', center[0] + direction[0] * from, center[1] + direction[1] * from],
        ['L', center[0] + direction[0] * to, center[1] + direction[1] * to],
      )
    }
    if (detailed) shapes.push({ kind: 'path', commands: ticks, stroke: palette.ink, width: u * 0.0011 })
  }
  if (horizon) {
    const hill: Command[] = [['M', page.x, page.y + page.h]]
    for (let angle = -80; angle <= 80; angle += 1) {
      const p = project(fromAzimuth(options.facing + angle, 0))
      if (!p) continue
      hill.push(['L', Math.max(page.x, Math.min(page.x + page.w, p[0])), p[1]])
    }
    hill.push(['L', page.x + page.w, page.y + page.h], ['Z'])
    shapes.push({ kind: 'path', commands: hill, fill: palette.paper })
    if (detailed) {
      for (let i = 0; i < 8; i++) {
        const away = Math.abs(((i * 45 - options.facing + 540) % 360) - 180)
        if (away > 70) continue
        const p = project(fromAzimuth(i * 45, 0))
        const value = compass[i]
        const w = measure(fonts.metin, value, compassSize)
        if (!p || p[0] - w < margin * 0.5 || p[0] + w > W - margin * 0.5) continue
        shapes.push(
          { kind: 'path', commands: [['M', p[0], p[1] + small * 0.4], ['L', p[0], p[1] + small * 0.95]], stroke: palette.ink, width: u * 0.0011 },
          { kind: 'path', commands: write(fonts.metin, value, p[0] - w / 2, p[1] + small * 2, compassSize), fill: palette.ink },
        )
      }
    }
  }
  if (detailed) shapes.push(...text.shapes)
  return { width: W, height: H, bleed, shapes }
}
