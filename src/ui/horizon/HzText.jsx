import { fontFor } from '../text.js'
import { rtl } from './mirror.js'

// Text placed by the edge reading starts from. [x] is how far that edge is from the side of the box
// [room] wide that a reader starts at. With `end` it's the edge reading ends at instead.
export default function HzText(props) {
  const room = () => props.room || 1920
  const fromRight = () => rtl() !== !!props.end
  const spare = () => (props.lines > 1 ? 0 : Math.round(props.size * 0.3))
  return (
    <text
      x={rtl() ? room() - props.x : props.x}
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
