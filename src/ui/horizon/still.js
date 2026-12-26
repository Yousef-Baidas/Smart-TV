import { turnsOf } from './grounds.js'

export const STILL_KEY = 'moonfin_home_preview'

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
export const stillHours = (now, sun) => {
  const turns = turnsOf(sun)
  const next = turns.findIndex((t) => now < t)
  const [from, to] = next < 1 ? [turns[3], turns[0]] : [turns[next - 1], turns[next]]
  return `${minuteOfDay(from)}-${minuteOfDay(to)}`
}
