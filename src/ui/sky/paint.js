// Paints the sky's pictures on canvases, one per layer, for scene.js to upload. The drawing is Couch
// TV's (tv-home/web/valley.js). An uploaded canvas is emptied, so each call makes a new one.
import { assetUrl } from '../../utils/assetUrl.js'
import { SHADE, clearAir, css, mix, moonSpot, ramp, sunSpot } from './light.js'

export const W = 1920
export const OPEN_H = 560
export const LAND_Y = 226
const LAND_H = 334
const SKY_H = 320
// The cloud and mist pictures, which repeat across.
const STRIP_W = 960
const STRIP_H = 145

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
// The same numbers every time, so a picture never changes between two starts.
const random = (seed) => (a, b) => {
  seed = (seed * 16807) % 2147483647
  return a + (seed / 2147483647) * (b - a)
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

let grain = null
// Grain, so a dark gradient doesn't step.
const grainOf = (g) => {
  if (!grain) {
    grain = canvas(256, 256)
    const c = grain.getContext('2d')
    const d = c.createImageData(256, 256)
    const r = random(31)
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = r(0, 1) < 0.5 ? 0 : 255
      d.data[i + 3] = r(0, 4.5)
    }
    c.putImageData(d, 0, 0)
  }
  return g.createPattern(grain, 'repeat')
}

let dots = null
const stars = (g, a) => {
  if (!dots) {
    const r = random(1009)
    dots = []
    for (let i = 0; i < 420; i++) {
      const m = Math.pow(r(0, 1), 5)
      const y = Math.pow(r(0, 1), 1.15) * 275
      dots.push([r(0, W), y, 1 + m * 1.3, (0.32 + 0.75 * m) * (1 - (0.75 * y) / 275), r(0, 1) < 0.25 ? [255, 226, 200] : [214, 226, 255]])
    }
  }
  dots.forEach(([x, y, size, bright, color]) => {
    g.fillStyle = css(color, bright * a)
    g.fillRect(x, y, size, size)
    if (size <= 1.6) return
    g.fillStyle = css(color, bright * a * 0.22)
    g.fillRect(x - 1, y, size + 2, size)
    g.fillRect(x, y - 1, size, size + 2)
  })
}

const FACE = 84
const SEAS = [[31, 22, 15], [51, 25, 9], [58, 36, 10], [69, 30, 5], [67, 46, 7], [59, 53, 5], [17, 36, 17], [20, 58, 6], [32, 56, 10], [40, 40, 9]]
let face = null
const moonFace = () => {
  if (face) return face
  face = canvas(FACE, FACE)
  const g = face.getContext('2d')
  const r = random(77)
  const q = g.createRadialGradient(42, 42, 0, 42, 42, 42)
  q.addColorStop(0, '#fffdf4')
  q.addColorStop(0.8, '#f3efe2')
  q.addColorStop(1, '#d8d3c6')
  g.fillStyle = q
  g.beginPath()
  g.arc(42, 42, 41, 0, 7)
  g.fill()
  g.globalCompositeOperation = 'source-atop'
  const sea = [[0, [140, 143, 156], 0.11], [0.55, [140, 143, 156], 0.08], [1, [128, 130, 138], 0]]
  SEAS.forEach(([x, y, size]) => {
    for (let j = 0; j < 5; j++) oval(g, x + r(-4, 4), y + r(-4, 4), size * r(0.9, 1.35), size * r(0.8, 1.2), sea)
  })
  oval(g, 44, 68, 5, 5, [[0, [255, 255, 255], 0.7], [1, [255, 255, 255], 0]])
  return face
}

