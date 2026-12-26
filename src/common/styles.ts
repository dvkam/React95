export type BorderStyles =
  | 'button'
  | 'buttonPressed'
  | 'buttonThin'
  | 'buttonThinPressed'
  | 'field'
  | 'grouping'
  | 'status'
  | 'window';

export const SHADOW = '4px 4px 10px 0 rgba(0, 0, 0, 0.35)';
export const INSET_SHADOW = 'inset 2px 2px 3px rgba(0, 0, 0, 0.2)';

export const SHADOW_CLASS_NAME = 'react95-shadow';
export const INSET_SHADOW_CLASS_NAME = 'react95-inset-shadow';
export const DISABLED_TEXT_CLASS_NAME = 'react95-disabled-text';
export const BOX_CLASS_NAME = 'react95-box';
export const BOX_CANVAS_CLASS_NAME = 'react95-box-canvas';
export const FLAT_BOX_CLASS_NAME = 'react95-flat-box';
export const FOCUS_OUTLINE_CLASS_NAME = 'react95-focus-outline';
export const FOCUS_VISIBLE_CLASS_NAME = 'react95-focus-visible';
export const HATCHED_CLASS_NAME = 'react95-hatched';
export const SCROLLBARS_CLASS_NAME = 'react95-scrollbars';
export const SCROLLBARS_FLAT_CLASS_NAME = 'react95-scrollbars-flat';

export const BORDER_CLASS_NAMES = Object.freeze({
  button: 'react95-border-button',
  buttonPressed: 'react95-border-button-pressed',
  buttonThin: 'react95-border-button-thin',
  buttonThinPressed: 'react95-border-button-thin-pressed',
  field: 'react95-border-field',
  fieldInverted: 'react95-border-field-inverted',
  grouping: 'react95-border-grouping',
  groupingInverted: 'react95-border-grouping-inverted',
  status: 'react95-border-status',
  statusInverted: 'react95-border-status-inverted',
  window: 'react95-border-window',
  windowInverted: 'react95-border-window-inverted'
});

const INVERTED_BORDER_CLASS_NAMES: Readonly<Record<BorderStyles, string>> =
  Object.freeze({
    button: BORDER_CLASS_NAMES.buttonPressed,
    buttonPressed: BORDER_CLASS_NAMES.button,
    buttonThin: BORDER_CLASS_NAMES.buttonThinPressed,
    buttonThinPressed: BORDER_CLASS_NAMES.buttonThin,
    field: BORDER_CLASS_NAMES.fieldInverted,
    grouping: BORDER_CLASS_NAMES.groupingInverted,
    status: BORDER_CLASS_NAMES.statusInverted,
    window: BORDER_CLASS_NAMES.windowInverted
  });

export const getBorderClassName = ({
  invert = false,
  style = 'button'
}: {
  invert?: boolean;
  style?: BorderStyles;
} = {}): string =>
  invert ? INVERTED_BORDER_CLASS_NAMES[style] : BORDER_CLASS_NAMES[style];
