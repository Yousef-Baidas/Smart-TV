import { assetUrl } from '../utils/assetUrl.js'
import { currentLocale } from '../services/i18n.js'

// Jost has no Arabic, so Noto Kufi Arabic joins each of its canvas families for those letters alone. The
// renderer names the families it draws in, and ui/text.js the ones it measures with.
const FAMILIES = {
  Regular: ['jost-web', 'jost-light-web', 'measure-jost'],
  Medium: ['jost-medium-web', 'jost-bold-web', 'jost-medium-clock-web', 'measure-jost-medium', 'measure-jost-bold'],
}
const RANGE = 'U+0600-06FF, U+0750-077F, U+200C-200F, U+FB50-FDFF, U+FE70-FEFC'

export const isArabic = () => /^ar\b/i.test(currentLocale())

export const loadArabicFace = () => {
  if (typeof FontFace !== 'function') return Promise.resolve()
  return Promise.all(
    Object.keys(FAMILIES).flatMap((weight) =>
      FAMILIES[weight].map((family) => {
        const face = new FontFace(family, `url(${assetUrl(`fonts/NotoKufiArabic-${weight}.woff2`)})`, { unicodeRange: RANGE })
        document.fonts.add(face)
        return face.load()
      }),
    ),
  ).catch((e) => console.warn('[boot] Arabic face', e))
}
