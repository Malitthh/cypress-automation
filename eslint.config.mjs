import js from '@eslint/js';
import cypress from 'eslint-plugin-cypress';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';
import commentSize from './eslint-rules/comment-size.mjs';

export default tseslint.config(
  { ignores: ['cypress/reports/'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    ...cypress.configs.recommended,
    files: ['cypress/**/*.ts'],
    rules: {
      ...cypress.configs.recommended.rules,
      'cypress/no-force': 'error',
      'cypress/no-pause': 'error',
      'cypress/no-xpath': 'error',
      // Cypress adds custom commands through `declare global { namespace Cypress }`.
      '@typescript-eslint/no-namespace': 'off'
    }
  },
  prettier,
  {
    // Last, because eslint-config-prettier switches max-len off.
    plugins: { local: { rules: { 'comment-size': commentSize } } },
    rules: {
      'local/comment-size': 'error',
      'max-len': ['error', { code: 120, ignoreUrls: true }],
      'no-warning-comments': ['error', { location: 'anywhere' }],
      'no-console': 'error',
      'no-restricted-properties': [
        'error',
        { object: 'it', property: 'only', message: 'Other tests would be skipped without anybody noticing.' },
        { object: 'describe', property: 'only', message: 'Other tests would be skipped without anybody noticing.' }
      ]
    }
  }
);
