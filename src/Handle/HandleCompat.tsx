import { scopeClassCss, themeToCssVarDeclarations } from '../common/compat';
import { sizeStyle } from '../common/layout';
import { forwardLayoutProps } from '../common/layoutCompat';
import styled from '../common/styled';
import { HANDLE_CLASS_NAME, type HandleProps } from './Handle';

import handleCss from './Handle.css?raw';

// Keep the styled target for component selectors and polymorphic extensions.
const Base = styled.div`
  ${scopeClassCss(handleCss, HANDLE_CLASS_NAME)}
`;

const Handle = styled(Base)
  .withConfig<HandleProps>({
    shouldForwardProp: forwardLayoutProps('size')
  })
  .attrs<HandleProps>(({ size, style }) => ({
    className: HANDLE_CLASS_NAME,
    style: sizeStyle('--kit95-handle-size', size, style)
  }))`
  ${({ theme }) => themeToCssVarDeclarations(theme, ['borderDark', 'borderLightest', 'material'])}
`;

Handle.displayName = 'Handle';

export { HANDLE_CLASS_NAME, Handle, type HandleProps };
