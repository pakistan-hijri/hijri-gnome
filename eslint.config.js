import js from '@eslint/js';

export default [
    {
        ignores: ['node_modules/', 'build/', 'schemas/*.compiled', 'po/', 'docs/'],
    },
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: 'module',
            globals: {
                console: 'readonly',
                TextDecoder: 'readonly',
                TextEncoder: 'readonly',
                URL: 'readonly',
                Intl: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
            },
        },
        rules: {
            'no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
            ],
            'no-empty': ['error', { allowEmptyCatch: false }],
            eqeqeq: ['error', 'always'],
            'prefer-const': 'error',
            'no-var': 'error',
        },
    },
    {
        // The GJS runtime resolves gi:// and resource:// imports it cannot see.
        files: ['extension.js', 'prefs.js', 'src/**/*.js'],
        rules: {
            'no-undef': 'off',
        },
    },
];
