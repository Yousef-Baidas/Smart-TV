import { turnsOf } from './grounds.js'

// The picture of Home that index.html shows until the app has drawn the real one.
export const STILL_KEY = 'moonfin_home_preview'

// Only for an account the next launch opens without asking anything.
export const mayKeepStill = (settings, { authenticated, serverType }, hasPin) =>
  authenticated &&
  serverType !== 'silo' &&
  settings.alwaysAuthenticate !== true &&
  settings.autoLogin !== false &&
  settings.autoLoginBehavior === 'lastUser' &&
  !hasPin

const minuteOfDay = (ms) => {
  const d = new Date(ms)
  return d.getHours() * 60 + d.getMinutes()
}
// The part of the day whose ground the picture shows, as minutes of the day, 'from-to'.
export const stillHours = (now, sun) => {
  const turns = turnsOf(sun)
  const next = turns.findIndex((t) => now < t)
  const [from, to] = next < 1 ? [turns[3], turns[0]] : [turns[next - 1], turns[next]]
  return `${minuteOfDay(from)}-${minuteOfDay(to)}`
}
