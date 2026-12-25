// Paints the sky's pictures on canvases, one per layer, for scene.js to upload. The drawing is Couch
// TV's (tv-home/web/valley.js). An uploaded canvas is emptied, so each call makes a new one.
import { assetUrl } from '../../utils/assetUrl.js'
import { STRIP_H, W } from './motion.js'
import { SHADE, clearAir, css, mix, moonSpot, ramp, sunSpot } from './light.js'

export const LAND_Y = 226
const LAND_H = 334
const SKY_H = 320
const STRIP_W = W / 2

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const decode = (blob) => {
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob)
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = reject
    img.src = url
  })
}
// Read as bytes, since an <img> from a packaged app's file:// taints the canvas it's drawn on.
const picture = (name) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', assetUrl(`sky/${name}.webp`), true)
    xhr.responseType = 'blob'
    xhr.onload = () => (xhr.response && xhr.response.size && (xhr.status === 0 || xhr.status === 200) ? resolve(xhr.response) : reject(new Error(`sky/${name}.webp: ${xhr.status}`)))
    xhr.onerror = reject
    xhr.send(null)
  }).then(decode)

// Each named picture by its name, null for one that won't load.
export const loadPictures = (names) => {
  const got = {}
  return Promise.all(
    names.map((name) =>
      picture(name)
        .catch((e) => (console.warn('[sky]', e), null))
        .then((img) => (got[name] = img)),
    ),
  ).then(() => got)
}
export const releasePictures = (got) => Object.keys(got).forEach((name) => got[name] && got[name].close && got[name].close())

const oval = (g, x, y, rx, ry, stops) => {
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const q = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  stops.forEach(([at, color, a]) => q.addColorStop(at, css(color, a)))
  g.fillStyle = q
  g.fillRect(-rx, -rx, 2 * rx, 2 * rx)
  g.restore()
}
const faded = (color, k, stops) => stops.map(([at, a]) => [at, color, a * k])

const FACE = 84
// The moon through `veil`, 1 for clear air. Under cloud only its glow comes through.
const moon = (g, face, m, alt, veil) => {
  if (m.alt < -3) return
  const p = moonSpot(m)
  const dark = ramp(4, -8, alt)
  const low = ramp(16, 0, m.alt)
  const a = mix(0.42 * ramp(3, 14, m.alt), 1, dark) * veil
  const k = dark * m.lit * a
  const warm = mix([232, 238, 255], [255, 205, 150], low)
  if (dark > 0) {
    oval(g, p.x, p.y, 330, 250, faded(warm, k, [[0, 0.2], [0.25, 0.1], [1, 0]]))
    oval(g, p.x, p.y, 90, 90, faded(warm, k, [[0, 0.42], [0.25, 0.3], [0.5, 0.1], [0.75, 0.025], [1, 0]]))
  }
  if (veil < 1) return oval(g, p.x, p.y, 40, 40, faded(warm, k, [[0, 0.55], [0.35, 0.42], [0.7, 0.1], [1, 0]]))
  const c = canvas(FACE, FACE)
  const h = c.getContext('2d')
  // The lit edge is on the right, and the edge of the shadow is half an ellipse.
  const e = 42 * (1 - 2 * m.lit)
  h.beginPath()
  h.arc(42, 42, 41, -Math.PI / 2, Math.PI / 2)
  h.ellipse(42, 42, Math.abs(e), 41, 0, Math.PI / 2, -Math.PI / 2, e > 0)
  h.fill()
  h.globalCompositeOperation = 'source-in'
  h.save()
  if (!m.waxing) {
    h.translate(FACE, 0)
    h.scale(-1, 1)
  }
  h.drawImage(face, 0, 0)
  h.restore()
  h.globalCompositeOperation = 'source-atop'
  h.fillStyle = css([255, 178, 104], 0.5 * low)
  h.fillRect(0, 0, FACE, FACE)
  g.save()
  g.translate(p.x, p.y)
  g.rotate(p.tilt)
  if (!m.waxing) g.scale(-1, 1)
  g.globalAlpha = a
  if (dark < 0.5) g.globalCompositeOperation = 'lighten'
  g.drawImage(c, -21, -21, 42, 42)
  g.restore()
}

