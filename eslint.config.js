import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import typescript from 'typescript-eslint';

export default typescript.config(
  { ignores: ['**/dist/', '**/node_modules/', 'web/public/', 'web/test-results/'] },
  js.configs.recommended,
  ...typescript.configs.strict,
  { rules: { '@typescript-eslint/no-non-null-assertion': 'off', 'no-undef': 'off' } },
  {
    files: ['web/src/**'],
    plugins: { 'react-hooks': hooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' },
  },
);
