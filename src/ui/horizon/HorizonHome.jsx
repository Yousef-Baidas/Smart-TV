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
import { dockFocus, keepDockAtFoot, setFirstRow, setRestingOn } from './state.js'
import { watchedOf } from './facts.js'
import { onward } from './mirror.js'
import { rowName, word } from './words.js'
import { SEEN, SETTLE_MS, groundColors } from './look.js'
import { ground } from './ground.js'
import { keepStill } from './launchStill.js'

const NEAR_END = 6
const UNSEEN_AFTER_MS = 2500
const UNSEEN_FOR_MS = 1500
const UNSEEN_AGAIN_MS = 30 * 60000
const STILL_AFTER_MS = 5000

export default function HorizonHome(props) {
  const rows = createMemo(() => props.rows.filter(rowName))
  const [key, setKey] = createSignal('')
  const [zone, setZone] = createSignal('cards')
  const [focused, setFocused] = createSignal(false)
  const [places, setPlaces] = createSignal({})
  const [shown, setShown] = createSignal(null)
  const [next, setNext] = createSignal(null)
  const [worldUnseen, setWorldUnseen] = createSignal(false)
  const [litCard, setLitCard] = createSignal(null)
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
    const place = r && places()[r.key]
    if (!place || !items()) return 0
    const now = items().findIndex((it) => it.Id === place.id)
    return now < 0 ? Math.max(0, Math.min(items().length - 1, place.at)) : now
  })
  const item = createMemo(() => (items() && items()[cur()]) || null)
  createEffect(() => setRestingOn(props.active ? shown() : null))
  const world = () => props.active && dockFocus()
  keepDockAtFoot(() => props.active)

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

  let unseenTimer = null
  const drawWorldUnseen = (wait) => {
    unseenTimer = setTimeout(() => {
      setWorldUnseen(true)
      unseenTimer = setTimeout(() => {
        setWorldUnseen(false)
        drawWorldUnseen(UNSEEN_AGAIN_MS)
      }, UNSEEN_FOR_MS)
    }, wait)
  }
  whenHomeShown().then(() => root && drawWorldUnseen(UNSEEN_AFTER_MS))
  onCleanup(() => {
    root = null
    clearTimeout(timer)
    clearTimeout(unseenTimer)
  })

  createEffect(() => {
    const r = rows()[0]
    if (r && !r.isPlaceholder) setFirstRow(r.items.slice(0, SEEN).map((it) => it.Id).join())
    else if (props.empty) setFirstRow('')
  })
  onCleanup(() => setFirstRow(null))
  const opening = createMemo(() =>
    isTizen() && props.active && focused() && zone() === 'cards' && at() === 0 && cur() === 0 && item() ? ground() + items().slice(0, 6).map((it) => it.Id + watchedOf(it)) : '',
  )
  createEffect(() => {
    const homeKey = opening()
    if (!homeKey) return
    const rest = setTimeout(() => keepStill(homeKey, items().length, setLitCard, () => opening() === homeKey), STILL_AFTER_MS)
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
  const light = (r, i) => {
    setPlaces({ ...places(), [r.key]: { at: i, id: r.items[i].Id } })
    tell()
  }
  const move = (d) => {
    if (zone() === 'names') return toRow(at() + d)
    const to = cur() + d
    if (!items() || to < 0 || to >= items().length) return
    ahead = d
    light(row(), to)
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
        n.lightTitle = (id) => {
          const r = rows()[0]
          const i = r ? r.items.findIndex((it) => it.Id === id) : -1
          if (i >= 0) light(r, i)
          return i >= 0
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
      <FilmSky item={shown()} next={next()} visible={!world()} timeless={litCard() !== null} />
      <WorldSky visible={world()} unseen={worldUnseen()} />
      <Ground watched={world() ? 0 : watchedOf(shown())} />
      <Strip kind="rows" y={586} items={rows().map((r) => ({ key: r.key, label: rowName(r) }))} cur={at()} focused={focused() && zone() === 'names'} />
      <Show when={props.empty}>
        <HzText start={60} y={664} size={28} lh={36} text={word('Nothing here yet')} color={groundColors().ink2} />
      </Show>
      <Shelf y={664} items={items()} cur={litCard() ?? cur()} focused={litCard() === null ? focused() && zone() === 'cards' : litCard() >= 0} />
    </view>
  )
}
