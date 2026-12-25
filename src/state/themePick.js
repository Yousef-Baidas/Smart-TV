import { builtInFocusColor, isBuiltInThemeId } from '../theme/themeRegistry.js'
import { HORIZON } from '../theme/horizon.js'
import * as settings from './settings.js'

// A built-in pick writes both theme fields, so a 3.1 app reading either one draws it, and the theme's
// named focus color. A custom pick leaves visualTheme as the fallback and sets the focus color to follow
// the theme. Horizon is this device's alone, so picking it leaves the synced fields as they are.
export const themePatch = (id) => {
  if (id === HORIZON) return { look: HORIZON }
  if (isBuiltInThemeId(id)) return { look: 'theme', visualTheme: id, customThemeId: id, focusBorderColor: builtInFocusColor(id) }
  return { ...(settings.get('visualTheme') ? null : { visualTheme: 'moonfin' }), look: 'theme', customThemeId: id, focusBorderColor: '' }
}
