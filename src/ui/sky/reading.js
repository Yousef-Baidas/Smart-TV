// One weather reading: what the sky over Amman is doing, and until when it may be shown. The codes,
// the dust limits and the three hours are Couch TV's (weather-reading.js), so both screens agree.
const KEEP_MS = 3 * 3600000

// Every code Open-Meteo documents (open-meteo.com/en/docs, "WMO Weather interpretation codes").
const CODES = {
  clear: [0, 1],
  cloud: [2],
  overcast: [3],
  fog: [45, 48],
  rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
  snow: [71, 73, 75, 77, 85, 86],
  storm: [95, 96, 97, 99],
}
export const KINDS = Object.keys(CODES).concat('dust')
const DRY = ['clear', 'cloud', 'overcast']

// No code says dust. It takes both numbers: dust near the ground in ug/m3, and the haze of the whole
// air column (aerosol optical depth). In Amman either one alone also comes up on clear days.
export const kindOf = (code, dust, aod) => {
  const kind = Object.keys(CODES).filter((k) => CODES[k].indexOf(code) >= 0)[0] || null
  return DRY.indexOf(kind) >= 0 && dust >= 100 && aod >= 0.5 ? 'dust' : kind
}

// The two services' answers as a reading, or null when there's no weather in them. `air` may be null.
export const toReading = (forecast, air, now) => {
  const c = forecast && forecast.current
  // A null would round to 0 degrees and a clear sky.
  if (!c || typeof c.temperature_2m !== 'number' || typeof c.weather_code !== 'number') return null
  const a = (air && air.current) || {}
  const kind = kindOf(c.weather_code, a.dust, a.aerosol_optical_depth)
  return kind ? { tempC: Math.round(c.temperature_2m) + 0, kind, place: 'Amman', at: now } : null
}

// The reading while it's under three hours old, else null. A TV's clock may be set back a little
// after a reading was taken, so five minutes ahead still counts.
export const fresh = (r, now) => {
  if (!r || typeof r.tempC !== 'number' || KINDS.indexOf(r.kind) < 0) return null
  const age = now - r.at
  return age > -300000 && age < KEEP_MS ? r : null
}
