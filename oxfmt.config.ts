import { defineConfig } from 'oxfmt';

export default defineConfig({
  arrowParens: 'avoid',
  bracketSameLine: false,
  bracketSpacing: true,
  embeddedLanguageFormatting: 'auto',
  endOfLine: 'lf',
  htmlWhitespaceSensitivity: 'css',
  insertFinalNewline: true,
  jsxSingleQuote: true,
  printWidth: 80,
  proseWrap: 'preserve',
  quoteProps: 'as-needed',
  semi: true,
  singleQuote: true,
  sortImports: {
    sortSideEffects: false
  },
  sortPackageJson: true,
  tabWidth: 2,
  trailingComma: 'none',
  useTabs: false,
  vueIndentScriptAndStyle: false,
  ignorePatterns: [
    'coverage',
    'dist',
    'packages/*/dist',
    'packages/*/.build-*',
    'examples/*/.angular',
    'examples/*/dist',
    'examples/*/node_modules',
    'examples/*/pnpm-lock.yaml',
    'playground-dist',
    'storybook',
    'pnpm-lock.yaml'
  ]
});
