// Makes the Valley sky's pictures that are the same in every light, into public/sky: rain and snow, the
// stars, the lightning's glow, the moon's face, the grain and white mist. Needs Chrome and ImageMagick.
// The pictures are checked in, so a build doesn't need it.
//   node scripts/skyPictures.mjs [chrome]
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FALLS, OPEN_H, STRIP_H, W } from '../src/ui/sky/motion.js'

const out = fileURLToPath(new URL('../public/sky/', import.meta.url))

// Runs in the page. Returns each picture as a PNG data URL.
const draw = async (FALLS, W, OPEN_H, STRIP_H, stormTops, mistShape) => {
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${+a.toFixed(4)})`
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
  const canvas = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }
  // The same numbers every time, so a new run makes the same pictures.
  const random = (seed) => (a, b) => {
    seed = (seed * 16807) % 2147483647
    return a + (seed / 2147483647) * (b - a)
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

  const FALL_LOOKS = {
    'rain-far': [8030, streaks(120, 11, 22, 0.9, 1.4, 0.16, 0.36)],
    'rain-near': [9029, streaks(45, 38, 76, 1.5, 2.2, 0.18, 0.42)],
    'snow-far': [8030, flakes(100, 1.1, 1.9, 0.5, 0.85)],
    'snow-near': [9029, flakes(35, 2.2, 4.4, 0.55, 0.95)],
  }
  // Half size, which the renderer stretches: a quarter of the memory. Rain leans with Amman's west
  // wind, and west is on the right, so it's drawn mirrored.
  const falling = (name) => {
    const f = FALLS[name]
    const [seed, look] = FALL_LOOKS[name]
    const w = W + f.slant + 2 * f.sway
    const h = OPEN_H + f.period
    const tile = canvas(W / 2, f.period / 2)
    const t = tile.getContext('2d')
    t.scale(0.5, 0.5)
    look(t, random(seed), f)
    const c = canvas(w / 2, h / 2)
    const g = c.getContext('2d')
    if (f.slant) {
      g.translate(w / 2, 0)
      g.scale(-1, 1)
    }
    for (let y = 0; y * f.period < h; y++) {
      for (let x = -1; x < 2; x++) g.drawImage(tile, (y * f.slant + x * W) / 2, (y * f.period) / 2)
    }
    return c
  }

  // The few bright stars that breathe.
  const twinkle = () => {
    const c = canvas(W, 200)
    const g = c.getContext('2d')
    const r = random(4242)
    for (let i = 0; i < 26; i++) {
      const x = r(0, W)
      const y = Math.pow(r(0, 1), 1.4) * 185 + 4
      const a = r(0.5, 1)
      oval(g, x, y, 3.4, 3.4, [[0, [236, 241, 255], a], [0.3, [226, 234, 255], a * 0.7], [0.5, [220, 230, 255], a * 0.12], [1, [210, 224, 255], 0]])
    }
    return c
  }

  const stars = () => {
    const c = canvas(W, 280)
    const g = c.getContext('2d')
    const r = random(1009)
    for (let i = 0; i < 420; i++) {
      const m = Math.pow(r(0, 1), 5)
      const y = Math.pow(r(0, 1), 1.15) * 275
      const x = r(0, W)
      const size = 1 + m * 1.3
      const bright = (0.32 + 0.75 * m) * (1 - (0.75 * y) / 275)
      const color = r(0, 1) < 0.25 ? [255, 226, 200] : [214, 226, 255]
      g.fillStyle = css(color, bright)
      g.fillRect(x, y, size, size)
      if (size <= 1.6) continue
      g.fillStyle = css(color, bright * 0.22)
      g.fillRect(x - 1, y, size + 2, size)
      g.fillRect(x, y - 1, size, size + 2)
    }
    return c
  }

  // Grain, so a dark gradient doesn't step.
  const grain = () => {
    const c = canvas(256, 256)
    const g = c.getContext('2d')
    const d = g.createImageData(256, 256)
    const r = random(31)
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = r(0, 1) < 0.5 ? 0 : 255
      d.data[i + 3] = r(0, 4.5)
    }
    g.putImageData(d, 0, 0)
    return c
  }

  const moon = () => {
    const SEAS = [[31, 22, 15], [51, 25, 9], [58, 36, 10], [69, 30, 5], [67, 46, 7], [59, 53, 5], [17, 36, 17], [20, 58, 6], [32, 56, 10], [40, 40, 9]]
    const c = canvas(84, 84)
    const g = c.getContext('2d')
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
    return c
  }

  const image = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  const inOneColor = (c, color) => {
    const g = c.getContext('2d')
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = color
    g.fillRect(0, 0, c.width, c.height)
    return g
  }

  // Light inside one part of the cloud, never a flash of the whole screen.
  const flash = (tops) => {
    const c = canvas(500, STRIP_H)
    c.getContext('2d').drawImage(tops, 230, 0, 500, STRIP_H, 0, 0, 500, STRIP_H)
    const g = inOneColor(c, 'rgb(217,220,255)')
    g.globalCompositeOperation = 'destination-in'
    oval(g, 250, 72, 250, 80, [[0, [0, 0, 0], 1], [0.35, [0, 0, 0], 0.62], [0.7, [0, 0, 0], 0.16], [1, [0, 0, 0], 0]])
    return c
  }
  const mist = (shape) => {
    const c = canvas(shape.width, STRIP_H)
    c.getContext('2d').drawImage(shape, 0, 0)
    inOneColor(c, '#fff')
    return c
  }

  const made = { twinkle: twinkle(), stars: stars(), grain: grain(), moon: moon(), flash: flash(await image(stormTops)), 'mist-a': mist(await image(mistShape)) }
  Object.keys(FALLS).forEach((name) => (made[name] = falling(name)))
  Object.keys(made).forEach((name) => (made[name] = made[name].toDataURL()))
  return made
}

const tmp = mkdtempSync(join(tmpdir(), 'sky-'))
const page = join(tmp, 'page.html')
const args = [FALLS, W, OPEN_H, STRIP_H].map((v) => JSON.stringify(v)).concat(['storm-h', 'mist-a'].map((name) => `'data:image/webp;base64,${readFileSync(join(out, name + '.webp'), 'base64')}'`))
writeFileSync(page, `<body><script>(${draw})(${args}).then((made) => (document.body.textContent = JSON.stringify(made)))</script>`)
const html = execFileSync(process.argv[2] || 'google-chrome-stable', ['--headless', '--disable-gpu', '--virtual-time-budget=20000', '--dump-dom', `file://${page}`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString()
const made = JSON.parse(html.slice(html.indexOf('{"'), html.lastIndexOf('"}') + 2))
for (const [name, url] of Object.entries(made)) {
  const png = join(tmp, name + '.png')
  writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'))
  execFileSync('magick', [png, '-define', 'webp:lossless=true', '-define', 'webp:exact=true', join(out, `${name}.webp`)])
}
rmSync(tmp, { recursive: true, force: true })