// The moon through `veil`, 1 for clear air. Under cloud only its glow comes through.
const moon = (g, m, alt, veil) => {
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
  h.drawImage(moonFace(), 0, 0)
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
export const paintSky = (s, c) => {
  const { kind, alt } = s
  const out = canvas(W, SKY_H)
  const g = out.getContext('2d')
  const q = g.createLinearGradient(0, 0, 0, 290)
  q.addColorStop(0, css(c[0]))
  q.addColorStop(0.52, css(c[1]))
  q.addColorStop(0.97, css(c[2]))
  g.fillStyle = q
  g.fillRect(0, 0, W, SKY_H)
  const dark = ramp(-6, -13, alt)
  if (clearAir(kind) && dark > 0) stars(g, dark)
  if (VEIL[kind]) moon(g, s.moon, alt, VEIL[kind])
  const p = sunSpot(s)
  const k = c[4]
  if (k > 0.01) {
    const low = ramp(16, -1, alt)
    const y = Math.min(p.y, 292)
    oval(g, p.x, y, mix(620, 980, low), mix(420, 170, low), faded(c[3], k, [[0, 0.62], [0.18, 0.44], [0.45, 0.17], [0.75, 0.04], [1, 0]]))
    oval(g, p.x, y, 260, mix(260, 190, low), faded(c[3], k, [[0, 0.75], [0.3, 0.34], [0.65, 0.08], [1, 0]]))
  }
  g.fillStyle = grainOf(g)
  g.fillRect(0, 0, W, SKY_H)
  if (alt > -3 && (clearAir(kind) || kind === 'fog' || kind === 'dust')) sunDisc(g, p, kind, alt)
  return out
}

// The few bright stars that breathe.
export const paintTwinkle = () => {
  const out = canvas(W, 200)
  const g = out.getContext('2d')
  const r = random(4242)
  for (let i = 0; i < 26; i++) {
    const x = r(0, W)
    const y = Math.pow(r(0, 1), 1.4) * 185 + 4
    const a = r(0.5, 1)
    oval(g, x, y, 3.4, 3.4, [[0, [236, 241, 255], a], [0.3, [226, 234, 255], a * 0.7], [0.5, [220, 230, 255], a * 0.12], [1, [210, 224, 255], 0]])
  }
  return out
}

// The picture twice side by side, for a strip that slides one width and starts over.
const twice = (g, img) => {
  g.globalCompositeOperation = 'copy'
  g.drawImage(img, 0, 0)
  g.globalCompositeOperation = 'source-over'
  g.drawImage(img, STRIP_W, 0)
}
const fill = (g, color, w) => {
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = css(color)
  g.fillRect(0, 0, w, STRIP_H)
}

// One cloud shape, colored by the light of the minute: its body, its tops and its undersides.
export const paintClouds = (body, tops, unders, [shade, light, high, low, solid]) => {
  if (!body || !tops || !unders) return null
  const a = canvas(STRIP_W, STRIP_H).getContext('2d')
  const b = canvas(STRIP_W, STRIP_H).getContext('2d')
  const ink = (g, img, color) => {
    g.globalAlpha = 1
    g.globalCompositeOperation = 'copy'
    g.drawImage(img, 0, 0)
    fill(g, color, STRIP_W)
  }
  ink(a, body, shade)
  a.globalCompositeOperation = 'source-atop'
  ink(b, tops, light)
  a.globalAlpha = high
  a.drawImage(b.canvas, 0, 0)
  ink(b, unders, light)
  a.globalAlpha = low
  a.drawImage(b.canvas, 0, 0)
  const out = canvas(2 * STRIP_W, STRIP_H)
  const g = out.getContext('2d')
  g.globalAlpha = solid
  twice(g, a.canvas)
  return out
}

export const paintMist = (img, [color, a]) => {
  if (!img) return null
  const out = canvas(2 * STRIP_W, STRIP_H)
  const g = out.getContext('2d')
  g.globalAlpha = a
  twice(g, img)
  fill(g, color, 2 * STRIP_W)
  return out
}

// Light inside one part of the cloud, never a flash of the whole screen.
export const paintFlash = (img) => {
  if (!img) return null
  const out = canvas(500, STRIP_H)
  const g = out.getContext('2d')
  g.drawImage(img, 230, 0, 500, STRIP_H, 0, 0, 500, STRIP_H)
  fill(g, [217, 220, 255], 500)
  g.globalCompositeOperation = 'destination-in'
  oval(g, 250, 72, 250, 80, faded([0, 0, 0], 1, [[0, 1], [0.35, 0.62], [0.7, 0.16], [1, 0]]))
  return out
}

export const paintLand = (a, b, o) => {
  if (!a || !b) return null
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

// Evenly scattered spots on a w x h tile.
const spread = (n, r, w, h, each) => {
  let x = r(0, 1)
  let y = r(0, 1)
  for (let i = 0; i < n; i++) {
    x = (x + 0.7549) % 1
    y = (y + 0.5698) % 1
    each(((x + r(-0.05, 0.05) + 1) % 1) * w, ((y + r(-0.05, 0.05) + 1) % 1) * h)
  }
}
const streaks = (n, short, long, thin, thick, faint, bright) => (g, r, { period, slant }) => {
  g.lineCap = 'round'
  spread(n, r, W, period, (x, y) => {
    const len = r(short, long)
    const lean = (len * slant) / period
    const a = r(faint, bright)
    g.lineWidth = r(thin, thick)
    for (let row = 0; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const bx = x + col * W + row * slant
        const by = y + row * period
        if (bx < -80 || bx - lean > W + 80) continue
        const q = g.createLinearGradient(bx - lean, by - len, bx, by)
        q.addColorStop(0, 'rgba(214,228,244,0)')
        q.addColorStop(1, `rgba(222,233,246,${a})`)
        g.strokeStyle = q
        g.beginPath()
        g.moveTo(bx - lean, by - len)
        g.lineTo(bx, by)
        g.stroke()
      }
    }
  })
}
const flakes = (n, small, big, faint, bright) => (g, r, { period }) => {
  spread(n, r, W, period, (x, y) => {
    const size = r(small, big) * 1.5
    const a = r(faint, bright)
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const cx = x + col * W
        const cy = y + row * period
        if (cx < -size || cx > W + size || cy < -size || cy > period + size) continue
        oval(g, cx, cy, size, size, [[0, [250, 252, 255], a], [0.45, [247, 251, 255], a * 0.85], [1, [243, 248, 255], 0]])
      }
    }
  })
}

