import type { Language, PosterOptions } from './poster/options'

type Example = {
  name: Record<Language, string>
  place: Record<Language, string>
  note: Record<Language, string>
  options: Pick<PosterOptions, 'date' | 'time' | 'lat' | 'lon' | 'layout' | 'palette' | 'typeface'> &
    Partial<PosterOptions>
}

export const examples: Example[] = [
  {
    name: { tr: 'Cumhuriyet ilan edildi', en: 'The Republic of Türkiye is proclaimed' },
    place: { tr: 'Ankara, Türkiye', en: 'Ankara, Türkiye' },
    note: { tr: '', en: '' },
    options: { date: '1923-10-29', time: '20:30', lat: 39.92, lon: 32.854, layout: 'taskin', palette: 'visne', typeface: 'afis' },
  },
  {
    name: { tr: 'Ay’a ilk adım', en: 'First step on the Moon' },
    place: { tr: 'Houston, Teksas', en: 'Houston, Texas' },
    note: { tr: 'Görev kontrol merkezinin üstündeki gökyüzü', en: 'The sky above mission control' },
    options: { date: '1969-07-20', time: '21:56', lat: 29.763, lon: -95.363, layout: 'ufuk', facing: 270, palette: 'gece', typeface: 'duz' },
  },
  {
    name: { tr: 'Öğle vakti gece', en: 'Night at midday' },
    place: { tr: 'Elazığ, Türkiye', en: 'Elazığ, Türkiye' },
    note: { tr: '1999 tam Güneş tutulması', en: 'The total solar eclipse of 1999' },
    options: { date: '1999-08-11', time: '14:33', lat: 38.674, lon: 39.223, layout: 'kubbe', palette: 'negatif', typeface: 'kitap' },
  },
]
