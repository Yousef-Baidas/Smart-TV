// The sky by hand, on the dev server only: /src/ui/sky/lab.html. No build reaches this page, since they
// all start from the root index.html.
//   ?kind=rain          that weather, or leave it out for Amman's real one
//   &at=2026-12-25T21:00Z   the sun and moon of that moment
//   &w=1920&h=1080      the size, &lang=ar for the pictures shaded for right-to-left text
//   &bare=1             without the line of text
// Left and right step through the weathers, up and down through the hours, Enter stops and starts it.
import '../../polyfills.js'
import { createSignal } from 'solid-js'
import { Config, createRenderer, registerDefaultShaders } from '@solidtv/solid'
import { WebGlRenderer } from '@solidtv/renderer/webgl'
import { CanvasTextRenderer } from '@solidtv/renderer/canvas'
import { loadStrings } from '../../services/i18n.js'
import { KINDS } from './reading.js'
import { pinSky, sky } from './weather.js'
import { ValleySky, skyTone, sunTimes, weather } from './index.jsx'

const HOUR = 3600000
const q = {}
location.search.replace(/[?&]([^=&]+)=([^&]*)/g, (_, k, v) => (q[k] = decodeURIComponent(v)))

const [pin, setPin] = createSignal({ kind: q.kind || null, at: Date.parse(q.at) || 0 })
const [active, setActive] = createSignal(true)
const [size, setSize] = createSignal({ w: Number(q.w) || 1920, h: Number(q.h) || 1080 })
const [there, setThere] = createSignal(true)
const go = (p) => {
  setPin(p)
  pinSky(p.kind || p.at ? p : null)
}

window.addEventListener('keydown', (e) => {
  const p = pin()
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? KINDS.length - 1 : 0
  const hours = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
  if (step) go({ ...p, kind: KINDS[(Math.max(0, KINDS.indexOf(p.kind)) + step) % KINDS.length] })
  if (hours) go({ ...p, at: (p.at || Date.now()) + hours * HOUR })
  if (e.key === 'Enter') setActive(!active())
})

const amman = (ms) => new Date(ms + 3 * HOUR).toISOString().slice(11, 16)
const line = () => {
  const w = weather()
  const t = sunTimes()
  return `${amman(sky().at)}  ${w ? `${w.place} ${w.tempC}° ${w.kind}` : 'no reading'}  sun ${amman(t.rise)} to ${amman(t.set)}  ${skyTone()} text`
}

const boot = async () => {
  if (q.lang) await loadStrings(q.lang)
  go(pin())
  Config.animationsEnabled = true
  Config.fontSettings = { fontFamily: 'sans-serif', fontSize: 32, color: 0xffffffff }
  Config.rendererOptions = {
    appWidth: 1920,
    appHeight: 1080,
    clearColor: 0x00000000,
    renderEngine: WebGlRenderer,
    fontEngines: [CanvasTextRenderer],
    boundsMargin: 300,
    numImageWorkers: 0,
    textureMemory: { criticalThreshold: 150e6, targetThresholdLevel: 0.667, cleanupInterval: 5000, baselineMemoryAllocation: 25e6 },
  }
  const { renderer, render } = createRenderer(undefined, 'app')
  registerDefaultShaders(renderer.stage.shManager)
  window.__sky = { renderer, go, setActive, setSize, setThere, weather, skyTone, sunTimes, sky }
  render(() => (
    <view width={1920} height={1080}>
      {there() ? <ValleySky width={size().w} height={size().h} active={active()} /> : null}
      <text x={96} y={64} alpha={q.bare ? 0 : 1} color={skyTone() === 'light' ? 0xfbfaf6ff : 0x0b151cff}>
        {line()}
      </text>
    </view>
  ))
}

boot()