// Rain and snow in two depths. A picture repeats every `period` down and `slant` across, so it slides
// that far in `secs` and starts over. Snow also sways, `sway` px each way.
export const FALLS = {
  rainFar: { period: 112, slant: 16, secs: 0.24, sway: 0, seed: 8030, draw: streaks(120, 11, 22, 0.9, 1.4, 0.16, 0.36) },
  rainNear: { period: 196, slant: 28, secs: 0.24, sway: 0, seed: 9029, draw: streaks(45, 38, 76, 1.5, 2.2, 0.18, 0.42) },
  snowFar: { period: 140, slant: 0, secs: 5.6, sway: 14, swaySecs: 6.5, seed: 8030, draw: flakes(100, 1.1, 1.9, 0.5, 0.85) },
  snowNear: { period: 224, slant: 0, secs: 4.2, sway: 26, swaySecs: 4.6, seed: 9029, draw: flakes(35, 2.2, 4.4, 0.55, 0.95) },
}
// Half size, which the renderer stretches: a quarter of the memory. Rain leans with Amman's west wind,
// and west is on the right, so it's drawn mirrored.
export const paintFall = (name) => {
  const f = FALLS[name]
  const w = W + f.slant + 2 * f.sway
  const h = OPEN_H + f.period
  const tile = canvas(W / 2, f.period / 2)
  const t = tile.getContext('2d')
  t.scale(0.5, 0.5)
  f.draw(t, random(f.seed), f)
  const out = canvas(w / 2, h / 2)
  const g = out.getContext('2d')
  if (f.slant) {
    g.translate(w / 2, 0)
    g.scale(-1, 1)
  }
  for (let y = 0; y * f.period < h; y++) {
    for (let x = -1; x < 2; x++) g.drawImage(tile, (y * f.slant + x * W) / 2, (y * f.period) / 2)
  }
  return out
}
