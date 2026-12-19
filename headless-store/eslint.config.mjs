import { defineConfig, globalIgnores } from 'eslint/config';
import next from '@next/eslint-plugin-next';

export default defineConfig([
  globalIgnores(['.next/**', '.vercel/**', 'out/**', 'build/**']),
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    extends: [next.configs['core-web-vitals']],
  },
]);
