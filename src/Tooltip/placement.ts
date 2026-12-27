export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

export type TooltipOptions<E = MouseEvent | FocusEvent> = {
  position?: TooltipPosition;
  enterDelay?: number;
  leaveDelay?: number;
  disableFocusListener?: boolean;
  disableMouseListener?: boolean;
  onOpen?: (event: E) => void;
  onClose?: (event: E) => void;
};

type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;
const opposite = {
  top: 'bottom',
  bottom: 'top',
  right: 'left',
  left: 'right'
} as const;

export function getTooltipPlacement(
  trigger: Box,
  tip: Pick<Box, 'width' | 'height'>,
  viewport: Pick<Box, 'width' | 'height'>,
  preferred: TooltipPosition = 'top'
) {
  const gap = 4;
  const room = {
    top: trigger.top,
    bottom: viewport.height - trigger.top - trigger.height,
    left: trigger.left,
    right: viewport.width - trigger.left - trigger.width
  };
  const vertical = preferred === 'top' || preferred === 'bottom';
  const required = (vertical ? tip.height : tip.width) + gap;
  const reverse = opposite[preferred];
  const side =
    room[preferred] < required && room[reverse] > room[preferred]
      ? reverse
      : preferred;
  let x = trigger.left + (trigger.width - tip.width) / 2;
  let y = trigger.top + (trigger.height - tip.height) / 2;
  if (side === 'top') y = trigger.top - tip.height - gap;
  if (side === 'bottom') y = trigger.top + trigger.height + gap;
  if (side === 'left') x = trigger.left - tip.width - gap;
  if (side === 'right') x = trigger.left + trigger.width + gap;
  return {
    x:
      Math.max(gap, Math.min(x, viewport.width - tip.width - gap)) -
      trigger.left,
    y:
      Math.max(gap, Math.min(y, viewport.height - tip.height - gap)) -
      trigger.top,
    side
  };
}
