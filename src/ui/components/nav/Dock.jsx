import { Index, Show, createMemo, createSignal, onCleanup } from 'solid-js'
import { textWidth } from '../../text.js'
import { focusActivePage } from '../../../state/pages.js'
import { getStore } from '../../../state/store.js'
import { router } from '../../../app/router.js'
import { takeNavEntry } from '../../../app/focus.js'
import { audio } from '../../../state/audioPlayer.js'
import * as settings from '../../../state/settings.js'
import { isKidsMode } from '../../../utils/kidsMode.js'
import HzText from '../../horizon/HzText.jsx'
import { hz, DOCK_Y } from '../../horizon/look.js'
import { mx, onward, rtl } from '../../horizon/mirror.js'
import { dockAtFoot, setDockFocus } from '../../horizon/state.js'
import { word } from '../../horizon/words.js'
import { badgeText, libraryEntry, navEntries, navVisibility, openEntry } from './navEntries.js'
import { friendsTicker } from './navKit.js'
import { navBack } from './navBack.js'
import { dockEntries } from './dockEntries.js'

const W = 1800
const H = 96
const TOP_Y = 18
const COLS = 3
const CELL = 584
const ROW = 80

// Horizon's nav: one row of cells along the foot of the screen, or along its top on a page whose own
// content reaches the foot. More opens the rest over the page. `still` names the cell lit in the one
// Settings previews.
export default function Dock(props) {
  const store = getStore()
  const nav = { $store: store, $router: router }
  const friendsTick = friendsTicker()
  const [cur, setCur] = createSignal(0)
  const [focused, setFocused] = createSignal(false)
  const [picked, setPicked] = createSignal(-1)

  const dock = createMemo(() => {
    const vis = navVisibility(store, friendsTick())
    const libraries = isKidsMode(settings.all()) ? [] : vis.navLibraries.map(libraryEntry)
    return dockEntries(navEntries({ ...vis, showLibraries: false }, { nowPlaying: audio.active }), libraries, word)
  })
  const cells = () => dock().cells
  const more = () => dock().more
  const open = () => picked() >= 0
  const here = () => props.still ? cells().findIndex((e) => e.key === props.still) : cells().findIndex((e) => e.view && e.view === store.navSection)
  const cellW = () => (W - 16) / cells().length
  const rows = () => Math.ceil(more().length / COLS)
  const panelH = () => rows() * (ROW + 8) + 8
  const close = () => setPicked(-1)
  onCleanup(() => setDockFocus(false))

  const across = (d) => {
    if (open()) {
      const to = picked() + d
      if (to >= 0 && to < more().length && Math.floor(to / COLS) === Math.floor(picked() / COLS)) setPicked(to)
    } else setCur(Math.max(0, Math.min(cells().length - 1, cur() + d)))
    return true
  }
  // Down leaves the panel for the dock when the dock is under it, and Up does when it's over it.
  const along = (d) => {
    const away = dockAtFoot() ? -1 : 1
    if (!open()) {
      if (d === away) focusActivePage()
      return true
    }
    const to = picked() + d * COLS
    if (to >= 0 && to < more().length) setPicked(to)
    else if (d === away) setPicked(d < 0 ? picked() : more().length - 1)
    else close()
    return true
  }
  const enter = () => {
    const e = open() ? more()[picked()] : cells()[cur()]
    if (!e) return true
    if (e.key === 'more') setPicked(dockAtFoot() ? (rows() - 1) * COLS : 0)
    else {
      close()
      openEntry(nav, e)
    }
    return true
  }
  const landed = (has) => {
    setFocused(has)
    setDockFocus(has)
    if (!has) return close()
    const key = takeNavEntry()
    const cell = key ? cells().findIndex((e) => e.key === key) : here()
    const inMore = key ? more().findIndex((e) => e.key === key) : -1
    if (inMore >= 0) {
      setCur(cells().length - 1)
      setPicked(inMore)
    } else if (cell >= 0) setCur(cell)
  }
  return (
    <view
      ref={props.ref}
      x={60}
      y={props.still || dockAtFoot() ? DOCK_Y : TOP_Y}
      width={W}
      height={H}
      alpha={props.hidden ? 0 : 1}
      onFocusChanged={landed}
      {...onward(across)}
      onUp={() => along(-1)}
      onDown={() => along(1)}
      onEnter={enter}
      onBack={() => {
        if (open()) close()
        else navBack(nav)
        return true
      }}
    >
      <view width={W} height={H} borderRadius={24} color={hz().dock} />
      <Index each={cells()}>
        {(e, i) => {
          const on = () => focused() && !open() && cur() === i
          const ink = () => (on() ? hz().on : hz().ink)
          const x = () => (cellW() - 48 - textWidth(e().label, 28, 'medium')) / 2
          return (
            <view x={mx(8 + i * cellW(), cellW(), W)} y={8} width={cellW()} height={80}>
              <view width={cellW()} height={80} borderRadius={16} color={on() ? hz().focus : hz().tint} alpha={on() || here() === i || (open() && cur() === i) ? 1 : 0} />
              <view x={mx(x(), 34, cellW())} y={23} width={34} height={34} scaleX={rtl() && e().key === 'search' ? -1 : 1} src={e().icon} color={ink()} />
              <HzText x={x() + 48} y={23} room={cellW()} size={28} lh={34} text={e().label} color={ink()} />
            </view>
          )
        }}
      </Index>
      <Show when={open()}>
        <view y={dockAtFoot() ? -panelH() - 12 : H + 12} width={W} height={panelH()}>
          <view x={-3} y={-3} width={W + 6} height={panelH() + 6} borderRadius={27} color={hz().line} />
          <view width={W} height={panelH()} borderRadius={24} color={hz().dock} />
          <Index each={more()}>
            {(e, i) => {
              const on = () => picked() === i
              const ink = () => (on() ? hz().on : hz().ink)
              const label = () => (e().badge > 0 ? `${e().label} (${badgeText(e().badge)})` : e().label)
              return (
                <view x={mx(8 + (i % COLS) * (CELL + 16), CELL, W)} y={8 + Math.floor(i / COLS) * (ROW + 8)} width={CELL} height={ROW}>
                  <view width={CELL} height={ROW} borderRadius={16} color={hz().focus} alpha={on() ? 1 : 0} />
                  <view x={mx(24, 34, CELL)} y={23} width={34} height={34} src={e().icon} color={ink()} />
                  <HzText x={76} y={23} room={CELL} w={CELL - 100} size={28} lh={34} text={label()} color={ink()} />
                </view>
              )
            }}
          </Index>
        </view>
      </Show>
    </view>
  )
}
