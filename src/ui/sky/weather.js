// Amman's weather and hour, shared by every ValleySky. While one is active it looks at the clock each
// minute and asks Open-Meteo each half hour. With none active no timer runs.
import { createSignal } from 'solid-js'
import { currentLocale } from '../../services/i18n.js'
import { AMMAN, dayTimes, standing, sunAt } from './sun.js'
import { fresh, toReading } from './reading.js'
import { toneOf } from './light.js'

const KEY = 'moonfin.valleySky'
const MIN = 60000
const EVERY = 30 * MIN
const RETRY = 5 * MIN
const FORECAST_MS = 15000
const AIR_MS = 6000

const at = `latitude=${AMMAN.lat}&longitude=${AMMAN.lon}&forecast_days=1`
const FORECAST = `https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,weather_code`
const AIR = `https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=dust,aerosol_optical_depth`

const stored = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch (e) {
    return null
  }
}
const store = (r) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(r))
  } catch (e) {}
}

// Set by the lab page only: { kind, at, tempC }.
let pin = null
let last = stored()
let tried = 0
let asking = false
let holders = 0
let timer = null

const clock = () => (pin && pin.at) || Date.now()
const current = (now) =>
  pin && pin.kind ? { tempC: pin.tempC === undefined ? 14 : pin.tempC, kind: pin.kind, place: 'Amman', at: now } : fresh(last, now)

// While the sun is well up or well down five minutes change nothing you can see, and each new picture
// of the sky is an upload.
const settled = (now) => (Math.abs(sunAt(now).alt) < 12 ? now : now - (now % (5 * MIN)))

const look = () => {
  const now = clock()
  const r = current(now)
  return { kind: r ? r.kind : 'clear', rtl: /^(ar|fa|ur)\b/i.test(currentLocale()), ...standing(settled(now)) }
}

const same = (a, b) => a === b || (!!a && !!b && a.at === b.at && a.kind === b.kind && a.tempC === b.tempC)
const sameTimes = (a, b) => a.rise === b.rise
const sameLook = (a, b) => a.kind === b.kind && a.at === b.at && a.rtl === b.rtl

const [weather, setWeather] = createSignal(current(clock()), { equals: same })
const [sunTimes, setTimes] = createSignal(dayTimes(clock()), { equals: sameTimes })
const [sky, setSky] = createSignal(look(), { equals: sameLook })
const [skyTone, setTone] = createSignal(toneOf(sky().kind, sky().alt))
export { weather, sunTimes, sky, skyTone, setTone }

const refresh = () => {
  const now = clock()
  setWeather(current(now))
  setTimes(dayTimes(now))
  setSky(look())
}

const within = (ms, promise) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))])
const getJson = (url, ms) =>
  within(
    ms,
    fetch(url, { referrerPolicy: 'no-referrer' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  )

const ask = () => {
  const now = Date.now()
  // A clock set back after launch must not hold the next ask for hours.
  const since = (then) => (then > now ? Infinity : now - then)
  if (pin || asking || since(tried) < RETRY || since(last ? last.at : 0) < EVERY) return
  asking = true
  tried = now
  Promise.all([getJson(FORECAST, FORECAST_MS), getJson(AIR, AIR_MS)]).then(([forecast, air]) => {
    asking = false
    const r = toReading(forecast, air, Date.now())
    if (!r) return
    last = r
    store(r)
    if (holders) refresh()
  })
}

const tick = () => {
  refresh()
  ask()
  timer = setTimeout(tick, MIN - (Date.now() % MIN))
}

// Keeps the clock and the weather going until the returned function is called.
export const hold = () => {
  if (holders++ === 0) tick()
  return () => {
    if (--holders === 0) clearTimeout(timer)
  }
}

export const pinSky = (p) => {
  pin = p
  refresh()
}
