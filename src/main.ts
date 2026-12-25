import tzLookup from '@photostructure/tz-lookup'
import './style.css'
import { copy } from './copy'
import { bodyPosition } from './core/sky'
import { localToUtc, zoneOffset } from './core/time'
import { pixelSize, toPng } from './export/png'
import { toSvg } from './export/svg'
import { loadFonts } from './fonts'
import { cityName, countryName, searchCities, type City } from './places'
import { examples } from './examples'
import { compose, type Fonts } from './poster/compose'
import { layouts, palettes, sizes, typefaces, type PosterOptions } from './poster/options'
import { decodePoster, encodePoster, sanitize } from './share'

const storageKey = 'o-anin-gogu'
const today = new Date()
const pad = (value: number) => String(value).padStart(2, '0')

const defaults: PosterOptions = {
  title: 'Bu gece',
  note: '',
  date: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
  time: '21:00',
  place: 'İstanbul, Türkiye',
  lat: 41.014,
  lon: 28.95,
  layout: 'kubbe',
  facing: 180,
  palette: 'siyanotip',
  typeface: 'kitap',
  size: '30x40',
  lines: true,
  names: false,
  starNames: false,
  dust: true,
  planets: true,
  bleed: false,
  language: 'tr',
}

function restore(): PosterOptions {
  const shared = /^#p=(.+)$/.exec(location.hash)
  const poster = shared && decodePoster(shared[1], defaults)
  if (poster) return poster
  try {
    return sanitize(JSON.parse(localStorage.getItem(storageKey) ?? '{}'), defaults)
  } catch {
    return { ...defaults }
  }
}

function remember() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    return
  }
}

const state = restore()
const app = document.querySelector<HTMLElement>('#app')!
let fonts: Fonts | undefined
let frame = 0
let thumbs = 0
let previous: PosterOptions | undefined

const escape = (value: string) =>
  value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const find = <T extends HTMLElement>(selector: string) => app.querySelector<T>(selector)!

const radio = (name: string, value: string | number, checked: boolean, body: string, extra = '') =>
  `<label class="pick ${extra}"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${body}</span></label>`
const check = (name: 'lines' | 'names' | 'starNames' | 'dust' | 'planets' | 'bleed', label: string, help = '') =>
  `<label class="check"><input type="checkbox" name="${name}"${state[name] ? ' checked' : ''}${help ? ` aria-describedby="${help}"` : ''}><span>${label}</span></label>`

