import { fontFor, sdfSafe, textWidth, uiFont, uiUsesSdf } from '../../text.js'
import { isHorizon } from '../../theme.js'
import { spacedLength } from '../../letterSpacing.js'
import { measure } from '../party/measure.js'
import { measureRowsWith } from './look.js'

// Settings rows stay in Roboto under a theme with a face of its own, so the list, its blocks and
// its dialogs pick their faces here rather than with fontFor. Horizon sets them in its own face.
const ROBOTO = { regular: ['roboto', 'roboto-web'], medium: ['roboto-medium', 'roboto-medium-web'], bold: ['roboto-bold', 'roboto-bold-web'] }
measureRowsWith((text, size, weight, spacing) => (isHorizon() ? textWidth(text, size, weight) + spacing * spacedLength(text) : measure(text, size, weight, spacing)))
export const rowFont = (str, weight = 'regular') => (isHorizon() ? fontFor(str, weight) : ROBOTO[weight][sdfSafe(str) ? 0 : 1])
export const rowUiFont = (weight = 'regular') => (isHorizon() ? uiFont(weight) : ROBOTO[weight][uiUsesSdf() ? 0 : 1])
