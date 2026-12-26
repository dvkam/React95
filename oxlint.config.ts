import { defineConfig } from 'oxlint';

export default defineConfig({
  plugins: [
    'eslint',
    'typescript',
    'unicorn',
    'oxc',
    'import',
    'react',
    'jsx-a11y',
    'promise'
  ],
  categories: {
    correctness: 'error'
  },
  options: {
    typeAware: true,
    reportUnusedDisableDirectives: 'error',
    respectEslintDisableDirectives: false
  },
  env: {
    browser: true,
    es2026: true
  },
  ignorePatterns: [
    'coverage',
    'dist',
    'examples/*/.angular',
    'examples/*/dist',
    'examples/*/node_modules',
    'playground-dist',
    'storybook',
    'src/common/themes/monochrome.ts'
  ],
  rules: {
    'array-callback-return': ['error', { allowImplicit: true }],
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'no-console': 'error',
    'no-param-reassign': ['error', { props: true }],
    'no-unused-vars': [
      'error',
      {
        argsIgnorePattern: '^_\\d*$',
        varsIgnorePattern: '^_'
      }
    ],
    'no-var': 'error',
    'prefer-const': 'error',
    'import/no-cycle': 'error',
    'import/no-duplicates': 'error',
    'jsx-a11y/label-has-associated-control': ['error', { assert: 'either' }],
    'jsx-a11y/no-static-element-interactions': 'error',
    'jsx-a11y/prefer-tag-over-role': 'off',
    'react/exhaustive-deps': 'error',
    'react/no-find-dom-node': 'error',
    'react/react-in-jsx-scope': 'off',
    'react/rules-of-hooks': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-misused-promises': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-unnecessary-boolean-literal-compare': 'error',
    'typescript/only-throw-error': 'error',
    'typescript/prefer-promise-reject-errors': 'error',
    'typescript/restrict-plus-operands': 'error',
    'typescript/switch-exhaustiveness-check': [
      'error',
      {
        considerDefaultExhaustiveForUnions: true
      }
    ]
  },
  overrides: [
    {
      files: ['**/*.spec.{js,jsx,ts,tsx}', 'test/**/*.{ts,tsx}'],
      plugins: ['vitest'],
      rules: {
        'no-console': 'off',
        'vitest/require-mock-type-parameters': 'off'
      }
    },
    {
      files: ['**/*.stories.{js,jsx,ts,tsx}'],
      rules: {
        'no-console': 'off'
      }
    },
    {
      files: [
        'scripts/**/*.{js,mjs,ts}',
        'playground/vite.config.mjs',
        'vite.config.ts',
        'vitest.config.mts',
        'oxlint.config.ts',
        'oxfmt.config.ts'
      ],
      env: {
        node: true
      },
      rules: {
        'no-console': 'off'
      }
    }
  ]
});
