// The same table as Couch TV's horizon.css, so the two apps read as one.
export const GROUNDS = {
  night: { top: '#121d2d', foot: '#0a111c', dock: '#1c293b', tint: '#30415a', ink: '#f1f4f8', ink2: '#b7c2d1', focus: '#ffd9a8', on: '#16202f', glow: '#f0b46e', line: '#3d4d65' },
  dawn: { top: '#3a3446', foot: '#26242f', dock: '#494257', tint: '#665b74', ink: '#fbf2ee', ink2: '#d8c8cd', focus: '#ffd8bf', on: '#2a2130', glow: '#ffab7d', line: '#75677f' },
  day: { top: '#e5ebe3', foot: '#d2dcd1', dock: '#f5f8f3', tint: '#c6d3c5', ink: '#14241c', ink2: '#3e5146', focus: '#1f4a37', on: '#f5f9f5', glow: '#ad4e10', line: '#b7c5b6' },
  dusk: { top: '#36293a', foot: '#211b28', dock: '#453549', tint: '#65495f', ink: '#fdf1ea', ink2: '#dac5c4', focus: '#ffd0a4', on: '#2b1d28', glow: '#ff9d5c', line: '#745568' },
  grey: { top: '#2f3742', foot: '#1f252e', dock: '#3d4653', tint: '#566172', ink: '#f1f4f7', ink2: '#c2cad4', focus: '#dfe9f3', on: '#1c242e', glow: '#f0b27a', line: '#5d6878' },
  storm: { top: '#2c3743', foot: '#1d252e', dock: '#394653', tint: '#53616f', ink: '#f1f5f7', ink2: '#c0cbd3', focus: '#e2edf4', on: '#1a232c', glow: '#f2b777', line: '#5a6977' },
  overcast: { top: '#dfe5e7', foot: '#cdd5d8', dock: '#f2f5f6', tint: '#c0cbd0', ink: '#17232a', ink2: '#41505a', focus: '#24414f', on: '#f4f8fa', glow: '#a5501c', line: '#b2bfc5' },
  rain: { top: '#cbd4d8', foot: '#b9c4c9', dock: '#e3e9eb', tint: '#aab8bf', ink: '#142028', ink2: '#374751', focus: '#1f3d4c', on: '#f2f7fa', glow: '#93430f', line: '#9dacb4' },
  snow: { top: '#eef2f6', foot: '#dde4eb', dock: '#fbfcfe', tint: '#ccd7e2', ink: '#152230', ink2: '#40505f', focus: '#23425f', on: '#f6fafe', glow: '#a94e1c', line: '#bfccd9' },
  fog: { top: '#dbe1e3', foot: '#ccd4d7', dock: '#eff2f3', tint: '#bdc8cc', ink: '#18242a', ink2: '#414f56', focus: '#29444f', on: '#f4f8f9', glow: '#a24e1d', line: '#b0bcc1' },
  dust: { top: '#ead9bd', foot: '#dbc6a4', dock: '#f7ecd8', tint: '#d3ba92', ink: '#2c2011', ink2: '#5a4729', focus: '#5b3c14', on: '#fdf6e8', glow: '#a0420a', line: '#c7ae86' },
  dusty: { top: '#3a2c1f', foot: '#241b13', dock: '#4a3a2a', tint: '#69533c', ink: '#fbf1e2', ink2: '#d8c6ab', focus: '#ffdca2', on: '#2a1f13', glow: '#f7ad5c', line: '#77603f' },
}

const MIN = 60000
// Couch TV turns at a sun 7 degrees under the hills and 9 over them. In Amman that is about 31 minutes
// outside sunrise and sunset and 50 minutes inside.
const DARK = 31 * MIN
const HIGH = 50 * MIN

export const turnsOf = ({ rise, set }) => [rise - DARK, rise + HIGH, set - HIGH, set + DARK]

export const phaseOf = (now, sun) => {
  const [dawn, day, dusk, night] = turnsOf(sun)
  if (now < dawn || now > night) return 'night'
  if (now < day) return 'dawn'
  return now > dusk ? 'dusk' : 'day'
}

export const groundOf = (kind, now, sun) => {
  const phase = phaseOf(now, sun)
  if (!GROUNDS[kind]) return phase
  if (phase === 'day') return kind
  return kind === 'dust' ? 'dusty' : phase === 'night' ? phase : 'grey'
}
