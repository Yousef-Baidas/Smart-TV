import { Show, batch, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js'
import { menuHold } from '../components/modals/menuHold.js'
import { focusNav } from '../../app/focus.js'
import { isTizen } from '../../platform.js'
import { whenHomeShown } from '../../utils/homeReady.js'
import FilmSky from './FilmSky.jsx'
import Ground from './Ground.jsx'
import HzText from './HzText.jsx'
import Shelf from './Shelf.jsx'
import Strip from './Strip.jsx'
import WorldSky from './WorldSky.jsx'
import { dockFocus, keepDockAtFoot, setRestingOn } from './state.js'
import { watchedOf } from './facts.js'
import { onward } from './mirror.js'
import { rowName, word } from './words.js'
import { SETTLE_MS, hz } from './look.js'
import { ground } from './ground.js'
import { keepStill } from './launchStill.js'

const NEAR_END = 6
const WARM_AFTER_MS = 2500
const WARM_FOR_MS = 1500
const WEATHER_MS = 30 * 60000
const STILL_AFTER_MS = 5000
// Home's rows as Horizon draws them: one row at a time under the names of them all, with the title in
// focus in the sky. Home.jsx loads the rows and hears what's picked.
export default function HorizonHome(props) {
  const rows = createMemo(() => props.rows.filter(rowName))
  const [key, setKey] = createSignal('')
  const [zone, setZone] = createSignal('cards')
  const [focused, setFocused] = createSignal(false)
  const [places, setPlaces] = createSignal({})
  const [shown, setShown] = createSignal(null)
  const [next, setNext] = createSignal(null)
  const [warm, setWarm] = createSignal(false)
  const [posed, setPosed] = createSignal(null)
  let root

  const at = createMemo(() => Math.max(0, rows().findIndex((r) => r.key === key())))
  const row = () => rows()[at()]
  const items = createMemo(() => {
    const r = row()
    if (!r) return props.empty ? [] : null
    return r.isPlaceholder ? null : r.items || []
  })
  const cur = createMemo(() => {
    const r = row()
    return r && items() ? Math.max(0, Math.min(items().length - 1, places()[r.key] || 0)) : 0
  })
  const item = createMemo(() => (items() && items()[cur()]) || null)
  createEffect(() => setRestingOn(props.active ? shown() : null))
  const world = () => props.active && dockFocus()
  keepDockAtFoot(() => props.active)

  // The picture and the words wait until the presses stop, and the title after it loads ahead then.
  let timer = null
  let ahead = 1
  createEffect(
    on(item, (it) => {
      clearTimeout(timer)
      if (!untrack(shown)) return setShown(it)
      timer = setTimeout(() => {
        setShown(it)
        timer = setTimeout(() => setNext((untrack(items) || [])[untrack(cur) + ahead] || null), 400)
      }, SETTLE_MS)
    }),
  )

  // The valley is built unseen once Home has drawn, and again now and then for its weather.
  let warmTimer = null
  const warmUp = (wait) => {
    warmTimer = setTimeout(() => {
      setWarm(true)
      warmTimer = setTimeout(() => {
        setWarm(false)
        warmUp(WEATHER_MS)
      }, WARM_FOR_MS)
    }, wait)
  }
  whenHomeShown().then(() => root && warmUp(WARM_AFTER_MS))
  onCleanup(() => {
    root = null
    clearTimeout(timer)
    clearTimeout(warmTimer)
  })

  const opening = createMemo(() =>
    isTizen() && props.active && focused() && zone() === 'cards' && at() === 0 && cur() === 0 && item() ? ground() + items().slice(0, 6).map((it) => it.Id) : '',
  )
  createEffect(() => {
    const of = opening()
    if (!of) return
    const rest = setTimeout(() => keepStill(of, items().length, setPosed, () => opening() === of), STILL_AFTER_MS)
    onCleanup(() => clearTimeout(rest))
  })

  const tell = () => {
    const r = row()
    if (!r || !item()) return
    props.onRowFocus({ raw: item() }, r.key, cur(), props.rows.indexOf(r))
    if (r.hasMore && cur() > items().length - NEAR_END) props.onRowLoadMore(r.key)
  }
  const toRow = (i) => {
    const r = rows()[i]
    if (!r) return
    setKey(r.key)
    props.onRowsNear(props.rows.indexOf(r))
    tell()
  }
  const move = (d) => {
    if (zone() === 'names') return toRow(at() + d)
    const to = cur() + d
    if (!items() || to < 0 || to >= items().length) return
    ahead = d
    setPlaces({ ...places(), [row().key]: to })
    tell()
  }
  const hold = menuHold(
    () => (zone() === 'cards' ? item() : null),
    () => props.onRowSelect({ raw: item() }, row().key),
    () => row().key,
  )
  return (
    <view
      ref={(n) => {
        root = n
        n.focusRow = (i) => {
          const r = props.rows[i]
          if (!r || !rowName(r)) return
          batch(() => {
            setKey(r.key)
            setZone('cards')
          })
          tell()
        }
        n.cur = () => Math.max(0, props.rows.indexOf(row()))
        n.focused = () => focused()
        if (props.ref) props.ref(n)
      }}
      width={1920}
      height={1080}
      onFocusChanged={(has) => {
        setFocused(has)
        if (has) tell()
      }}
      {...onward((d) => {
        move(d)
        return true
      })}
      onUp={() => {
        setZone('names')
        return true
      }}
      onDown={() => {
        if (zone() === 'names') setZone('cards')
        else focusNav()
        return true
      }}
      onCaptureEnter={hold.down}
      onCaptureEnterRelease={hold.up}
      onMenu={hold.menu}
      onEnter={() => {
        setZone('cards')
        return true
      }}
    >
      <FilmSky item={shown()} next={next()} visible={!world()} />
      <WorldSky visible={world()} warm={warm()} />
      <Ground watched={world() ? 0 : watchedOf(shown())} />
      <Strip y={586} items={rows().map((r) => ({ key: r.key, label: rowName(r) }))} cur={at()} focused={focused() && zone() === 'names'} />
      <Show when={props.empty}>
        <HzText x={60} y={664} size={28} lh={36} text={word('Nothing here yet')} color={hz().ink2} />
      </Show>
      <Shelf y={664} items={items()} cur={posed() ?? cur()} focused={posed() === null ? focused() && zone() === 'cards' : posed() >= 0} />
    </view>
  )
}
