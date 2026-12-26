import { defineConfig } from 'oxfmt';

export default defineConfig({
  arrowParens: 'avoid',
  bracketSameLine: false,
  bracketSpacing: true,
  endOfLine: 'lf',
  htmlWhitespaceSensitivity: 'css',
  insertFinalNewline: true,
  jsxSingleQuote: true,
  printWidth: 80,
  proseWrap: 'preserve',
  quoteProps: 'as-needed',
  semi: true,
  singleQuote: true,
  tabWidth: 2,
  trailingComma: 'none',
  useTabs: false,
  ignorePatterns: [
    'coverage',
    'dist',
    'examples/*/.angular',
    'examples/*/dist',
    'examples/*/node_modules',
    'examples/*/pnpm-lock.yaml',
    'playground-dist',
    'storybook',
    'pnpm-lock.yaml'
  ]
});
