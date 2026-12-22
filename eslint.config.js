import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import importPlugin from 'eslint-plugin-import'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import tseslint from 'typescript-eslint'

export default tseslint.config(
    {
        ignores: [
            'dist',
            'storybook-static',
            '.vercel',
            'coverage',
            'playwright-report',
            'public/mockServiceWorker.js',
        ],
    },
    {
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
        },
        plugins: {
            'react-hooks': reactHooks,
            'react-refresh': reactRefresh,
            'jsx-a11y': jsxA11y,
            import: importPlugin,
            'simple-import-sort': simpleImportSort,
        },
        rules: {
            ...reactHooks.configs.recommended.rules,
            ...jsxA11y.configs.recommended.rules,
            'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            '@typescript-eslint/consistent-type-imports': [
                'error',
                { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
            ],
            'import/no-duplicates': ['error', { 'prefer-inline': true }],
            'simple-import-sort/imports': [
                'error',
                {
                    groups: [
                        ['^\\u0000'],
                        [
                            '^react(?:$|/|-)',
                            '^react-dom(?:$|/)',
                            '^react-router-dom(?:$|/)',
                            '^react-hook-form(?:$|/)',
                            '^react-day-picker(?:$|/)',
                            '^@tanstack/react-query(?:$|/)',
                            '^@hookform/resolvers(?:$|/)',
                        ],
                        ['^@?\\w'],
                        ['^@/app(?:/|$)'],
                        ['^@/components(?:/|$)'],
                        ['^@/features(?:/|$)'],
                        ['^@/(?:lib|shared|test|stories)(?:/|$)', '^@/'],
                        ['^\\.'],
                    ],
                },
            ],
            'simple-import-sort/exports': 'error',
        },
    },
    {
        files: ['src/test/**/*.{ts,tsx}'],
        rules: {
            'react-refresh/only-export-components': 'off',
        },
    },
)
