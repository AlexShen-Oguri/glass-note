import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Each rule message tells the reader (human or agent) what to write instead.
// Existing violations are frozen in eslint-suppressions.json; new code must comply.

const layer = (name) => [`@/${name}`, `@/${name}/**`, `**/${name}/**`];

const upwardImports = (forbidden, why) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          group: forbidden.flatMap(layer),
          message: `${why} See docs/ARCHITECTURE.md.`,
        },
      ],
    },
  ],
});

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'dist-ios/**',
      'release/**',
      'artifacts/**',
      '.cache/**',
      '.expo/**',
      'src-tauri/**',
      'public/**',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: {'react-hooks': reactHooks},
    languageOptions: {
      globals: {...globals.browser, ...globals.node},
    },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // Metro bundles static images through require().
      '@typescript-eslint/no-require-imports': ['error', {allow: ['\\.(png|jpe?g|webp|gif)$']}],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_'},
      ],
    },
  },

  // Layering: src/domain, content, i18n, media and theme are pure; platform adapts the host;
  // features build UI on both; app only composes routes.
  {
    files: ['src/{domain,content,i18n,media,theme}/**/*.{ts,tsx}'],
    rules: upwardImports(
      ['features', 'platform', 'app'],
      'Pure layers must not import UI, platform adapters or routes. Move the shared type or logic into src/domain and let the outer layer depend on it.',
    ),
  },
  {
    files: ['src/platform/**/*.{ts,tsx}'],
    rules: upwardImports(
      ['features', 'app'],
      'Platform adapters must not import UI or routes. Move the shared logic into src/domain.',
    ),
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: upwardImports(
      ['app'],
      'Features must not import route files. Move the shared piece into src/features or src/domain.',
    ),
  },

  // Timers in UI code: one "temporary" setTimeout gets copied everywhere. Motion timing
  // belongs to the GSAP adapters in src/features/motion.
  {
    files: ['src/{features,app}/**/*.{ts,tsx}'],
    ignores: ['src/features/motion/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'setTimeout',
          message:
            'No setTimeout in UI code. To defer focus or scroll until after render, use requestAnimationFrame and cancel it in the effect cleanup. For animation timing, use the GSAP adapters in src/features/motion.',
        },
        {
          name: 'setInterval',
          message:
            'No setInterval in UI code. Drive repeated motion through the GSAP adapters in src/features/motion, or move polling into a src/platform adapter.',
        },
      ],
    },
  },

  // Tests may reach across layers to build fixtures.
  {
    files: ['src/**/*.test.{ts,tsx}', 'src/**/*.fixture.{ts,tsx}'],
    rules: {'no-restricted-imports': 'off'},
  },
);
