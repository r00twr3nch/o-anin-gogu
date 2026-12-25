export type Palette = {
  id: string
  tr: string
  en: string
  sky: string
  star: string
  line: string
  dust: string
  accent: string
  paper: string
  ink: string
  wall: string
}

export const palettes: Palette[] = [
  { id: 'siyanotip', tr: 'Siyanotip', en: 'Cyanotype', sky: '#143F6B', star: '#F4F6EE', line: '#7FA9C8', dust: '#5583AB', accent: '#F4F6EE', paper: '#E9EDE6', ink: '#12365C', wall: '#C3CFD6' },
  { id: 'negatif', tr: 'Cam negatif', en: 'Glass negative', sky: '#DADAD2', star: '#17191D', line: '#8B8B84', dust: '#A3A39A', accent: '#A8231C', paper: '#17191D', ink: '#DADAD2', wall: '#B4B6B3' },
  { id: 'visne', tr: 'Vişne', en: 'Sour cherry', sky: '#5B0F26', star: '#FBE3D6', line: '#BD6A7B', dust: '#97405A', accent: '#F5B04C', paper: '#F1CFC4', ink: '#5B0F26', wall: '#D9BFC0' },
  { id: 'cini', tr: 'Çini', en: 'Tile', sky: '#0D5C63', star: '#F7F0DA', line: '#6DB0AE', dust: '#46918F', accent: '#F5A06F', paper: '#EDE8D3', ink: '#0D4A57', wall: '#BFD0CB' },
  { id: 'gece', tr: 'Gece', en: 'Night', sky: '#10182B', star: '#F6F1E2', line: '#64749A', dust: '#4C5B80', accent: '#E9C46A', paper: '#0A0F1C', ink: '#F6F1E2', wall: '#B9BFCC' },
  { id: 'safak', tr: 'Şafak', en: 'Dawn', sky: '#F0A58A', star: '#2B2560', line: '#B8627A', dust: '#CB7770', accent: '#7A1F4B', paper: '#2B2560', ink: '#F9CDB8', wall: '#D8CAD0' },
]

export const sizes = [
  { id: 'a4', label: 'A4', detail: '21 × 29,7 cm', width: 210, height: 297 },
  { id: 'a3', label: 'A3', detail: '29,7 × 42 cm', width: 297, height: 420 },
  { id: '30x40', label: '30 × 40', detail: '30 × 40 cm', width: 300, height: 400 },
  { id: '50x70', label: '50 × 70', detail: '50 × 70 cm', width: 500, height: 700 },
  { id: '8x10', label: '8 × 10 inç', detail: '20,3 × 25,4 cm', width: 203.2, height: 254 },
  { id: '18x24', label: '18 × 24 inç', detail: '45,7 × 61 cm', width: 457.2, height: 609.6 },
  { id: 'telefon', label: 'Telefon', detail: '1080 × 2400 piksel', width: 91.44, height: 203.2 },
]

export const layouts = ['kubbe', 'ufuk', 'taskin'] as const
export type Layout = (typeof layouts)[number]
export const typefaces = ['kitap', 'afis', 'duz'] as const
export type Typeface = (typeof typefaces)[number]
export type Language = 'tr' | 'en'

export type PosterOptions = {
  title: string
  note: string
  date: string
  time: string
  place: string
  lat: number
  lon: number
  layout: Layout
  facing: number
  palette: string
  typeface: Typeface
  size: string
  lines: boolean
  names: boolean
  starNames: boolean
  dust: boolean
  planets: boolean
  bleed: boolean
  language: Language
}
