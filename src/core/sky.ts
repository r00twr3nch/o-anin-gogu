import {
  Body,
  Equator,
  Horizon,
  Illumination,
  Observer,
  Rotation_EQJ_HOR,
} from 'astronomy-engine'

export type Vec = [number, number, number]
export type Place = { lat: number; lon: number }

const RAD = Math.PI / 180

export function unit(lonDeg: number, latDeg: number): Vec {
  const lon = lonDeg * RAD
  const lat = latDeg * RAD
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
}

export function fromAzimuth(azimuth: number, altitude: number): Vec {
  return unit(-azimuth, altitude)
}

export function skyRotation(date: Date, place: Place) {
  const m = Rotation_EQJ_HOR(date, new Observer(place.lat, place.lon, 0)).rot
  return (ra: number, dec: number): Vec => {
    const [x, y, z] = unit(ra, dec)
    return [
      m[0][0] * x + m[1][0] * y + m[2][0] * z,
      m[0][1] * x + m[1][1] * y + m[2][1] * z,
      m[0][2] * x + m[1][2] * y + m[2][2] * z,
    ]
  }
}

export type BodyPosition = { body: PlanetName; at: Vec; altitude: number }
export const planetNames = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] as const
export type PlanetName = (typeof planetNames)[number] | 'Sun' | 'Moon'

export function bodyPosition(name: PlanetName, date: Date, place: Place): BodyPosition {
  const observer = new Observer(place.lat, place.lon, 0)
  const eq = Equator(Body[name], date, observer, true, true)
  const hor = Horizon(date, observer, eq.ra, eq.dec)
  return { body: name, at: fromAzimuth(hor.azimuth, hor.altitude), altitude: hor.altitude }
}

export function moonLight(date: Date) {
  return Illumination(Body.Moon, date).phase_fraction
}