const sunDisc = (g, p, kind, alt) => {
  if (kind !== 'fog' && kind !== 'dust') {
    const hot = mix([255, 238, 200], [255, 254, 248], ramp(0, 12, alt))
    oval(g, p.x, p.y, 130, 130, faded(hot, 1, [[0, 1], [0.17, 0.95], [0.22, 0.68], [0.32, 0.36], [0.5, 0.13], [0.75, 0.03], [1, 0]]))
    oval(g, p.x, p.y, 24, 24, faded(hot, 1, [[0, 1], [0.82, 1], [1, 0]]))
    return
  }
  const up = ramp(-1, 12, alt)
  const pale = kind === 'dust' ? mix([255, 196, 120], [255, 246, 222], up) : mix([246, 214, 196], [255, 255, 252], up)
  oval(g, p.x, p.y, 46, 46, faded(pale, mix(0.55, 1, up), [[0, 0.95], [0.44, 0.9], [0.56, 0.5], [0.75, 0.16], [1, 0]]))
}

const VEIL = { clear: 1, cloud: 1, overcast: 0.7, fog: 0.7, dust: 0.6 }
const starlight = (s) => (clearAir(s.kind) ? ramp(-6, -13, s.alt) : 0)
export const skyPictures = (s) => ['grain'].concat(starlight(s) > 0 ? 'stars' : [], clearAir(s.kind) ? 'moon' : [])
const GRAIN = 256
export const paintSky = (s, c, got) => {
  const { kind, alt } = s
  const out = canvas(W, SKY_H)
  const g = out.getContext('2d')
  const q = g.createLinearGradient(0, 0, 0, 290)
  q.addColorStop(0, css(c[0]))
  q.addColorStop(0.52, css(c[1]))
  q.addColorStop(0.97, css(c[2]))
  g.fillStyle = q
  g.fillRect(0, 0, W, SKY_H)
  if (got.stars) {
    g.globalAlpha = starlight(s)
    g.drawImage(got.stars, 0, 0)
    g.globalAlpha = 1
  }
  if (VEIL[kind]) moon(g, got.moon, s.moon, alt, VEIL[kind])
  const p = sunSpot(s)
  const k = c[4]
  if (k > 0.01) {
    const low = ramp(16, -1, alt)
    const y = Math.min(p.y, 292)
    oval(g, p.x, y, mix(620, 980, low), mix(420, 170, low), faded(c[3], k, [[0, 0.62], [0.18, 0.44], [0.45, 0.17], [0.75, 0.04], [1, 0]]))
    oval(g, p.x, y, 260, mix(260, 190, low), faded(c[3], k, [[0, 0.75], [0.3, 0.34], [0.65, 0.08], [1, 0]]))
  }
  for (let y = 0; y < SKY_H; y += GRAIN) for (let x = 0; x < W; x += GRAIN) g.drawImage(got.grain, x, y)
  if (alt > -3 && (clearAir(kind) || kind === 'fog' || kind === 'dust')) sunDisc(g, p, kind, alt)
  return out
}

// One cloud shape, colored by the light of the minute: its body, its tops and its undersides.
export const paintClouds = (body, tops, unders, [shade, light, high, low]) => {
  const a = canvas(STRIP_W, STRIP_H).getContext('2d')
  const b = canvas(STRIP_W, STRIP_H).getContext('2d')
  const ink = (g, img, color) => {
    g.globalAlpha = 1
    g.globalCompositeOperation = 'copy'
    g.drawImage(img, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = css(color)
    g.fillRect(0, 0, STRIP_W, STRIP_H)
  }
  ink(a, body, shade)
  a.globalCompositeOperation = 'source-atop'
  ink(b, tops, light)
  a.globalAlpha = high
  a.drawImage(b.canvas, 0, 0)
  ink(b, unders, light)
  a.globalAlpha = low
  a.drawImage(b.canvas, 0, 0)
  return a.canvas
}

export const paintLand = (a, b, o) => {
  const out = canvas(W, LAND_H)
  const g = out.getContext('2d')
  g.drawImage(a, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  if (a !== b) {
    g.globalAlpha = o.f
    g.drawImage(b, 0, 0)
    g.globalAlpha = 1
  }
  if (o.dusk > 0.01) {
    const q = g.createLinearGradient(0, 10, 0, LAND_H)
    q.addColorStop(0, css(mix(o.low, o.glow, 0.1), 0.5 * o.dusk))
    q.addColorStop(0.3, css(o.low, 0.24 * o.dusk))
    q.addColorStop(1, css(o.low, 0.04 * o.dusk))
    g.fillStyle = q
    g.fillRect(0, 0, W, LAND_H)
  }
  if (o.shade) {
    g.fillStyle = css(SHADE, o.shade)
    g.fillRect(0, 0, W, LAND_H)
  }
  if (o.spill > 0.01) oval(g, o.x, Math.min(o.y, 290) - LAND_Y, 330, 120, faded(o.glow, o.spill, [[0, 1], [0.3, 0.45], [0.65, 0.12], [1, 0]]))
  return out
}
