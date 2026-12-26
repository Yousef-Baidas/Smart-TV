// Writes public/fonts/Jost-Light-Clock.otf for Horizon's big clock and Jost-Medium-Clock.otf for its corner
// chip, cut from Jost (OFL, Jost-OFL.txt) with its even-width digits, since canvas text can't ask a font for them.
//   node scripts/clockFont.mjs
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ot = createRequire(import.meta.url)('opentype.js')
const at = (name) => fileURLToPath(new URL(`../public/fonts/${name}`, import.meta.url))
for (const [styleName, chars] of [['Light', '0123456789:'], ['Medium', '0123456789: °-AMP']]) {
  const file = readFileSync(at(`Jost-${styleName}.ttf`))
  const font = ot.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  const even = new Map(font.substitution.getSingle('tnum').map(({ sub, by }) => [sub, by]))
  const glyphs = [new ot.Glyph({ name: '.notdef', unicode: 0, advanceWidth: font.unitsPerEm / 2, path: new ot.Path() })]
  for (const c of chars) {
    const i = font.charToGlyphIndex(c)
    const g = font.glyphs.get(even.has(i) ? even.get(i) : i)
    const path = g.getPath(0, 0, font.unitsPerEm)
    for (const cmd of path.commands) for (const k of ['y', 'y1', 'y2']) if (k in cmd) cmd[k] = -cmd[k]
    glyphs.push(new ot.Glyph({ name: `clock${c.charCodeAt(0)}`, unicode: c.charCodeAt(0), advanceWidth: g.advanceWidth, path }))
  }
  const { unitsPerEm, ascender, descender } = font
  writeFileSync(at(`Jost-${styleName}-Clock.otf`), Buffer.from(new ot.Font({ familyName: 'Moonfin Clock', styleName, unitsPerEm, ascender, descender, glyphs }).toArrayBuffer()))
  console.log(`[clockFont] ${styleName} ${glyphs.slice(1).map((g) => g.advanceWidth).join(' ')}`)
}