function page() {
  const t = copy[state.language]
  document.documentElement.lang = state.language
  app.innerHTML = `
    <section class="wall" aria-label="${t.preview}"><div class="poster" id="poster" role="img"></div></section>
    <form class="panel" id="form" autocomplete="off">
      <header>
        <div class="brand"><h1>${t.name}</h1><button type="button" class="quiet" id="language" lang="${state.language === 'tr' ? 'en' : 'tr'}">${t.other}</button></div>
        <p>${t.intro}</p>
        <div class="examples"><h2 id="examples">${t.examples}</h2><ul aria-labelledby="examples">${examples
          .map((e, i) => `<li><button type="button" class="quiet" data-example="${i}">${e.name[state.language]}</button></li>`)
          .join('')}</ul><button type="button" id="undo"${previous ? '' : ' hidden'}>${t.undo}</button></div>
      </header>
      <section>
        <h2>${t.moment}</h2>
        <div class="pair">
          <label class="field"><span>${t.date}</span><input type="date" name="date" min="1850-01-01" max="2100-12-31" required value="${escape(state.date)}"></label>
          <label class="field"><span>${t.time}</span><input type="time" name="time" required value="${escape(state.time)}"></label>
        </div>
        <label class="field"><span>${t.scrub}</span><input type="range" id="scrub" min="0" max="1435" step="5"></label>
        <div class="field search">
          <label for="place">${t.place}</label>
          <input id="place" name="search" value="${escape(state.place)}" placeholder="${t.placeHint}" role="combobox" aria-expanded="false" aria-controls="cities" aria-autocomplete="list" maxlength="80">
          <ul id="cities" role="listbox" aria-label="${t.place}" hidden></ul>
        </div>
        <details>
          <summary>${t.coordinates}</summary>
          <div class="pair">
            <label class="field"><span>${t.lat}</span><input type="number" name="lat" min="-90" max="90" step="any" value="${state.lat}"></label>
            <label class="field"><span>${t.lon}</span><input type="number" name="lon" min="-180" max="180" step="any" value="${state.lon}"></label>
          </div>
          <label class="field"><span>${t.label}</span><input name="place" maxlength="80" value="${escape(state.place)}"></label>
        </details>
        <p class="hint" id="moment" role="status"></p>
      </section>
      <section>
        <h2>${t.words}</h2>
        <label class="field"><span>${t.title}</span><input name="title" maxlength="80" value="${escape(state.title)}"></label>
        <label class="field"><span>${t.note}</span><textarea name="note" rows="2" maxlength="140" placeholder="${t.noteHint}">${escape(state.note)}</textarea></label>
      </section>
      <section>
        <h2>${t.look}</h2>
        <fieldset><legend>${t.layout}</legend><div class="row three">${layouts
          .map((id) => radio('layout', id, state.layout === id, `<i class="thumb" data-layout="${id}"></i>${t[id]}`, 'tall'))
          .join('')}</div></fieldset>
        <fieldset id="facing"><legend>${t.facing}</legend><div class="row four">${t.directions
          .map((name, i) => radio('facing', i * 90, state.facing === i * 90, name))
          .join('')}</div></fieldset>
        <fieldset><legend>${t.palette}</legend><div class="row three">${palettes
          .map((p) => radio('palette', p.id, state.palette === p.id, `<i class="swatch" style="--sky:${p.sky};--paper:${p.paper};--star:${p.star}"></i>${p[state.language]}`, 'swatched'))
          .join('')}</div></fieldset>
        <fieldset><legend>${t.typeface}</legend><div class="row three">${typefaces
          .map((id) => radio('typeface', id, state.typeface === id, t[id], `face-${id}`))
          .join('')}</div></fieldset>
        <fieldset><legend>${t.show}</legend>${check('lines', t.lines)}${check('names', t.names)}${check('starNames', t.starNames)}${check('dust', t.dust)}${check('planets', t.planets)}</fieldset>
      </section>
      <section>
        <h2>${t.print}</h2>
        <fieldset><legend>${t.size}</legend><div class="row three">${sizes
          .map((s) => radio('size', s.id, state.size === s.id, s.id === 'telefon' ? t.phone : s.label))
          .join('')}</div></fieldset>
        <div id="bleed">${check('bleed', t.bleed, 'bleed-help')}
        <p class="hint" id="bleed-help">${t.bleedHint}</p></div>
      </section>
      <footer>
        <div class="row three"><button type="button" class="primary" id="pdf">${t.pdf}</button><button type="button" id="png">${t.png}</button><button type="button" id="share">${t.share}</button></div>
        <p class="hint" id="files" role="status"></p>
      </footer>
      <p class="credits">${t.credits}</p>
    </form>`
  bind()
  schedule()
}

function problem() {
  const t = copy[state.language]
  const year = Number(state.date.slice(0, 4))
  if (!/^\d{4}-\d\d-\d\d$/.test(state.date) || !/^\d\d:\d\d/.test(state.time) || year < 1850 || year > 2100) return t.badDate
  if (!(Math.abs(state.lat) <= 90 && Math.abs(state.lon) <= 180)) return t.badPlace
  return ''
}

function moment() {
  const zone = tzLookup(state.lat, state.lon)
  const utc = localToUtc(state.date, state.time, zone)
  return { zone, utc }
}

function offsetLabel(milliseconds: number) {
  const minutes = Math.round(Math.abs(milliseconds) / 60000)
  const rest = minutes % 60
  return `UTC${milliseconds < 0 ? '−' : '+'}${Math.floor(minutes / 60)}${rest ? `:${pad(rest)}` : ''}`
}

function schedule() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(draw)
}

