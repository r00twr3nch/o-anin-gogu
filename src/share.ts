import { layouts, palettes, sizes, typefaces, type PosterOptions } from './poster/options'

const limits: Partial<Record<keyof PosterOptions, number>> = { title: 80, note: 140, place: 80 }

export function sanitize(input: unknown, defaults: PosterOptions): PosterOptions {
  const source = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const merged: Record<string, unknown> = { ...defaults }
  for (const [key, value] of Object.entries(defaults)) {
    const given = source[key]
    if (typeof given !== typeof value) continue
    const limit = limits[key as keyof PosterOptions]
    merged[key] = typeof given === 'string' && limit ? given.slice(0, limit) : given
  }
  const result = merged as PosterOptions
  if (!layouts.includes(result.layout)) result.layout = defaults.layout
  if (!typefaces.includes(result.typeface)) result.typeface = defaults.typeface
  if (!palettes.some((p) => p.id === result.palette)) result.palette = defaults.palette
  if (!sizes.some((s) => s.id === result.size)) result.size = defaults.size
  if (![0, 90, 180, 270].includes(result.facing)) result.facing = defaults.facing
  if (result.language !== 'en') result.language = 'tr'
  if (!/^\d{4}-\d\d-\d\d$/.test(result.date)) result.date = defaults.date
  if (!/^\d\d:\d\d$/.test(result.time)) result.time = defaults.time
  if (!(Math.abs(result.lat) <= 90 && Math.abs(result.lon) <= 180)) {
    result.lat = defaults.lat
    result.lon = defaults.lon
    result.place = defaults.place
  }
  return result
}

export function encodePoster(options: PosterOptions) {
  const bytes = new TextEncoder().encode(JSON.stringify(options))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodePoster(code: string, defaults: PosterOptions): PosterOptions | null {
  try {
    const text = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0))
    return sanitize(JSON.parse(new TextDecoder().decode(bytes)), defaults)
  } catch {
    return null
  }
}
