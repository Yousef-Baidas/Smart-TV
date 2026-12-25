import { Index, createEffect, createMemo, createSignal, on, untrack } from 'solid-js'
import { backdropFor } from '../components/home/rowStack.js'
import { textWidth } from '../text.js'
import Chip from './Chip.jsx'
import HzText from './HzText.jsx'
import { along, mx, rtl } from './mirror.js'
import { factsOf, titleOf } from './facts.js'
import { wallTime } from './clock.js'
import { LINE_Y, film, linesOf } from './look.js'

const ART = { resizeMode: { type: 'cover', clipX: 0.5, clipY: 0.25 } }
const FADE = { alpha: { duration: 200, easing: 'ease' } }
const ART_W = 1400
const TEXT_W = 820
const FOOT = LINE_Y - 36

// The sky above a title: its picture on the far side, fading into still sky under its name, facts and
// a few lines about it. `next` is a title whose picture loads ahead.
export default function FilmSky(props) {
  // Two pictures. The upper one fades in over the lower and out to show it again, so there is no gap.
  // A title known from the start has its picture up at once, so a page opened from Home keeps Home's sky.
  const wanted = createMemo(() => backdropFor(props.item))
  const [low, setLow] = createSignal(untrack(wanted))
  const [high, setHigh] = createSignal('')
  const [up, setUp] = createSignal(false)
  const [shown, setShown] = createSignal(!!untrack(wanted))
  const drawn = (src, upper) => {
    if (src !== wanted()) return
    setUp(upper)
    setShown(true)
  }
  createEffect(
    on(wanted, (src) => {
      if (!src) return setShown(false)
      if (untrack(low) === src) return drawn(src, false)
      if (untrack(high) === src) return drawn(src, true)
      if (untrack(up)) setLow(src)
      else setHigh(src)
    }),
  )
  const text = createMemo(() => {
    const it = props.item
    const title = titleOf(it)
    const about = (it && it.Overview) || ''
    const titleLines = linesOf(title, 76, 'medium', TEXT_W, 2)
    const aboutLines = linesOf(about, 26, 'regular', TEXT_W, 3)
    const aboutY = FOOT - aboutLines * 37
    const factsY = aboutY - (aboutLines ? 12 : 0) - 34
    return { title, about, aboutY, factsY, titleY: factsY - 20 - titleLines * 78 }
  })
  const facts = createMemo(() => {
    let x = 60
    return factsOf(props.item, wallTime()).map((said) => {
      const out = { said, x }
      x += textWidth(said, 28, 'medium') + 32
      return out
    })
  })
  const c = () => film()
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
      <HzText x={60} y={text().titleY} w={TEXT_W} lines={2} size={76} lh={78} spacing={rtl() ? 0 : -1.5} text={text().title} color={c().ink} />
      <Index each={facts()}>{(f) => <HzText x={f().x} y={text().factsY} size={28} lh={34} text={f().said} color={c().ink2} />}</Index>
      <HzText x={60} y={text().aboutY} w={TEXT_W} lines={3} size={26} lh={37} weight="regular" text={text().about} color={c().ink2} />
      <Chip />
      <view width={1} height={1} alpha={0.001} src={backdropFor(props.next) || undefined} />
    </view>
  )
}
