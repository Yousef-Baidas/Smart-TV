import { Show, createMemo } from 'solid-js'
import { textWidth } from '../text.js'
import { ValleySky, skyTone, sunTimes, weather } from '../sky/index.jsx'
import HzText from './HzText.jsx'
import { degrees, weatherIcon } from './Chip.jsx'
import { mx, rtl } from './mirror.js'
import { minute, wallTime } from './clock.js'
import { clockParts, clockText, dayText, word } from './words.js'
import { LINE_Y } from './look.js'

const FOOT = LINE_Y - 36
const FADE = { alpha: { duration: 200, easing: 'ease' } }

// The valley outside with the clock, the date and the weather standing on the horizon. `warm` builds
// it unseen, so its first showing has nothing left to do.
export default function WorldSky(props) {
  const time = createMemo(() => clockParts(wallTime()))
  const ink = () => (skyTone() === 'dark' ? '#14241c' : '#ffffff')
  const clockX = () => (rtl() ? 56 : 46)
  // The light cut has no measuring face, and its digits are a little narrower than the regular's.
  const clockW = () => textWidth(time().time, 208) * 0.955
  const sun = () => {
    const { rise, set } = sunTimes()
    const up = minute() < rise || minute() >= set
    return `${word(up ? 'Sunrise' : 'Sunset')} ${clockText(up ? rise : set)}`
  }
  return (
    <view width={1920} height={LINE_Y} alpha={props.visible ? 1 : props.warm ? 0.001 : 0} transition={FADE}>
      <ValleySky width={1920} height={LINE_Y} active={props.visible || props.warm} />
      <HzText x={clockX()} y={261} size={208} lh={248} font="jost-light-web" text={time().time} color={ink()} />
      <HzText x={clockX() + clockW() + 24} y={383} size={56} lh={56} weight="regular" text={time().half} color={ink()} />
      <HzText x={60} y={FOOT - 40} size={36} lh={44} text={dayText(wallTime())} color={ink()} />
      <Show when={weather()} keyed>
        {(w) => (
          <view>
            <HzText end x={1860} y={FOOT - 208} size={96} lh={104} font="jost-light-web" text={degrees(w)} color={ink()} />
            <view x={mx(1860 - textWidth(degrees(w), 96) - 24 - 64, 64)} y={FOOT - 188} width={64} height={64} src={weatherIcon(w.kind)} color={ink()} />
            <HzText end x={1860} y={FOOT - 90} size={36} lh={44} text={`${word(w.kind)} · ${word(w.place || 'Amman')}`} color={ink()} />
          </view>
        )}
      </Show>
      <HzText end x={1860} y={FOOT - 40} size={36} lh={44} text={sun()} color={ink()} />
    </view>
  )
}
