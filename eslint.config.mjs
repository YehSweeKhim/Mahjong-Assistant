// @ts-check
//
// typescript is pinned to ~6.0 in package.json on purpose: typescript-eslint needs the TypeScript 6 API
// and refuses to run on TypeScript 7.0 ("typescript-eslint does not support TS 7.0"; support for 7.1 is
// tracked in typescript-eslint issue #10940). Move typescript back to 7.x once typescript-eslint supports it.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // .scratch/ holds specs and notes, which don't ship
  { ignores: ['dist', 'coverage', '.scratch'] },
  {
    files: ['**/*.{ts,tsx}'],
    // ESLint's recommended rules, typescript-eslint's recommended rules, and React's own hooks rules
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended],
  },
  // Where imports may point (see docs/structure.md). ./ is for your own folder and its sub-folders;
  // anything outside it uses the @/ alias, never ../
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../*'], message: 'Use the @/ alias for anything outside this folder.' }] },
      ],
    },
  },
  // The rules are plain mahjong: they use nothing from the app around them, so they can be tested on their own
  {
    files: ['src/rules/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*'], message: 'Use the @/ alias for anything outside this folder.' },
            {
              group: ['@/*', '!@/rules', '!@/rules/**', '!@/test', '!@/test/**', 'react', 'react-dom', 'react-dom/*'],
              message: 'src/rules uses nothing from the app, and no React.',
            },
          ],
        },
      ],
    },
  },
  // The rules are reached only through their public interface, @/rules
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/rules/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*'], message: 'Use the @/ alias for anything outside this folder.' },
            { group: ['@/rules/*'], message: "Import from '@/rules', its public interface." },
          ],
        },
      ],
    },
  },
  // Last, so it wins: layout is Prettier's job, and no lint rule may argue with it
  prettier,
]);
