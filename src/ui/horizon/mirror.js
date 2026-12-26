import { currentLocale } from '../../services/i18n.js'
import { isHorizon } from '../theme.js'

export const rtl = () => /^(ar|fa|ur)\b/i.test(currentLocale())
export const mirrorX = (x, w = 0, within = 1920) => (rtl() ? within - x - w : x)
export const along = (from, to) => (rtl() ? { colorLeft: to, colorRight: from } : { colorLeft: from, colorRight: to })
export const onward = (fn) => (rtl() ? { onLeft: () => fn(1), onRight: () => fn(-1) } : { onLeft: () => fn(-1), onRight: () => fn(1) })

const TURNED = /^\/(library|genres?|favorites|search|settings)(\/|$)/
export const turnPage = (path) => (n) => {
  n.lng.mirror = isHorizon() && rtl() && TURNED.test(path)
}
export const neverTurned = (n) => {
  n.lng.mirror = false
}
export const turnedArrow = () => (isHorizon() && rtl() ? Math.PI : 0)
