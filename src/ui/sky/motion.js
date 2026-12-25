// What moves in the sky, as plain numbers scene.js writes to its nodes. Every mover is one object made
// with its node, and `move` only reads it, so a step allocates nothing.

export const W = 1920
export const OPEN_H = 560
// The cloud and mist pictures, which repeat across.
export const STRIP_H = 145

// Seconds for the clouds to cross one screen width.
const DRIFT = { clear: 900, cloud: 420, overcast: 480, rain: 300, storm: 240, snow: 540, dust: 260 }
// Each bank of mist, back one first: top, height, seconds for a screen width.
export const MISTS = {
  fog: [{ y: 210, h: 230, secs: 300 }, { y: 300, h: 300, secs: 170 }],
  dust: [{ y: 60, h: 270, secs: 75 }, { y: 250, h: 330, secs: 42 }],
}
// Rain and snow in two depths. A picture (scripts/skyPictures.mjs) repeats every `period` down and
// `slant` across, so it slides that far in `secs` and starts over. Snow also sways, `sway` px each way.
export const FALLS = {
  'rain-far': { period: 112, slant: 16, secs: 0.24, sway: 0 },
  'rain-near': { period: 196, slant: 28, secs: 0.24, sway: 0 },
  'snow-far': { period: 140, slant: 0, secs: 5.6, sway: 14, swaySecs: 6.5 },
  'snow-near': { period: 224, slant: 0, secs: 4.2, sway: 26, swaySecs: 4.6 },
}
export const FALLING = { rain: ['rain-far', 'rain-near'], storm: ['rain-far', 'rain-near'], snow: ['snow-far', 'snow-near'] }
export const FLASH_Y = -10

// Ms between two steps. Slow drift moves under a pixel in a step this long, and the renderer sleeps
// in between. What falls or blows needs 30 a second.
export const stepOf = (kind) => (FALLING[kind] || kind === 'dust' ? 33 : kind === 'clear' ? 200 : 100)

export const drift = (node, kind) => ({ node, does: 'drift', ms: DRIFT[kind] * 1000, back: kind === 'dust' })
export const mist = (node, m, kind) => ({ node, does: 'drift', ms: m.secs * 1000, back: kind === 'dust' })
export const fall = (node, name) => {
  const f = FALLS[name]
  return { node, does: 'fall', ms: f.secs * 1000, period: f.period, slant: f.slant, sway: f.sway, swayMs: (f.swaySecs || 1) * 1000 }
}
export const twinkle = (node) => ({ node, does: 'twinkle', ms: 6000 })
export const flash = (node) => ({ node, does: 'flash', ms: 13000 })

// One soft swell of light every 13 s, each in another part of the cloud: where it is, then its
// strength at each ms from its start.
const FLASHES = [
  { x: 620, at: [0, 312, 546, 1014], to: [0, 0.5, 0.36, 0] },
  { x: 1010, at: [0, 273, 975], to: [0, 0.36, 0] },
  { x: 240, at: [0, 351, 585, 1131], to: [0, 0.42, 0.28, 0] },
]
const FLASH_WAIT = 11700

const move = (m, t) => {
  const turns = t / m.ms
  const f = turns - Math.floor(turns)
  if (m.does === 'drift') m.node.x = m.back ? W * (f - 1) : -W * f
  else if (m.does === 'fall') {
    m.node.y = m.period * (f - 1)
    m.node.x = m.slant ? -m.slant * f : -m.sway * (1 + Math.sin((Math.PI * t) / m.swayMs))
  } else if (m.does === 'twinkle') m.node.alpha = 0.675 - 0.325 * Math.cos(Math.PI * turns)
  else {
    const one = FLASHES[Math.floor(turns) % FLASHES.length]
    const ms = f * m.ms - FLASH_WAIT
    let a = 0
    for (let i = 1; i < one.at.length; i++) {
      if (ms > one.at[i - 1] && ms <= one.at[i]) a = one.to[i - 1] + ((one.to[i] - one.to[i - 1]) * (ms - one.at[i - 1])) / (one.at[i] - one.at[i - 1])
    }
    m.node.x = one.x
    m.node.alpha = a
  }
}
export const moveAll = (movers, t) => {
  for (let i = 0; i < movers.length; i++) move(movers[i], t)
}
// Where everything stands on a set that shows no motion.
export const holdStill = (movers) => {
  moveAll(movers, 0)
  movers.forEach((m) => {
    if (m.does === 'flash') {
      m.node.x = FLASHES[0].x
      m.node.alpha = 0.35
    } else if (m.does === 'twinkle') m.node.alpha = 1
  })
}
