import next from '@next/eslint-plugin-next'
import typescript from '@typescript-eslint/eslint-plugin'
import react from '@ysknsid25/eslint-plugin-react'
import { importX } from 'eslint-plugin-import-x'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'
import reactHooks from 'eslint-plugin-react-hooks'

// Use the native presets directly. Next 15's bundled ESLint config and its
// legacy React, import and accessibility plugins only support ESLint through 9.
export default [
  { ignores: ['.next/**', 'node_modules/**', 'test-results/**'] },
  next.flatConfig.coreWebVitals,
  react.configs.flat.recommended,
  ...typescript.configs['flat/recommended'],
  {
    plugins: { import: importX, 'jsx-a11y': jsxA11y, 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      // Keep the existing Next.js JSX runtime and React Hooks checks.
      'react/no-unknown-property': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/jsx-no-target-blank': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'import/no-anonymous-default-export': 'warn',
      'jsx-a11y/alt-text': ['warn', { elements: ['img'], img: ['Image'] }],
      'jsx-a11y/aria-props': 'warn',
      'jsx-a11y/aria-proptypes': 'warn',
      'jsx-a11y/aria-unsupported-elements': 'warn',
      'jsx-a11y/role-has-required-aria-props': 'warn',
      'jsx-a11y/role-supports-aria-props': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
]
