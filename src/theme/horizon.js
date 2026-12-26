import { parseThemeSpec } from './themeSpec.js'
import { GROUNDS } from '../ui/horizon/grounds.js'

export const HORIZON = 'horizon'

const full = (hex) => '#FF' + hex.slice(1)
const at = (hex, alpha) => '#' + alpha + hex.slice(1)

const specOf = (g) => ({
  schemaVersion: 2,
  id: HORIZON,
  displayName: 'Horizon',
  fontFamily: 'Jost',
  bodyFontFamily: 'Jost',
  colors: {
    background: full(g.top),
    onBackground: full(g.ink),
    surface: full(g.dock),
    onSurface: full(g.ink),
    surfaceVariant: full(g.tint),
    scrim: at(g.foot, 'CC'),
    accent: full(g.glow),
    accentSecondary: full(g.focus),
    onAccent: full(g.on),
    buttonNormal: full(g.dock),
    buttonFocused: full(g.focus),
    buttonDisabled: at(g.dock, '80'),
    buttonActive: full(g.tint),
    onButtonNormal: full(g.ink),
    onButtonFocused: full(g.on),
    onButtonDisabled: at(g.ink2, '99'),
    inputBackground: full(g.dock),
    inputFocused: full(g.tint),
    inputBorder: full(g.line),
    inputBorderFocused: full(g.focus),
    rangeTrack: full(g.line),
    rangeProgress: full(g.glow),
    rangeThumb: full(g.focus),
    seekbarBuffered: at(g.ink2, '66'),
    badgeBackground: full(g.tint),
    onBadge: full(g.ink),
    badgeUnplayed: full(g.tint),
    badgeWatched: full(g.tint),
    recordingActive: '#FFF44336',
    recordingScheduled: '#FFFF9800',
    card: full(g.dock),
  },
  borders: {
    cardBorder: { color: '#00000000', width: 1 },
    chipBorder: { color: '#00000000', width: 1 },
    focusBorder: { color: full(g.focus), width: 4 },
    cardRadius: 14,
    chipRadius: 14,
    chipBackground: full(g.dock),
    focusGlow: [],
  },
})

const specs = {}
export const horizonSpec = (key = 'night') => {
  const name = GROUNDS[key] ? key : 'night'
  return specs[name] || (specs[name] = { ...parseThemeSpec(specOf(GROUNDS[name])), ground: GROUNDS[name] })
}
