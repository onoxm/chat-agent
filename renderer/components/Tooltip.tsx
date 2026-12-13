import {
  chainClassNames,
  Tooltip as OnoTooltip,
  type PopoverBaseProps
} from 'ono-react-element'
import './Tooltip.css'

export type TooltipProps = PopoverBaseProps

/** 统一项目风格的浮层提示：白底细边小字，深浅色跟随主题令牌 */
export const Tooltip = ({ className, borderColor, ...props }: TooltipProps) => (
  <OnoTooltip
    {...props}
    className={chainClassNames('app-tooltip', className)}
    borderColor={borderColor ?? 'var(--color-line-200)'}
  />
)
