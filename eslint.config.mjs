import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const next = require('eslint-config-next')
const tseslint = require('typescript-eslint')

/** @type {import('eslint').Linter.Config[]} */
const config = [
  ...next,
  {
    // shadcn/ui primitives are vendored as-is; don't lint them
    ignores: ['components/ui/**', 'hooks/use-toast.ts', 'hooks/use-mobile.ts'],
  },
  {
    rules: {
      'react/no-unescaped-entities': 'off',
      '@next/next/no-img-element': 'off',
      // The store and a couple of components deliberately hydrate state from
      // localStorage on mount — a valid "sync from an external system" case.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
]

export default config
