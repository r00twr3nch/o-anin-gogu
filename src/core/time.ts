const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(zone: string) {
  let found = formatters.get(zone)
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    formatters.set(zone, found)
  }
  return found
}

export function zoneOffset(utc: number, zone: string) {
  const part: Record<string, number> = {}
  for (const { type, value } of formatter(zone).formatToParts(utc)) part[type] = Number(value)
  const local = Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second)
  return local - Math.floor(utc / 1000) * 1000
}

export function localToUtc(date: string, time: string, zone: string) {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  const before = zoneOffset(wall - 86400000, zone)
  const after = zoneOffset(wall + 86400000, zone)
  const matches = [before, after]
    .map((offset) => wall - offset)
    .filter((utc) => utc + zoneOffset(utc, zone) === wall)
  return new Date(matches.length ? Math.min(...matches) : wall - before)
}
