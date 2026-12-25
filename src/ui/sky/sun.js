// Where the sun and moon stand over Amman, in degrees. Good to about a degree, from the largest terms
// of their orbits.
export const AMMAN = { lat: 31.9539, lon: 35.9106 }

const DEG = Math.PI / 180
const MIN = 60000
const DAY = 86400000
// Jordan keeps UTC+3 all year.
const ZONE = 3 * 3600000
const TILT = 23.439 * DEG
const LAT = AMMAN.lat * DEG
// Sunrise and sunset: the top edge of the sun, lifted by the air.
const HORIZON = -0.833

// Days since noon UTC on 1 January 2000.
const days = (ms) => ms / DAY - 10957.5

const place = (n, ra, dec) => {
  const turn = (280.46 + 360.9856474 * n + AMMAN.lon) * DEG - ra
  const h = Math.atan2(Math.sin(turn), Math.cos(turn))
  return {
    alt: Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h)) / DEG,
    ha: h / DEG,
    dec,
  }
}

const sunLon = (n) => {
  const g = (357.528 + 0.9856003 * n) * DEG
  return 280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)
}

export const sunAt = (ms) => {
  const n = days(ms)
  const l = sunLon(n) * DEG
  return place(n, Math.atan2(Math.cos(TILT) * Math.sin(l), Math.cos(l)), Math.asin(Math.sin(TILT) * Math.sin(l)))
}

export const moonAt = (ms) => {
  const n = days(ms)
  const m = (134.963 + 13.064993 * n) * DEG
  const f = (93.272 + 13.22935 * n) * DEG
  const l = (218.316 + 13.176396 * n + 6.289 * Math.sin(m)) * DEG
  const b = 5.128 * DEG * Math.sin(f)
  const p = place(
    n,
    Math.atan2(Math.sin(l) * Math.cos(TILT) - Math.tan(b) * Math.sin(TILT), Math.cos(l)),
    Math.asin(Math.sin(b) * Math.cos(TILT) + Math.cos(b) * Math.sin(TILT) * Math.sin(l)),
  )
  const past = (((l / DEG - sunLon(n)) % 360) + 360) % 360
  return { alt: p.alt, ha: p.ha, lit: (1 - Math.cos(past * DEG)) / 2, waxing: past < 180 }
}

// Sunrise and sunset of the Amman day `ms` falls in, as times in ms: the first minute each has happened by.
export const dayTimes = (ms) => {
  const start = Math.floor((ms + ZONE) / DAY) * DAY - ZONE
  const cross = (from, to, rising) => {
    while (to - from > 1000) {
      const mid = (from + to) / 2
      if (sunAt(mid).alt >= HORIZON === rising) to = mid
      else from = mid
    }
    return Math.ceil(to / MIN) * MIN
  }
  const noon = start + 12 * 60 * MIN
  return { rise: cross(start, noon, true), set: cross(noon, start + DAY, false) }
}

// Everything the picture needs to know of the hour. `dayFrac` runs 0 to 1 from sunrise to sunset.
export const standing = (ms) => {
  const s = sunAt(ms)
  const half = Math.acos((Math.sin(HORIZON * DEG) - Math.sin(LAT) * Math.sin(s.dec)) / (Math.cos(LAT) * Math.cos(s.dec))) / DEG
  return { at: ms, alt: s.alt, ha: s.ha, dayFrac: 0.5 + s.ha / (2 * half), moon: moonAt(ms) }
}
