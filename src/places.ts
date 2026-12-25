import type { Language } from './poster/options'

export type City = { name: string; country: string; region: string; lat: number; lon: number }

const turkish: Record<string, string> = {
  'London,GB': 'Londra', 'Rome,IT': 'Roma', 'Vienna,AT': 'Viyana', 'Munich,DE': 'Münih',
  'Athens,GR': 'Atina', 'Moscow,RU': 'Moskova', 'Brussels,BE': 'Brüksel', 'Geneva,CH': 'Cenevre',
  'Cairo,EG': 'Kahire', 'Baku,AZ': 'Bakü', 'Nicosia,CY': 'Lefkoşa', 'Kyrenia,CY': 'Girne',
  'Sarajevo,BA': 'Saraybosna', 'Skopje,MK': 'Üsküp', 'Sofia,BG': 'Sofya', 'Bucharest,RO': 'Bükreş',
  'Beijing,CN': 'Pekin', 'Copenhagen,DK': 'Kopenhag', 'Stockholm,SE': 'Stokholm', 'Venice,IT': 'Venedik',
  'Milan,IT': 'Milano', 'Florence,IT': 'Floransa', 'Prague,CZ': 'Prag', 'Warsaw,PL': 'Varşova',
  'Budapest,HU': 'Budapeşte', 'Lisbon,PT': 'Lizbon', 'Jerusalem,IL': 'Kudüs', 'Damascus,SY': 'Şam',
  'Baghdad,IQ': 'Bağdat', 'Tehran,IR': 'Tahran', 'Tbilisi,GE': 'Tiflis', 'Mecca,SA': 'Mekke',
  'Medina,SA': 'Medine', 'Seoul,KR': 'Seul', 'Singapore,SG': 'Singapur', 'Thessaloníki,GR': 'Selanik',
}

export const fold = (value: string) =>
  value
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')
    .trim()

type Entry = { city: City; keys: string[] }
let entries: Promise<Entry[]> | undefined

function loadCities() {
  entries ??= import('./data/cities.json').then((module) =>
    (module.default as unknown as [string, string, string, number, number][]).map(
      ([name, country, region, lat, lon]) => {
        const local = turkish[`${name},${country}`]
        return {
          city: { name, country, region, lat, lon },
          keys: local ? [fold(name), fold(local)] : [fold(name)],
        }
      },
    ),
  )
  entries.catch(() => (entries = undefined))
  return entries
}

export function cityName(city: City, language: Language) {
  return language === 'tr' ? (turkish[`${city.name},${city.country}`] ?? city.name) : city.name
}

export function countryName(code: string, language: Language) {
  return new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code
}

export async function searchCities(query: string, limit = 7) {
  const wanted = fold(query.split(',')[0])
  if (wanted.length < 2) return []
  const starts: City[] = []
  const inside: City[] = []
  for (const { city, keys } of await loadCities()) {
    if (keys.some((key) => key.startsWith(wanted))) starts.push(city)
    else if (inside.length < limit && keys.some((key) => key.includes(` ${wanted}`))) inside.push(city)
    if (starts.length >= limit) break
  }
  return [...starts, ...inside].slice(0, limit)
}
