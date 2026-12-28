// The examples target ES2026 browsers with native module preload support.
export default {
  build: {
    target: 'es2026',
    modulePreload: { polyfill: false }
  }
};
