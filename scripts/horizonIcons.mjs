// Renders Horizon's line icons to 68px white WebP in public/icons, for the renderer to tint, and the
// weather's again in the 64px thinner cut that stands by the big temperature. Needs
// rsvg-convert and ImageMagick. The icons are checked in, so a build doesn't need it.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ICONS = {
  home: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  film: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M16 5v14M3.5 12h17"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8.5 20.5h7"/>',
  gate: '<path d="M3 5.5c6 1.6 12 1.6 18 0M5 11h14M7.5 6.8V20M16.5 6.8V20"/>',
  ask: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  set: '<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.8"/><circle cx="9" cy="16" r="2.8"/>',
  more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  moon: '<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z"/>',
  cloud: '<path d="M7 18.5a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9.5a4.5 4.5 0 0 1 .5 9z"/>',
  rain: '<path d="M7 14.5a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 5.5a4.5 4.5 0 0 1 .5 9zM8 18l-1 3M12.5 18l-1 3M17 18l-1 3"/>',
  storm: '<path d="M7 14.5a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 5.5a4.5 4.5 0 0 1 .5 9M12.5 12l-2.5 4.5h4L11.5 21"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>',
  fog: '<path d="M4 8h12M7 12h13M4 16h11M18 16h2"/>',
  dust: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="#fff"/>',
  again: '<path d="M5 12a7 7 0 1 0 2.3-5.2M7.5 3v4h4"/>',
  star: '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  text: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M7 14.5h5M15 14.5h2"/>',
}

const out = fileURLToPath(new URL('../public/icons/', import.meta.url))
const tmp = mkdtempSync(join(tmpdir(), 'hz-icons-'))
const render = (name, file, size, stroke) => {
  const svg = join(tmp, file + '.svg')
  const png = join(tmp, file + '.png')
  writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`)
  execFileSync('rsvg-convert', ['-w', size, '-h', size, svg, '-o', png])
  execFileSync('magick', [png, '-define', 'webp:lossless=true', '-define', 'webp:exact=true', join(out, `${file}.webp`)])
}
for (const name of Object.keys(ICONS)) render(name, `hz_${name}`, 68, 2)
for (const name of ['sun', 'moon', 'cloud', 'rain', 'storm', 'snow', 'fog', 'dust']) render(name, `hzsky_${name}`, 64, 1.5)
rmSync(tmp, { recursive: true, force: true })
