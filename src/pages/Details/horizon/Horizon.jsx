import $L from '../../../services/i18n.js'
import { Show, batch, createMemo, createSignal } from 'solid-js'
import { focusNav } from '../../../app/focus.js'
import { usePage } from '../../../app/PageStack.jsx'
import { menuHold } from '../../../ui/components/modals/menuHold.js'
import FilmSky from '../../../ui/horizon/FilmSky.jsx'
import Ground from '../../../ui/horizon/Ground.jsx'
import HzText from '../../../ui/horizon/HzText.jsx'
import Shelf from '../../../ui/horizon/Shelf.jsx'
import Strip from '../../../ui/horizon/Strip.jsx'
import { titleOf, watchedOf } from '../../../ui/horizon/facts.js'
import { hz } from '../../../ui/horizon/look.js'
import { onward } from '../../../ui/horizon/mirror.js'
import { keepDockAtFoot } from '../../../ui/horizon/state.js'
import { word } from '../../../ui/horizon/words.js'
import { actionRow } from '../modern/actions.js'
import { openingPlace, sectionsOf, stripActions } from './horizonRules.js'

const FULL = { x: 0, y: 0, k: 1, w: 1920, h: 1080 }
const asCard = (person) => ({ ...person, Type: 'Person', ImageTags: person.PrimaryImageTag ? { Primary: person.PrimaryImageTag } : {} })

// A title's page in the Horizon look. The sky is the one Home was showing, so opening a title changes
// only the ground: its actions, then one row at a time of its episodes, titles like it and its cast.
export default function Horizon(props) {
  const page = props.page
  const stacked = usePage()
  const [bag, setBag] = createSignal(null)
  const [zone, setZone] = createSignal('actions')
  const [act, setAct] = createSignal(0)
  const [picked, setPicked] = createSignal('')
  const [places, setPlaces] = createSignal({})
  const [focused, setFocused] = createSignal(false)
  let root
  let shownId = null
  let opened = false

  const item = () => (bag() ? bag().item : page.card)
  const actions = createMemo(() => (bag() && !props.held ? stripActions(actionRow(bag().actionInput).buttons, word) : []))
  const sections = createMemo(() => {
    const v = bag()
    if (!v || props.held) return []
    return sectionsOf({ ...v, cast: (v.cast || []).map(asCard), extrasName: $L('Extras') }, word)
  })
  const at = createMemo(() => Math.max(0, sections().findIndex((s) => s.id === picked())))
  const section = () => sections()[at()]
  const items = createMemo(() => (section() ? section().items : null))
  const cur = createMemo(() => (section() ? Math.max(0, Math.min(items().length - 1, places()[section().id] || 0)) : 0))
  const card = () => (zone() === 'cards' && items() ? items()[cur()] : null)
  const action = () => Math.min(act(), Math.max(0, actions().length - 1))
  const active = () => !stacked || stacked.active()
  keepDockAtFoot(active)

  const caption = () => {
    const it = card()
    if (!it) return ''
    if (it.Type === 'Episode') return [it.IndexNumber, it.Name].filter((x) => x != null && x !== '').join('. ')
    return it.Role ? `${it.Name} · ${it.Role}` : titleOf(it)
  }

  // Focus moves to where the title is up to once its episodes are in, unless a key was pressed first.
  const openAt = () => {
    if (opened) return
    const place = openingPlace(bag(), sections())
    if (!place) return
    opened = true
    setPicked(place.section)
    setPlaces({ ...places(), [place.section]: place.i })
  }
  const paint = (v) =>
    batch(() => {
      if (shownId !== v.item.Id) {
        shownId = v.item.Id
        opened = false
        setZone('actions')
        setAct(0)
        setPicked('')
        setPlaces({})
      }
      setBag(v)
      openAt()
    })
  props.ref({ paint, setFocus: () => root && root.setFocus(), skeletonBoxes: () => [] })

  const move = (d) => {
    if (zone() === 'actions') return setAct(Math.max(0, Math.min(actions().length - 1, action() + d)))
    if (zone() === 'sections') {
      const s = sections()[at() + d]
      if (s) setPicked(s.id)
      return
    }
    const to = cur() + d
    if (!items() || to < 0 || to >= items().length) return
    opened = true
    setPlaces({ ...places(), [section().id]: to })
    if (section().id === 'similar' && to > items().length - 5) page.loadMoreTitles()
  }
  const vertical = (d) => {
    const zones = ['actions'].concat(sections().length > 1 ? ['sections'] : [], sections().length ? ['cards'] : [])
    const to = zones[zones.indexOf(zone()) + d]
    if (to) setZone(to)
    else if (d > 0) focusNav()
    return true
  }
  const run = (a) => {
    if (!a) return
    if (!a.behind) return page.runAction(a.key)
    if (a.behind.length === 1) return page.runAction(a.behind[0].id)
    page.openMore(a.behind, FULL)
  }
  const open = () => {
    const it = card()
    const kind = section().kind
    if (kind === 'person') return page.onCellSelect({ kind, item: it })
    if (kind === 'extra') return page.playItem(it, false)
    if (kind === 'seerrSeason') return page.onSeerrSeasonSelect(it.seasonNumber)
    if (it._seerr) return page.onSeerrCardSelect(it)
    page.onCellSelect({ kind, item: it })
  }
  const hold = menuHold(card, open)
  return (
    <view
      ref={(n) => (root = n)}
      width={1920}
      height={1080}
      onFocusChanged={setFocused}
      {...onward((d) => {
        move(d)
        return true
      })}
      onUp={() => vertical(-1)}
      onDown={() => vertical(1)}
      onCaptureEnter={hold.down}
      onCaptureEnterRelease={hold.up}
      onMenu={hold.menu}
      onEnter={() => {
        if (zone() === 'actions') run(actions()[action()])
        else if (zone() === 'sections') setZone('cards')
        return true
      }}
    >
      <FilmSky item={item()} visible />
      <Ground watched={watchedOf(item())} />
      <Strip y={586} solid items={actions()} cur={action()} focused={focused() && zone() === 'actions'} />
      <Strip y={654} plain items={sections().map((s) => ({ key: s.id, label: s.name }))} cur={at()} focused={focused() && zone() === 'sections'} />
      <Show when={caption()}>
        <HzText end x={1860} y={664} w={620} size={28} lh={36} weight="regular" text={caption()} color={hz().ink2} />
      </Show>
      <Show when={sections().length}>
        <Shelf y={720} items={items()} cur={cur()} focused={focused() && zone() === 'cards'} captions={false} />
      </Show>
    </view>
  )
}
