import { Index, createMemo } from 'solid-js'
import * as settings from '../../state/settings.js'
import { clampText, splitWideWords } from '../components/details/measure.js'
import { backdropFor } from '../components/home/rowStack.js'
import { sunTimes } from '../sky/index.jsx'
import { textWidth } from '../text.js'
import Chip from './Chip.jsx'
import HzText from './HzText.jsx'
import { createCrossfade } from './crossfade.js'
import { along, mirrorX, rtl } from './mirror.js'
import { factsOf, titleOf } from './facts.js'
import { nowMs, wallTime } from './clock.js'
import { phaseOf } from './grounds.js'
import { FADE, LINE_Y, UNSEEN_ALPHA } from './look.js'

const COVER_TOP = { resizeMode: { type: 'cover', clipX: 0.5, clipY: 0.25 } }
const BACKDROP_W = 1400
const TEXT_W = 820
const ABOUT_Y = LINE_Y - 36 - 111
const TITLE_LINES = 4
const DAY = { sky: '#10211f', ink: '#f6f8f7', ink2: '#bccac7', scene: 'images/scene_dawn.webp' }
const NIGHT = { sky: '#0d1620', ink: '#f6f0ef', ink2: '#bcc3cd', scene: 'images/scene_night.webp' }

export default function FilmSky(props) {
  const colors = createMemo(() => (/^(dawn|day)$/.test(phaseOf(nowMs(), sunTimes())) ? DAY : NIGHT))
  const wanted = createMemo(() => backdropFor(props.item) || (props.item && settings.all().showHomeBackdrop !== false ? colors().scene : ''))
  const { lower, upper, upperOnTop, shown, lowerLoaded, upperLoaded } = createCrossfade(wanted)
  const factsSize = () => (rtl() ? 26 : 28)
  const factsY = () => ABOUT_Y - 12 - factsSize() * 1.35
  const spacing = () => (rtl() ? 0 : -0.02 * 76)
  const title = createMemo(() => {
    const lh = 76 * (rtl() ? 1.12 : 1.02)
    const said = splitWideWords(titleOf(props.item), 76, 'medium', TEXT_W, spacing())
    const lines = clampText(said, 76, 'medium', TEXT_W, TITLE_LINES, spacing()).split('\n')
    return lines.map((said, i) => ({ said, lh, y: factsY() - 20 - (lines.length - i) * lh }))
  })
  const facts = createMemo(() => {
    let x = 60
    const lasting = factsOf(props.item).length
    return factsOf(props.item, wallTime()).map((said, i) => {
      const out = { said, x, timed: i >= lasting }
      x += textWidth(said, factsSize(), 'medium') + 32
      return out
    })
  })
  return (
    <view width={1920} height={LINE_Y} alpha={props.visible ? 1 : 0} transition={FADE}>
      <view width={1920} height={LINE_Y} color={colors().sky} />
      <view alpha={shown() ? 1 : UNSEEN_ALPHA} transition={FADE}>
        <view x={mirrorX(1920 - BACKDROP_W, BACKDROP_W)} width={BACKDROP_W} height={LINE_Y} src={lower() || undefined} textureOptions={COVER_TOP} alpha={lower() ? 1 : 0} onEvent={{ loaded: lowerLoaded }} />
        <view x={mirrorX(1920 - BACKDROP_W, BACKDROP_W)} width={BACKDROP_W} height={LINE_Y} src={upper() || undefined} textureOptions={COVER_TOP} alpha={!upper() ? 0 : upperOnTop() ? 1 : UNSEEN_ALPHA} transition={FADE} onEvent={{ loaded: upperLoaded }} />
        <view x={mirrorX(1920 - BACKDROP_W, 380)} width={380} height={LINE_Y} color={colors().sky} />
        <view x={mirrorX(900, 190)} width={190} height={LINE_Y} {...along(colors().sky + 'ff', colors().sky + '99')} />
        <view x={mirrorX(1090, 250)} width={250} height={LINE_Y} {...along(colors().sky + '99', colors().sky + '00')} />
      </view>
      <Index each={title()}>{(line) => <HzText start={60} y={line().y} size={76} lh={line().lh} spacing={spacing()} text={line().said} color={colors().ink} />}</Index>
      <Index each={facts()}>
        {(f) => (
          <view alpha={f().timed && props.timeless ? 0 : 1}>
            <HzText start={f().x} y={factsY()} size={factsSize()} lh={factsSize() * 1.35} text={f().said} color={colors().ink} />
          </view>
        )}
      </Index>
      <HzText start={60} y={ABOUT_Y} w={TEXT_W} lines={3} size={26} lh={37} weight="regular" text={(props.item && props.item.Overview) || ''} color={colors().ink2} />
      <Chip />
      <view width={1} height={1} alpha={UNSEEN_ALPHA} src={backdropFor(props.next) || undefined} />
    </view>
  )
}
