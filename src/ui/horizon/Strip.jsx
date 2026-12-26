import { Index, Show, createMemo } from 'solid-js'
import { textWidth } from '../text.js'
import HzText from './HzText.jsx'
import { mirrorX, rtl } from './mirror.js'
import { RISE, groundColors } from './look.js'

const H = 56
const PAD = 22
const GAP = 12
const HEADINGS_W = 1160

export default function Strip(props) {
  const headings = () => props.kind === 'headings'
  const actions = () => props.kind === 'actions'
  const room = () => (headings() ? HEADINGS_W : 1800)
  const edge = () => (headings() ? 60 - PAD : 60)
  const pills = createMemo(() => {
    let x = 0
    return props.items.map((it) => {
      const lead = it.icon ? 40 : 0
      const w = Math.round(textWidth(it.label, 28, 'medium')) + PAD * 2 + lead
      const out = { ...it, x, w, lead }
      x += w + GAP
      return out
    })
  })
  const slide = createMemo(() => {
    const p = pills()[props.cur]
    const last = pills()[pills().length - 1]
    if (!p || last.x + last.w <= room()) return 0
    return Math.max(0, Math.min(last.x + last.w - room(), p.x + p.w / 2 - room() / 2))
  })
  const inside = (p) => !headings() || (p.x >= slide() - 1 && p.x + p.w <= slide() + room() + 1)
  return (
    <view x={rtl() ? slide() : -slide()} y={props.y} width={1920} height={H} transition={{ x: RISE }}>
      <Index each={pills()}>
        {(p, i) => {
          const cur = () => props.cur === i
          const on = () => cur() && props.focused
          const ink = () => (on() ? groundColors().on : cur() || actions() ? groundColors().ink : groundColors().ink2)
          return (
            <view x={mirrorX(edge() + p().x, p().w)} width={p().w} height={H} alpha={inside(p()) ? 1 : 0}>
              <view width={p().w} height={H} borderRadius={14} color={on() ? groundColors().focus : actions() ? groundColors().dock : groundColors().tint} alpha={actions() || on() || (cur() && !headings()) ? 1 : 0} />
              <Show when={p().icon}>
                <view x={mirrorX(PAD, 28, p().w)} y={14} width={28} height={28} src={p().icon} color={ink()} />
              </Show>
              <HzText start={PAD + p().lead} y={11} within={p().w} size={28} lh={34} text={p().label} color={ink()} />
            </view>
          )
        }}
      </Index>
    </view>
  )
}
