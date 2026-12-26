import { Index, Show, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js'
import { ease } from '../fx.js'
import { hex } from '../color.js'
import { theme } from '../theme.js'
import { cardImage } from './cardImage.js'
import HzText from './HzText.jsx'
import { mx, rtl } from './mirror.js'
import { titleOf, watchedOf } from './facts.js'
import { CARD_H, CARD_W, COVER, RISE, STEP, hz } from './look.js'

const SEEN = 5
const SLOTS = 8
const LIFT = -6

// One row of wide cards, drawn by eight cards that take turns as the row slides. It has no focus of its
// own: the page moves `cur`, and `focused` says whether the ring shows. `items` null draws an empty row
// that is still loading.
export default function Shelf(props) {
  const [first, setFirst] = createSignal(0)
  const [from, setFrom] = createSignal(0)
  let ring
  let timer = null
  onCleanup(() => clearTimeout(timer))
  const count = () => (props.items ? props.items.length : SEEN + 1)
  // The cards on screen are filled at once, and the two beyond them once the slide has ended.
  const fill = (o) => {
    clearTimeout(timer)
    const start = Math.max(0, Math.min(o - 1, count() - SLOTS))
    if (o < from() || o + SEEN >= from() + SLOTS) return setFrom(start)
    timer = setTimeout(() => setFrom(start), 160)
  }
  let list = null
  createEffect(
    on([() => props.items, () => props.cur], ([items, cur]) => {
      const was = untrack(first)
      const o = Math.max(0, cur < was ? cur : cur > was + SEEN - 1 ? cur - SEEN + 1 : was)
      if (items !== list) setFrom(Math.max(0, Math.min(o - 1, count() - SLOTS)))
      else fill(o)
      list = items
      setFirst(o)
      if (ring) {
        ring.y = -9
        ease(ring, 'y', LIFT - 9, RISE)
      }
    }),
  )
  const kept = []
  const cells = createMemo(() => {
    const items = props.items
    const out = []
    for (let i = from(); i < from() + SLOTS; i++) {
      const slot = i % SLOTS
      const item = items ? items[i] || null : null
      const was = kept[slot]
      if (!was || was.i !== i || was.item !== item || was.there !== i < count()) kept[slot] = { i, item, there: i < count() }
      out[slot] = kept[slot]
    }
    return out
  })
  const at = (i) => (rtl() ? -i * STEP - CARD_W : i * STEP)
  return (
    <view x={rtl() ? 1860 + first() * STEP : 60 - first() * STEP} y={props.y} width={0} height={0} transition={{ x: RISE }}>
      <Index each={cells()}>
        {(c) => {
          const on = createMemo(() => props.focused && props.cur === c().i)
          const watched = () => watchedOf(c().item)
          return (
            <view x={at(c().i)} y={on() ? LIFT : 0} width={CARD_W} height={CARD_H} alpha={c().there ? 1 : 0} transition={{ y: RISE }}>
              <view width={CARD_W} height={CARD_H} borderRadius={14} color={hz().tint} />
              <view width={CARD_W} height={CARD_H} borderRadius={14} src={cardImage(c().item, props.captions !== false) || undefined} textureOptions={COVER} border={{ width: 1, color: hex(theme().isLight ? '#0000001a' : '#ffffff1a') }} alpha={c().item ? 1 : 0} />
              <Show when={watched() > 0}>
                <view y={CARD_H - 10} width={CARD_W} height={10} borderRadius={[0, 0, 10, 10]} color="#10161dff" />
                <view x={mx(0, CARD_W * watched(), CARD_W)} y={CARD_H - 10} width={CARD_W * watched()} height={10} borderRadius={rtl() ? [0, 0, 10, 0] : [0, 0, 0, 10]} color={hz().glow} />
              </Show>
              <Show when={props.captions !== false && c().item}>
                <HzText x={0} y={CARD_H + 16} room={CARD_W} w={CARD_W} size={26} lh={34} text={titleOf(c().item)} color={on() ? hz().ink : hz().ink2} />
              </Show>
            </view>
          )
        }}
      </Index>
      <view
        ref={ring}
        x={at(props.cur) - 9}
        y={LIFT - 9}
        width={CARD_W + 18}
        height={CARD_H + 18}
        borderRadius={23}
        color="#00000000"
        border={{ width: 5, color: hex(hz().focus) }}
        alpha={props.focused && count() > 0 ? 1 : 0}
      />
    </view>
  )
}
