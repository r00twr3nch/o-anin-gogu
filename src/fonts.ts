import bigShoulders from '@expo-google-fonts/big-shoulders-display/BigShouldersDisplay_800ExtraBold.ttf?url'
import familjenMedium from '@expo-google-fonts/familjen-grotesk/500Medium/FamiljenGrotesk_500Medium.ttf?url'
import familjenBold from '@expo-google-fonts/familjen-grotesk/700Bold/FamiljenGrotesk_700Bold.ttf?url'
import youngSerif from '@expo-google-fonts/young-serif/400Regular/YoungSerif_400Regular.ttf?url'
import { parse } from 'opentype.js'
import type { Fonts } from './poster/compose'

async function load(url: string, family: string, weight: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(url)
  const buffer = await response.arrayBuffer()
  const face = new FontFace(family, buffer.slice(0), { weight })
  document.fonts.add(await face.load())
  return parse(buffer)
}

export async function loadFonts(): Promise<Fonts> {
  const [metin, duz, kitap, afis] = await Promise.all([
    load(familjenMedium, 'Familjen Grotesk', '500'),
    load(familjenBold, 'Familjen Grotesk', '700'),
    load(youngSerif, 'Young Serif', '400'),
    load(bigShoulders, 'Big Shoulders Display', '800'),
  ])
  return { metin, duz, kitap, afis }
}
