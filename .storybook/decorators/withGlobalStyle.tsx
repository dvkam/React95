import type { Decorator } from '@storybook/react-vite';
import { createGlobalStyle } from 'styled-components';

import ms_sans_serif from '../../src/assets/fonts/dist/ms_sans_serif.woff2';
import ms_sans_serif_bold from '../../src/assets/fonts/dist/ms_sans_serif_bold.woff2';
import styleReset from '../../src/common/styleReset';

const GlobalStyle = createGlobalStyle`
  ${styleReset}
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif as string}') format('woff2');
    font-weight: 400;
    font-style: normal
  }
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif_bold as string}') format("woff2");
    font-weight: bold;
    font-style: normal
  }
  html, body, #storybook-root {
    height: 100%;
  }
  #storybook-root > * {
    min-height: 100%;
    box-sizing: border-box;
  }
  body {
    font-family: 'ms_sans_serif', 'sans-serif';
  }
  @media (max-width: 768px) {
    .sbdocs-content {
      min-width: 0;
    }
    .sbdocs div:has(> table.docblock-argstable),
    .sbdocs div:has(> button.tabbutton) {
      overflow-x: auto;
      max-width: 100%;
      -webkit-overflow-scrolling: touch;
    }
  }
  @media (max-width: 600px) {
    #storybook-root > *,
    .sb-story > div > * {
      padding: 1rem;
      box-sizing: border-box;
    }
    .sbdocs.sbdocs-wrapper {
      padding: 1.5rem 1rem;
    }
  }
`;

export const withGlobalStyle: Decorator = Story => (
  <>
    <GlobalStyle />
    <Story />
  </>
);
