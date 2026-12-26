import { fontFor } from '../text.js'
import { rtl } from './mirror.js'

export default function HzText(props) {
  const within = () => props.within || 1920
  const x = () => props.start ?? props.end
  const fromRight = () => rtl() !== (props.end !== undefined)
  const spare = () => (props.lines > 1 ? 0 : Math.round(props.size * 0.3))
  return (
    <text
      x={rtl() ? within() - x() : x()}
      y={props.y - spare()}
      mountX={fromRight() ? 1 : 0}
      textAlign={fromRight() && props.w ? 'right' : undefined}
      contain={fromRight() && props.w ? 'width' : undefined}
      fontFamily={props.font || fontFor(props.text, props.weight || 'medium')}
      fontSize={props.size}
      lineHeight={props.lh + 2 * spare()}
      letterSpacing={props.spacing || 0}
      maxWidth={props.w || 0}
      maxLines={props.lines || 1}
      color={props.color}
    >
      {props.text}
    </text>
  )
}
