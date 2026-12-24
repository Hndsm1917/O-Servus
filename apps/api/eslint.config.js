// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  { ignores: ['dist/**', 'src/database/db.generated.ts'] },
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended, tseslint.configs.stylistic],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // Nest DI relies on constructor parameter properties and empty module classes.
      '@typescript-eslint/parameter-properties': 'off',
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
]);
