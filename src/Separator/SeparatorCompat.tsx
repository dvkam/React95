import { scopeClassCss, themeToCssVarDeclarations } from '../common/compat';
import { sizeStyle } from '../common/layout';
import { forwardLayoutProps } from '../common/layoutCompat';
import styled from '../common/styled';
import {
  SEPARATOR_CLASS_NAME,
  type SeparatorProps as StandaloneSeparatorProps
} from './Separator';

import separatorCss from './Separator.css?raw';

// styled.div infers event targets from `as`. Adding div attributes here
// would widen handlers for anchors and other custom targets.
type SeparatorProps = Pick<StandaloneSeparatorProps, 'size' | 'orientation'>;
const Base = styled.div`
  ${scopeClassCss(separatorCss, SEPARATOR_CLASS_NAME)}
`;

const Separator = styled(Base)
  .withConfig<SeparatorProps>({
    shouldForwardProp: forwardLayoutProps('size', 'orientation')
  })
  .attrs<SeparatorProps>(({ orientation, size, style }) => ({
    className: SEPARATOR_CLASS_NAME,
    'data-orientation': orientation,
    style: sizeStyle('--kit95-separator-size', size, style)
  }))`
  ${({ theme }) => themeToCssVarDeclarations(theme, ['borderDark', 'borderLightest'])}
`;

Separator.displayName = 'Separator';

export { SEPARATOR_CLASS_NAME, Separator, type SeparatorProps };
