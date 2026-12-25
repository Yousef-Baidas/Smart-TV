import { currentLocale } from '../../services/i18n.js'
import { isHorizon } from '../theme.js'

// Horizon mirrors for a language read from the right. Positions are given as the distance from the edge
// reading starts at, inside a box [room] wide.
export const rtl = () => /^(ar|fa|ur)\b/i.test(currentLocale())
export const mx = (x, w = 0, room = 1920) => (rtl() ? room - x - w : x)
// A gradient's two colors along reading order.
export const along = (from, to) => (rtl() ? { colorLeft: to, colorRight: from } : { colorLeft: from, colorRight: to })
// The arrow that goes on in reading order.
export const onward = (fn) => (rtl() ? { onLeft: () => fn(1), onRight: () => fn(-1) } : { onLeft: () => fn(-1), onRight: () => fn(1) })

const TURNED = /^\/(library|genres?|favorites|search|settings)(\/|$)/
export const turnPage = (path) => (n) => {
  n.lng.mirror = isHorizon() && rtl() && TURNED.test(path)
}
export const neverTurned = (n) => {
  n.lng.mirror = false
}
export const turnedArrow = () => (isHorizon() && rtl() ? Math.PI : 0)
