import { Body, DefineStar, Equator, Horizon, Observer } from 'astronomy-engine'
import { describe, expect, it } from 'vitest'
import { clipToHorizon, outside, stereographic } from '../src/core/projection'
import { bodyPosition, fromAzimuth, moonLight, skyRotation } from '../src/core/sky'
import { localToUtc } from '../src/core/time'

const istanbul = { lat: 41.01, lon: 28.95 }
const iso = (date: string, time: string, zone: string) => localToUtc(date, time, zone).toISOString()

describe('yerel saat', () => {
  it('Türkiye yaz saatini ve kalıcı +3 dönemini ayırır', () => {
    expect(iso('2010-01-15', '12:00', 'Europe/Istanbul')).toBe('2010-01-15T10:00:00.000Z')
    expect(iso('2010-07-15', '12:00', 'Europe/Istanbul')).toBe('2010-07-15T09:00:00.000Z')
    expect(iso('2020-01-15', '12:00', 'Europe/Istanbul')).toBe('2020-01-15T09:00:00.000Z')
  })
  it('atlanan ve tekrarlanan saatlerde çalışır', () => {
    expect(iso('2021-03-14', '02:30', 'America/New_York')).toBe('2021-03-14T07:30:00.000Z')
    expect(iso('2021-11-07', '01:30', 'America/New_York')).toBe('2021-11-07T05:30:00.000Z')
  })
})

describe('gökyüzü', () => {
  it('Kutup Yıldızı kuzeyde, enlem yüksekliğindedir', () => {
    const v = skyRotation(new Date('2024-05-01T20:00:00Z'), istanbul)(37.95, 89.264)
    expect(Math.abs((Math.asin(v[2]) * 180) / Math.PI - istanbul.lat)).toBeLessThan(1)
    expect(v[0]).toBeGreaterThan(0.7)
  })
  it('yıldız konumu bağımsız ufuk hesabıyla örtüşür', () => {
    const date = new Date('1994-06-14T18:40:00Z')
    DefineStar(Body.Star1, 279.234 / 15, 38.784, 25)
    const observer = new Observer(istanbul.lat, istanbul.lon, 0)
    const eq = Equator(Body.Star1, date, observer, true, true)
    const hor = Horizon(date, observer, eq.ra, eq.dec)
    const expected = fromAzimuth(hor.azimuth, hor.altitude)
    const actual = skyRotation(date, istanbul)(279.234, 38.784)
    actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 3))
  })
  it('bilinen tutulma anında Güneş ve Ay üst üstedir', () => {
    const date = new Date('1999-08-11T11:30:00Z')
    const elazig = { lat: 38.67, lon: 39.22 }
    const sun = bodyPosition('Sun', date, elazig).at
    const moon = bodyPosition('Moon', date, elazig).at
    const angle = (Math.acos(sun[0] * moon[0] + sun[1] * moon[1] + sun[2] * moon[2]) * 180) / Math.PI
    expect(angle).toBeLessThan(0.5)
    expect(moonLight(date)).toBeLessThan(0.01)
  })
})

describe('izdüşüm', () => {
  it('başucu haritasında kuzey üstte, doğu soldadır', () => {
    const project = stereographic(180, 90, 1, [0, 0])
    const north = project(fromAzimuth(0, 0))!
    const east = project(fromAzimuth(90, 0))!
    expect(north[1]).toBeCloseTo(-2)
    expect(east[0]).toBeCloseTo(-2)
  })
  it('güneye bakarken doğu solda, batı sağdadır', () => {
    const project = stereographic(180, 0, 1, [0, 0])
    expect(project(fromAzimuth(120, 0))![0]).toBeLessThan(0)
    expect(project(fromAzimuth(240, 0))![0]).toBeGreaterThan(0)
    expect(project(fromAzimuth(180, 40))![1]).toBeLessThan(0)
  })
  it('çizgileri ufukta ve yazı alanında keser', () => {
    const cut = clipToHorizon(fromAzimuth(0, 10), fromAzimuth(0, -10))!
    expect(cut[1][2]).toBeCloseTo(0)
    expect(clipToHorizon(fromAzimuth(0, -5), fromAzimuth(0, -10))).toBeNull()
    expect(outside([[0, 5], [10, 5]], { x: 4, y: 0, w: 2, h: 10 })).toEqual([
      [[0, 5], [4, 5]],
      [[6, 5], [10, 5]],
    ])
    expect(outside([[0, 20], [10, 20]], { x: 4, y: 0, w: 2, h: 10 })).toHaveLength(1)
  })
})
