import { theme } from '../theme.js'

export const LINE_Y = 560
export const DOCK_Y = 924
export const CARD_W = 324
export const CARD_H = 182
export const STEP = 352
export const SEEN = 5
// The renderer loads no picture under a view at alpha 0, so what loads ahead of being shown is drawn at this.
export const UNSEEN_ALPHA = 0.001
export const FADE = { alpha: { duration: 200, easing: 'ease' } }
export const RISE = { duration: 100, easing: 'cubic-bezier(.2,0,0,1)' }
export const SETTLE_MS = 150
export const COVER = { resizeMode: { type: 'cover', clipX: 0.5, clipY: 0.2 } }

export const groundColors = () => {
  const t = theme()
  return t.ground || { top: t.page, foot: t.page, dock: t.surface, tint: t.buttonActive, ink: t.onSurface, ink2: t.os(0.75), focus: t.focus, on: t.onButtonFocused, glow: t.accent, line: t.os(0.2) }
}
