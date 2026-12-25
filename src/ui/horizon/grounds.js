// The Horizon look's colors for the light outside, the same table and names as Couch TV's horizon.css,
// so the two apps read as one. a and b are the ground's top and foot, film the still sky behind a title.
const row = (a, b, dock, tint, ink, ink2, focus, on, glow, line) => ({ a, b, dock, tint, ink, ink2, focus, on, glow, line })

export const GROUNDS = {
  night: row('#121d2d', '#0a111c', '#1c293b', '#30415a', '#f1f4f8', '#b7c2d1', '#ffd9a8', '#16202f', '#f0b46e', '#3d4d65'),
  dawn: row('#3a3446', '#26242f', '#494257', '#665b74', '#fbf2ee', '#d8c8cd', '#ffd8bf', '#2a2130', '#ffab7d', '#75677f'),
  day: row('#e5ebe3', '#d2dcd1', '#f5f8f3', '#c6d3c5', '#14241c', '#3e5146', '#1f4a37', '#f5f9f5', '#ad4e10', '#b7c5b6'),
  dusk: row('#36293a', '#211b28', '#453549', '#65495f', '#fdf1ea', '#dac5c4', '#ffd0a4', '#2b1d28', '#ff9d5c', '#745568'),
  grey: row('#2f3742', '#1f252e', '#3d4653', '#566172', '#f1f4f7', '#c2cad4', '#dfe9f3', '#1c242e', '#f0b27a', '#5d6878'),
  storm: row('#2c3743', '#1d252e', '#394653', '#53616f', '#f1f5f7', '#c0cbd3', '#e2edf4', '#1a232c', '#f2b777', '#5a6977'),
  overcast: row('#dfe5e7', '#cdd5d8', '#f2f5f6', '#c0cbd0', '#17232a', '#41505a', '#24414f', '#f4f8fa', '#a5501c', '#b2bfc5'),
  rain: row('#cbd4d8', '#b9c4c9', '#e3e9eb', '#aab8bf', '#142028', '#374751', '#1f3d4c', '#f2f7fa', '#93430f', '#9dacb4'),
  snow: row('#eef2f6', '#dde4eb', '#fbfcfe', '#ccd7e2', '#152230', '#40505f', '#23425f', '#f6fafe', '#a94e1c', '#bfccd9'),
  fog: row('#dbe1e3', '#ccd4d7', '#eff2f3', '#bdc8cc', '#18242a', '#414f56', '#29444f', '#f4f8f9', '#a24e1d', '#b0bcc1'),
  dust: row('#ead9bd', '#dbc6a4', '#f7ecd8', '#d3ba92', '#2c2011', '#5a4729', '#5b3c14', '#fdf6e8', '#a0420a', '#c7ae86'),
  dusty: row('#3a2c1f', '#241b13', '#4a3a2a', '#69533c', '#fbf1e2', '#d8c6ab', '#ffdca2', '#2a1f13', '#f7ad5c', '#77603f'),
}

const MIN = 60000
// Couch TV turns at a sun 7 degrees under the hills and 9 over them. In Amman that is about 31 minutes
// outside sunrise and sunset and 50 minutes inside.
const DARK = 31 * MIN
const HIGH = 50 * MIN

// When dawn, day, dusk and night begin.
export const turnsOf = ({ rise, set }) => [rise - DARK, rise + HIGH, set - HIGH, set + DARK]

const phaseOf = (now, sun) => {
  const [dawn, day, dusk, night] = turnsOf(sun)
  if (now < dawn || now > night) return 'night'
  if (now < day) return 'dawn'
  return now > dusk ? 'dusk' : 'day'
}

// [kind] is the weather's, or nothing while it isn't known.
export const groundOf = (kind, now, sun) => {
  const phase = phaseOf(now, sun)
  if (!GROUNDS[kind]) return phase
  if (phase === 'day') return kind
  return kind === 'dust' ? 'dusty' : phase === 'night' ? phase : 'grey'
}