function draw() {
  const t = copy[state.language]
  const status = find('#moment')
  const issue = problem()
  status.classList.toggle('error', Boolean(issue))
  for (const id of ['#pdf', '#png']) find<HTMLButtonElement>(id).disabled = Boolean(issue) || !fonts
  find('#facing').hidden = state.layout !== 'ufuk'
  find('#bleed').hidden = state.size === 'telefon'
  find<HTMLButtonElement>('#share').disabled = Boolean(issue)
  const palette = palettes.find((p) => p.id === state.palette) ?? palettes[0]
  document.documentElement.style.setProperty('--wall', palette.wall)
  if (issue) {
    status.textContent = issue
    return
  }
  const [hour, minute] = state.time.split(':').map(Number)
  const scrub = find<HTMLInputElement>('#scrub')
  scrub.value = String(hour * 60 + minute)
  scrub.setAttribute('aria-valuetext', state.time)
  const { zone, utc } = moment()
  const sunUp = bodyPosition('Sun', utc, state).altitude > 0
  status.textContent = `${t.zone(zone, offsetLabel(zoneOffset(utc.getTime(), zone)))}.${sunUp ? ` ${t.day}` : ''}`
  if (!fonts) return
  const scene = compose(state, utc, fonts)
  const poster = find('#poster')
  poster.innerHTML = toSvg(scene)
  poster.style.setProperty('--ratio', String(scene.width / scene.height))
  poster.setAttribute('aria-label', `${t.preview}: ${state.title}, ${state.date} ${state.time}, ${state.place}`)
  clearTimeout(thumbs)
  thumbs = window.setTimeout(drawThumbs, 180, utc)
  const [w, h] = pixelSize(scene)
  find('#files').textContent = state.size === 'telefon' ? t.phoneFiles : t.files(w, h)
  find('#files').classList.remove('error')
}

function drawThumbs(utc: Date) {
  if (!fonts) return
  for (const thumb of app.querySelectorAll<HTMLElement>('.thumb')) {
    const layout = thumb.dataset.layout as PosterOptions['layout']
    thumb.innerHTML = toSvg(compose({ ...state, layout, size: '30x40' }, utc, fonts, false))
  }
}

function showExample(index: number) {
  const { name, place, note, options } = examples[index]
  const language = state.language
  previous ??= { ...state }
  Object.assign(state, options, { title: name[language], place: place[language], note: note[language] })
  page()
  find(`[data-example="${index}"]`).focus()
}

async function share() {
  const t = copy[state.language]
  const status = find('#files')
  const button = find('#share')
  const hash = `#p=${encodePoster(state)}`
  try {
    await navigator.clipboard.writeText(location.origin + location.pathname + hash)
    button.textContent = t.copied
    status.textContent = t.shareHint
    setTimeout(() => (button.textContent = copy[state.language].share), 2000)
  } catch {
    history.replaceState(null, '', hash)
    status.textContent = t.copyFailed
  }
}

function edited() {
  previous = undefined
  find('#undo').hidden = true
  remember()
}

function setPlace(name: string, lat: number, lon: number) {
  state.place = name
  state.lat = lat
  state.lon = lon
  find<HTMLInputElement>('#place').value = name
  find<HTMLInputElement>('[name=place]').value = name
  find<HTMLInputElement>('[name=lat]').value = String(lat)
  find<HTMLInputElement>('[name=lon]').value = String(lon)
  edited()
  schedule()
}

