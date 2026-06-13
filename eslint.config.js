import js from '@eslint/js'
import globals from 'globals'

import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([

    // 1. Игнорируем папки сборки и кэша React Router v7
    globalIgnores(['build', '.react-router', 'dist']),

    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommendedTypeChecked,

            reactX.configs['recommended-typescript'],
            reactDom.configs.recommended,

            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            globals: globals.browser,
            parserOptions: {
                project: ['./tsconfig.node.json', './tsconfig.app.json'],
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            react: { version: 'detect' },
        },
        rules: {
            '@typescript-eslint/only-throw-error': 'off',
            // 2. Разрешаем экспортировать специфичные для React Router функции
            'react-refresh/only-export-components': [
                'warn',
                {
                    allowExportNames: [
                        'meta',
                        'links',
                        'headers',
                        'handle',
                        'loader',
                        'clientLoader',
                        'action',
                        'clientAction',
                        'middleware',
                        'clientMiddleware',
                        'ErrorBoundary',
                        'HydrateFallback'
                    ]
                },
            ],
        }
    },
])
