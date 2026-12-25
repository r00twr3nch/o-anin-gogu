import { readFileSync } from 'node:fs'
import { parse } from 'opentype.js'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { toPdf } from '../src/export/pdf'
import { toSvg } from '../src/export/svg'
import { fold, searchCities } from '../src/places'
import { decodePoster, encodePoster } from '../src/share'
import { compose, type Fonts } from '../src/poster/compose'
import { layouts, palettes, sizes, typefaces, type PosterOptions } from '../src/poster/options'

const font = (path: string) => {
  const file = readFileSync(`node_modules/@expo-google-fonts/${path}`)
  return parse(new Uint8Array(file).buffer as ArrayBuffer)
}
const fonts: Fonts = {
  metin: font('familjen-grotesk/500Medium/FamiljenGrotesk_500Medium.ttf'),
  duz: font('familjen-grotesk/700Bold/FamiljenGrotesk_700Bold.ttf'),
  kitap: font('young-serif/400Regular/YoungSerif_400Regular.ttf'),
  afis: font('big-shoulders-display/BigShouldersDisplay_800ExtraBold.ttf'),
}
const base: PosterOptions = {
  title: 'Şükrü ile Iğdırlı Çağla’nın düğünü', note: 'Uzun bir not cümlesi, iki satıra yayılacak kadar uzun olsun diye yazıldı.',
  date: '2019-07-14', time: '23:40', place: 'Kahramanmaraş, Türkiye', lat: 37.58, lon: 36.93,
  layout: 'kubbe', facing: 180, palette: 'cini', typeface: 'kitap', size: 'a4',
  lines: true, names: true, starNames: true, dust: true, planets: true, bleed: true, language: 'tr',
}
const utc = new Date('2019-07-14T20:40:00Z')

describe('poster', () => {
  it('her düzen, yazı ve boyutta metni kesim çizgisinin içinde tutar', () => {
    for (const layout of layouts)
      for (const typeface of typefaces)
        for (const { id: size } of sizes)
          for (const title of [base.title, 'Muvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsinizcesine', 'Bu gece']) {
            const scene = compose({ ...base, layout, typeface, size, title }, utc, fonts)
            for (const shape of scene.shapes.slice(-6)) {
              if (shape.kind !== 'path' || !shape.fill) continue
              const values = shape.commands.flatMap((c) => c.slice(1) as number[])
              const xs = values.filter((_, i) => i % 2 === 0)
              const ys = values.filter((_, i) => i % 2 === 1)
              expect(Math.min(...xs)).toBeGreaterThan(0)
              expect(Math.max(...xs)).toBeLessThan(scene.width)
              expect(Math.max(...ys)).toBeLessThan(scene.height)
              expect(Math.min(...ys)).toBeGreaterThan(0)
            }
          }
  })
  it('kutuplarda ve ekvatorda geçerli çizim üretir', () => {
    for (const lat of [-90, 0, 90])
      for (const layout of layouts) {
        const svg = toSvg(compose({ ...base, lat, lon: 180, layout, palette: palettes[0].id }, utc, fonts))
        expect(svg).not.toMatch(/NaN|Infinity|undefined/)
      }
  })
  it('adı yazılan yıldızlar etiketin altında kaybolmaz', () => {
    const count = (starNames: boolean) => {
      const scene = compose({ ...base, names: false, starNames }, utc, fonts)
      const dots = scene.shapes.filter((s) => s.kind === 'dots').at(-1)!
      return dots.kind === 'dots' ? dots.dots.filter(([, , r]) => r > 210 * 0.0025).length : 0
    }
    expect(count(false)).toBeGreaterThan(3)
    expect(count(true)).toBe(count(false))
  })
  it('PDF gerçek boyutta ve kesim paylıdır', async () => {
    const doc = await PDFDocument.load(await toPdf(compose(base, utc, fonts), 'deneme'))
    const page = doc.getPage(0)
    const mm = (pt: number) => (pt * 25.4) / 72
    expect(mm(page.getWidth())).toBeCloseTo(216, 2)
    expect(mm(page.getHeight())).toBeCloseTo(303, 2)
    expect(mm(page.getTrimBox().width)).toBeCloseTo(210, 2)
    expect(mm(page.getTrimBox().x)).toBeCloseTo(3, 2)
  })
})

describe('paylaşım', () => {
  it('Türkçe metni bozmadan taşır', () => {
    expect(decodePoster(encodePoster(base), { ...base, title: '', note: '' })).toEqual(base)
  })
  it('bozuk ve geçersiz bağlantıyı güvenle karşılar', () => {
    expect(decodePoster('%%%', base)).toBeNull()
    const odd = { ...base, layout: 'x', palette: 'x', lat: 900, date: '<b>', title: 'a'.repeat(999) }
    const result = decodePoster(encodePoster(odd as unknown as PosterOptions), base)!
    expect(result).toEqual({ ...base, title: 'a'.repeat(80) })
  })
})

describe('yer arama', () => {
  it('Türkçe harfsiz yazımı ve Türkçe şehir adlarını bulur', async () => {
    expect(fold('IĞDIR')).toBe('igdir')
    expect((await searchCities('istanbul'))[0].name).toBe('İstanbul')
    expect((await searchCities('ISTANBUL'))[0].name).toBe('İstanbul')
    expect((await searchCities('sanliurfa'))[0].name).toBe('Şanlıurfa')
    expect((await searchCities('londra'))[0].name).toBe('London')
    expect(await searchCities('zzqx')).toEqual([])
  })
})