function bindSearch() {
  const input = find<HTMLInputElement>('#place')
  const list = find<HTMLUListElement>('#cities')
  let found: City[] = []
  let active = -1
  let turn = 0
  const label = (city: City) => `${cityName(city, state.language)}, ${countryName(city.country, state.language)}`
  const close = () => {
    turn++
    list.hidden = true
    active = -1
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  const choose = (index: number) => {
    const city = found[index]
    if (!city) return
    setPlace(label(city), city.lat, city.lon)
    close()
  }
  const mark = (index: number) => {
    if (!found.length) return
    active = (index + found.length) % found.length
    list.querySelectorAll('[role=option]').forEach((item, i) => item.setAttribute('aria-selected', String(i === active)))
    input.setAttribute('aria-activedescendant', `city-${active}`)
  }
  const open = (html: string) => {
    list.innerHTML = html
    list.hidden = false
    input.setAttribute('aria-expanded', 'true')
  }
  input.addEventListener('focus', () => input.select())
  input.addEventListener('input', async () => {
    const mine = ++turn
    const t = copy[state.language]
    if (input.value.trim().length < 2) return close()
    try {
      const result = await searchCities(input.value)
      if (mine !== turn) return
      found = result
      active = -1
      open(
        found.length
          ? found
              .map((city, i) => `<li role="option" id="city-${i}" aria-selected="false"><span>${escape(label(city))}${city.region ? ` (${escape(city.region)})` : ''}</span><small>${city.lat.toFixed(1)}°, ${city.lon.toFixed(1)}°</small></li>`)
              .join('')
          : `<li class="empty">${t.noPlace}</li>`,
      )
      if (found.length) mark(0)
    } catch {
      if (mine === turn) open(`<li class="empty">${t.searchFailed}</li>`)
    }
  })
  input.addEventListener('keydown', (event) => {
    if (list.hidden) return
    if (event.key === 'ArrowDown') mark(active + 1)
    else if (event.key === 'ArrowUp') mark(active - 1)
    else if (event.key === 'Enter') choose(active)
    else if (event.key === 'Escape') close()
    else return
    event.preventDefault()
  })
  input.addEventListener('blur', () => {
    close()
    input.value = state.place
  })
  list.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    const item = (event.target as HTMLElement).closest<HTMLElement>('[role=option]')
    if (item) choose(Number(item.id.slice(5)))
  })
}

const fileName = (extension: string) => {
  const slug = `${state.title}-${state.date}-${state.size}`
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug}.${extension}`
}

function save(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

async function download(kind: 'pdf' | 'png') {
  if (!fonts || problem()) return
  const t = copy[state.language]
  const buttons = [find<HTMLButtonElement>('#pdf'), find<HTMLButtonElement>('#png')]
  const button = kind === 'pdf' ? buttons[0] : buttons[1]
  buttons.forEach((b) => (b.disabled = true))
  button.textContent = t.working
  await new Promise((done) => setTimeout(done, 30))
  try {
    const scene = compose(state, moment().utc, fonts)
    if (kind === 'pdf') {
      const { toPdf } = await import('./export/pdf')
      const bytes = await toPdf(scene, state.title || t.name)
      save(new Blob([bytes as BlobPart], { type: 'application/pdf' }), fileName('pdf'))
    } else save(await toPng(scene), fileName('png'))
  } catch {
    const status = find('#files')
    status.textContent = t.failed
    status.classList.add('error')
  } finally {
    buttons.forEach((b) => (b.disabled = false))
    button.textContent = t[kind]
  }
}

function bind() {
  const form = find<HTMLFormElement>('#form')
  form.addEventListener('submit', (event) => event.preventDefault())
  form.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement
    if (input.id === 'scrub') {
      const minutes = Number(input.value)
      state.time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
      find<HTMLInputElement>('[name=time]').value = state.time
      edited()
      schedule()
      return
    }
    const key = input.name
    if (!(key in state)) return
    const value = input.type === 'checkbox' ? input.checked : typeof defaults[key as keyof PosterOptions] === 'number' ? (input.value === '' ? NaN : Number(input.value)) : input.value
    Object.assign(state, { [key]: value })
    edited()
    if (key === 'place') find<HTMLInputElement>('#place').value = state.place
    schedule()
  })
  find('#language').addEventListener('click', () => {
    const wasDefault = state.title === copy[state.language].defaultTitle
    state.language = state.language === 'tr' ? 'en' : 'tr'
    if (wasDefault) state.title = copy[state.language].defaultTitle
    remember()
    page()
    find('#language').focus()
  })
  find('#pdf').addEventListener('click', () => download('pdf'))
  find('#png').addEventListener('click', () => download('png'))
  find('#share').addEventListener('click', share)
  app.querySelectorAll<HTMLElement>('[data-example]').forEach((button) =>
    button.addEventListener('click', () => showExample(Number(button.dataset.example))),
  )
  find('#undo').addEventListener('click', () => {
    Object.assign(state, previous)
    previous = undefined
    page()
  })
  bindSearch()
}

page()
loadFonts().then(
  (loaded) => {
    fonts = loaded
    schedule()
  },
  () => {
    find('#poster').textContent = copy[state.language].loadFailed
    find('#poster').classList.add('failed')
  },
)
window.addEventListener('hashchange', () => {
  Object.assign(state, restore())
  previous = undefined
  page()
})
