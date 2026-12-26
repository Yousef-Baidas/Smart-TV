import { Index, createEffect, createMemo, createSignal, on, untrack } from 'solid-js'
import * as settings from '../../state/settings.js'
import { clampText } from '../components/details/measure.js'
import { backdropFor } from '../components/home/rowStack.js'
import { sunTimes } from '../sky/index.jsx'
import { textWidth } from '../text.js'
import Chip from './Chip.jsx'
import HzText from './HzText.jsx'
import { along, mx, rtl } from './mirror.js'
import { factsOf, titleOf } from './facts.js'
import { minute, wallTime } from './clock.js'
import { phaseOf } from './grounds.js'
import { LINE_Y } from './look.js'

const ART = { resizeMode: { type: 'cover', clipX: 0.5, clipY: 0.25 } }
const FADE = { alpha: { duration: 200, easing: 'ease' } }
const ART_W = 1400
const TEXT_W = 820
const ABOUT_Y = LINE_Y - 36 - 111
const TITLE_LINES = 4
// The still sky behind a title is dark at every hour, a little greener by day. The scene stands in for a
// title without a picture.
const DAY = { sky: '#10211f', ink: '#f6f8f7', ink2: '#bccac7', scene: 'images/scene_dawn.webp' }
const NIGHT = { sky: '#0d1620', ink: '#f6f0ef', ink2: '#bcc3cd', scene: 'images/scene_night.webp' }

// The sky above a title: its picture on the far side, fading into still sky under its name, facts and
// a few lines about it. `next` is a title whose picture loads ahead.
export default function FilmSky(props) {
  // Two pictures. The upper one fades in over the lower and out to show it again, so there is no gap.
  // A title known from the start has its picture up at once, so a page opened from Home keeps Home's sky.
  const c = createMemo(() => (/^(dawn|day)$/.test(phaseOf(minute(), sunTimes())) ? DAY : NIGHT))
  const wanted = createMemo(() => backdropFor(props.item) || (props.item && settings.all().showHomeBackdrop !== false ? c().scene : ''))
  const [low, setLow] = createSignal(untrack(wanted))
  const [high, setHigh] = createSignal('')
  const [up, setUp] = createSignal(false)
  const [shown, setShown] = createSignal(true)
  const none = () => !untrack(low) && !untrack(high)
  const drawn = (src, upper) => {
    if (src !== wanted()) return
    setUp(upper)
    setShown(true)
  }
  createEffect(
    on(wanted, (src) => {
      if (!src) return none() || setShown(false)
      if (none()) return setLow(src)
      if (untrack(low) === src) return drawn(src, false)
      if (untrack(high) === src) return drawn(src, true)
      if (untrack(up)) setLow(src)
      else setHigh(src)
    }),
  )
  const factsSize = () => (rtl() ? 26 : 28)
  const factsY = () => ABOUT_Y - 12 - factsSize() * 1.35
  const spacing = () => (rtl() ? 0 : -0.02 * 76)
  const title = createMemo(() => {
    const lh = 76 * (rtl() ? 1.12 : 1.02)
    const lines = clampText(titleOf(props.item), 76, 'medium', TEXT_W, TITLE_LINES, spacing()).split('\n')
    return lines.map((said, i) => ({ said, lh, y: factsY() - 20 - (lines.length - i) * lh }))
  })
  const facts = createMemo(() => {
    let x = 60
    return factsOf(props.item, wallTime()).map((said) => {
      const out = { said, x }
      x += textWidth(said, factsSize(), 'medium') + 32
      return out
    })
  })
  return (
    <view width={1920} height={LINE_Y} alpha={props.visible ? 1 : 0} transition={FADE}>
      <view width={1920} height={LINE_Y} color={c().sky} />
      <view alpha={shown() ? 1 : 0.001} transition={FADE}>
        <view x={mx(1920 - ART_W, ART_W)} width={ART_W} height={LINE_Y} src={low() || undefined} textureOptions={ART} alpha={low() ? 1 : 0} onEvent={{ loaded: () => drawn(low(), false) }} />
        <view x={mx(1920 - ART_W, ART_W)} width={ART_W} height={LINE_Y} src={high() || undefined} textureOptions={ART} alpha={!high() ? 0 : up() ? 1 : 0.001} transition={FADE} onEvent={{ loaded: () => drawn(high(), true) }} />
        <view x={mx(1920 - ART_W, 380)} width={380} height={LINE_Y} color={c().sky} />
        <view x={mx(900, 190)} width={190} height={LINE_Y} {...along(c().sky + 'ff', c().sky + '99')} />
        <view x={mx(1090, 250)} width={250} height={LINE_Y} {...along(c().sky + '99', c().sky + '00')} />
      </view>
      <Index each={title()}>{(line) => <HzText x={60} y={line().y} size={76} lh={line().lh} spacing={spacing()} text={line().said} color={c().ink} />}</Index>
      <Index each={facts()}>{(f) => <HzText x={f().x} y={factsY()} size={factsSize()} lh={factsSize() * 1.35} text={f().said} color={c().ink} />}</Index>
      <HzText x={60} y={ABOUT_Y} w={TEXT_W} lines={3} size={26} lh={37} weight="regular" text={(props.item && props.item.Overview) || ''} color={c().ink2} />
      <Chip />
      <view width={1} height={1} alpha={0.001} src={backdropFor(props.next) || undefined} />
    </view>
  )
}
