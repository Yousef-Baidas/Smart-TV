// The light of the hour: Couch TV's "Valley" tables (tv-home/web/valley.js), so the two skies match.
export const mix = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], f)) : a + (b - a) * f)
export const ramp = (a, b, v) => {
  const f = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16))
export const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${+a.toFixed(4)})`
const table = (rows) => rows.map((r) => r.map((v) => (typeof v === 'string' ? rgb(v) : v)))

// Rows are [sun altitude, value, value, ...], low to high.
const between = (rows, alt) => {
  if (alt <= rows[0][0]) return rows[0].slice(1)
  for (let i = 1; i < rows.length; i++) {
    const [low, high] = [rows[i - 1], rows[i]]
    if (alt <= high[0]) return mix(low.slice(1), high.slice(1), (alt - low[0]) / (high[0] - low[0]))
  }
  return rows[rows.length - 1].slice(1)
}

// Clear air: top, middle, along the hills, then the color and strength of the light around the sun.
const AM = table([
  [-15, '#060c1b', '#0c1830', '#16253f', '#6a6f9a', 0],
  [-9, '#0b1631', '#1b2c52', '#4a4f78', '#b9767a', 0.3],
  [-5, '#1a2d5b', '#4a5a8c', '#c18f96', '#f09a80', 0.55],
  [-1.5, '#365490', '#8492bb', '#eab8a4', '#ffb083', 0.75],
  [2, '#4a77b2', '#9db0cf', '#f4d0b0', '#ffd096', 0.85],
  [8, '#4f88c5', '#9bbfdd', '#ebdcc6', '#fff0d0', 0.75],
  [17, '#4384c8', '#86b7de', '#d3e2ea', '#fff8e6', 0.6],
  [32, '#3578c2', '#6fa9db', '#c0d9e9', '#fffaf0', 0.55],
])
const PM = table([
  [-15, '#060c1b', '#0c1830', '#16253f', '#6a5f8a', 0],
  [-9, '#0c1534', '#232c5a', '#54456f', '#a45a64', 0.32],
  [-5, '#18285a', '#50497e', '#b0616e', '#ea6f52', 0.6],
  [-1.5, '#2c447f', '#896f95', '#e98a5c', '#ff8a48', 0.85],
  [2, '#3f6299', '#a99ba6', '#f2ad6c', '#ffb35a', 0.9],
  [8, '#4a7eb6', '#a3b9c4', '#efd3a0', '#ffdf9c', 0.8],
  [17, '#4283c4', '#8bb6d6', '#dbe0d8', '#fff4d8', 0.62],
  [32, '#3578c2', '#6fa9db', '#c0d9e9', '#fffaf0', 0.55],
])

// Other weather: top, middle, low, sun glow, its strength, then for the clouds their shade, their
// light, how much of it from a high sun and how much from a low one.
const AIR = {
  overcast: table([
    [-10, '#1a2029', '#232a35', '#2d343f', '#000000', 0, '#181e28', '#434a57', 0.85, 0.3],
    [-2, '#3a3f55', '#5c5a70', '#a08487', '#e8a98c', 0.3, '#454558', '#d09a8a', 0.2, 0.7],
    [10, '#7f8d9b', '#93a0ab', '#a7b1b8', '#f3ead8', 0.5, '#74828f', '#dbe2e8', 0.8, 0.3],
  ]),
  rain: table([
    [-10, '#0f151d', '#151c26', '#1e2731', '#000000', 0, '#0e141c', '#28323f', 0.75, 0.2],
    [-1, '#363d4c', '#434a58', '#5f646f', '#a58f88', 0.1, '#343b48', '#727582', 0.5, 0.5],
    [10, '#5d6b77', '#6b7883', '#7f8b94', '#dfe3e0', 0.12, '#4f5c68', '#93a0aa', 0.75, 0.2],
  ]),
  storm: table([
    [-10, '#070a14', '#0b101c', '#131a2a', '#000000', 0, '#05080f', '#1b2338', 0.8, 0.4],
    [-1, '#20283a', '#2d3546', '#4b505f', '#8d7a80', 0.08, '#1d2433', '#585c6e', 0.4, 0.6],
    [10, '#2e3a47', '#3e4b58', '#5f6d78', '#c9d0c8', 0.06, '#25303c', '#75838e', 0.55, 0.35],
  ]),
  snow: table([
    [-10, '#18233a', '#202d45', '#2a3850', '#000000', 0, '#19243a', '#34435e', 0.7, 0.2],
    [-1, '#6f7993', '#8a90a6', '#a9a9b8', '#f0c8b4', 0.2, '#7b839a', '#b7b3c1', 0.5, 0.5],
    [10, '#b4bfca', '#c2cbd4', '#ced6de', '#fffdf6', 0.3, '#929eac', '#d2dae2', 0.7, 0.2],
  ]),
  fog: table([
    [-10, '#1b2430', '#222c39', '#2b3543', '#000000', 0],
    [-1, '#737c8c', '#8b919c', '#a3a5ac', '#f2cdb8', 0.25],
    [10, '#b6c0c6', '#c1cace', '#cad1d5', '#fffdf2', 0.55],
  ]),
  dust: table([
    [-10, '#1c1612', '#281f18', '#3a2d22', '#000000', 0, '#1c1612', '#4a3a2b', 0.4, 0.4],
    [-1, '#6a4a36', '#8a5d40', '#ad7147', '#f0a060', 0.35, '#6b4b36', '#c48a58', 0.4, 0.5],
    [10, '#a27c4a', '#b68b56', '#c0955f', '#fff3d4', 0.8, '#9a7646', '#d9b27a', 0.5, 0.4],
  ]),
}

// Which relit picture goes with which height of the sun.
const LAND = {
  am: [[-13, 'night'], [-5, 'first'], [1.5, 'rise'], [11, 'morn'], [25, 'day']],
  pm: [[-13, 'night'], [-5, 'dusk'], [0.5, 'set'], [8, 'gold'], [24, 'day']],
  overcast: [[-9, 'greynight'], [6, 'greyday']],
  rain: [[-9, 'rainnight'], [6, 'rainday']],
  storm: [[-9, 'stormnight'], [6, 'stormday']],
  snow: [[-7, 'snownight'], [5, 'snowday']],
  fog: [[-7, 'fognight'], [5, 'fogday']],
  dust: [[-9, 'dustnight'], [6, 'dustday']],
}
export const STRIPS = { clear: 'cirrus', cloud: 'heap', overcast: 'deck', rain: 'deck', storm: 'storm', snow: 'deck', dust: 'deck' }
// How solid the clouds are under each weather that isn't clear air.
const SOLID = { overcast: 0.94, rain: 1, storm: 1, snow: 0.85, dust: 0.3 }

// Pale weather takes dark text. The hills pass the grey where neither reads in about two minutes, and
// the text turns there.
const TURN = -1.6
const PALE = { fog: [0.31, 0.64], snow: [0.27, 0.77] }
const gate = (kind, alt) => {
  const [low, high] = PALE[kind]
  return alt < TURN ? low * ramp(-9, TURN, alt) : high + (1 - high) * ramp(TURN - 0.5, 6, alt)
}
export const toneOf = (kind, alt) => (PALE[kind] && alt >= TURN ? 'dark' : 'light')
export const clearAir = (kind) => kind === 'clear' || kind === 'cloud'
export const starry = (kind, alt) => clearAir(kind) && alt < -8

// White text stands on the clouds themselves, which are too bright for it on an overcast noon.
export const SHADE = [24, 30, 38]
export const shadeOf = (kind, alt) => (kind === 'overcast' ? 0.45 * ramp(-4, 8, alt) : 0)

export const colorsOf = ({ kind, alt, ha }) => {
  if (clearAir(kind)) return between(ha < 0 ? AM : PM, alt)
  const c = between(AIR[kind], alt)
  const shade = shadeOf(kind, alt)
  return shade ? c.map((x) => (Array.isArray(x) ? mix(x, SHADE, shade) : x)) : c
}

// Where they stand on the 1920 x 560 picture. The sun keeps to the open middle: left in the morning,
// right in the evening. Height grows fast near the hills and slowly near the top, so a winter noon and
// a summer noon both fit.
const climb = (alt) => 250 * (1 - Math.exp(-(alt + 0.83) / 26))
export const sunSpot = (s) => {
  const f = Math.max(-0.06, Math.min(1.06, s.dayFrac))
  return { x: 800 + 690 * f, y: Math.min(303 - 28 * f - climb(s.alt), 420) }
}
export const moonSpot = (m) => {
  const f = Math.max(-1, Math.min(1, m.ha / 95))
  return { x: 1145 + 345 * f, y: Math.min(290 - 14 * (f + 1) - climb(m.alt), 420), tilt: f * 0.9 }
}

// The clouds' shade, their light, how much light from a high sun, from a low sun, and how solid.
export const cloudLook = (s, c) => {
  const { kind, alt, moon } = s
  if (!clearAir(kind)) return [c[5], c[6], c[7], c[8], SOLID[kind]]
  const night = ramp(-4, -12, alt)
  const low = ramp(14, 1, alt)
  const am = s.ha < 0
  const moonlit = Math.max(0, Math.min(1, moon.alt / 20)) * moon.lit
  let light = mix(mix([255, 255, 255], am ? [255, 214, 184] : [255, 192, 132], low), mix([44, 58, 88], [104, 122, 158], moonlit), night)
  if (alt < 1) light = mix(light, mix(am ? [240, 160, 150] : [238, 120, 92], light, ramp(-5, -12, alt)), ramp(1, -4, alt))
  let shade = mix(mix([150, 168, 190], am ? [138, 128, 156] : [124, 104, 128], low), [18, 26, 44], ramp(2, -12, alt))
  if (kind === 'clear') shade = mix(shade, light, 0.55)
  return [shade, light, mix(1, 0.25, low), low * mix(1, 0.8, night), kind === 'clear' ? mix(0.62, 0.42, night) : 1]
}

// The two pictures of the valley for this height of the sun, how far between them, and the light on them.
export const landLook = (s, c) => {
  const { kind, alt } = s
  const rows = LAND[kind] || (s.ha < 0 ? LAND.am : LAND.pm)
  let i = 0
  while (i < rows.length - 2 && alt > rows[i + 1][0]) i++
  const f = PALE[kind] ? gate(kind, alt) : ramp(rows[i][0], rows[i + 1][0], alt)
  const side = s.rtl ? '-r' : ''
  const a = rows[f === 1 ? i + 1 : i][1] + side
  const b = rows[f === 0 ? i : i + 1][1] + side
  const p = sunSpot(s)
  // Under cloud the far hills still take the evening's color.
  const dusk = LAND[kind] && !PALE[kind] ? ramp(-9, -1, alt) * ramp(9, 1, alt) : 0
  // The sun's light spills over the ridge it stands on.
  const spill = clearAir(kind) ? 0.5 * c[4] * ramp(20, 0, alt) * ramp(-9, -1, alt) : 0
  return { a, b, f: a === b ? 0 : f, dusk, spill, low: dusk > 0.01 ? c[2] : 0, glow: dusk > 0.01 || spill > 0.01 ? c[3] : 0, x: spill > 0.01 ? p.x : 0, y: spill > 0.01 ? p.y : 0, shade: shadeOf(kind, alt) }
}

// The colors and strengths of the two banks of mist, back one first.
export const mistLook = ({ kind, alt }) => {
  const n = PALE[kind] ? 1 - gate(kind, alt) : ramp(4, -8, alt)
  if (kind === 'fog') return [0.75, 0.7].map((a) => [mix([222, 228, 230], [62, 74, 92], n), a])
  if (kind !== 'dust') return []
  return [
    [mix([222, 180, 124], [92, 70, 50], n), 0.75],
    [mix([146, 106, 64], [62, 46, 33], n), 0.55],
  ]
}
