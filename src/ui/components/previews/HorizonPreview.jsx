import { Show, createMemo, createSignal, onCleanup } from 'solid-js'
import { homeRowsShown, homeSections, onHomeRowsShown } from '../../../state/homeRows.js'
import * as settings from '../../../state/settings.js'
import { HORIZON } from '../../../theme/horizon.js'
import Dock from '../nav/Dock.jsx'
import FilmSky from '../../horizon/FilmSky.jsx'
import Ground from '../../horizon/Ground.jsx'
import Shelf from '../../horizon/Shelf.jsx'
import Strip from '../../horizon/Strip.jsx'
import { watchedOf } from '../../horizon/facts.js'
import { rowName, word } from '../../horizon/words.js'

const icon = (name) => `icons/hz_${name}.webp`
const ACTIONS = [['Resume', 'play'], ['Start over', 'again'], ['Audio and subtitles', 'text'], ['Add to favourites', 'star'], ['More', 'more']]

// Home and a title's page in the Horizon look, drawn from the rows Home last showed at the TV's size and
// halved onto the design screen.
export default function HorizonPreview(props) {
  const [tick, setTick] = createSignal(0)
  onCleanup(onHomeRowsShown(() => setTick(tick() + 1)))
  const rows = createMemo(() => {
    tick()
    const shown = homeRowsShown().rows
    return homeSections({ ...settings.all(), look: HORIZON }).sections.flatMap(({ id }) => shown[id] || [])
  })
  const row = () => rows()[0]
  const item = () => (row() ? row().items[0] : null)
  const names = () => rows().map((r) => ({ key: r.key, label: rowName(r) }))
  const actions = () => ACTIONS.map(([label, name]) => ({ key: name, label: word(label), icon: icon(name) }))
  return (
    <view width={960} height={540} clipping>
      <view scale={0.5} pivot={0} width={1920} height={1080}>
        <FilmSky item={item()} visible />
        <Ground watched={watchedOf(item())} />
        <Show
          when={props.details}
          fallback={
            <>
              <Strip y={586} items={names()} cur={0} />
              <Shelf y={664} items={row() ? row().items : null} cur={0} focused />
            </>
          }
        >
          <Strip y={586} solid items={actions()} cur={0} focused />
          <Strip y={654} plain items={[{ key: 'similar', label: word('More from your library') }]} cur={0} />
          <Shelf y={720} items={row() ? row().items : null} cur={0} captions={false} />
        </Show>
        <Dock still={props.details ? 'none' : 'home'} />
      </view>
    </view>
  )
}
