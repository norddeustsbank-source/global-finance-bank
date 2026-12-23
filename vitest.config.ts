import { defineConfig } from 'vitest/config';

export default defineConfig({
  css: {
    postcss: {
      plugins: [],
    },
  },
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      exclude: [
        'src/**/*.test.ts',
        'src/test-utils.ts',
        'src/main.tsx',
        'src/App.tsx',
        'src/pages/**',
        'src/contexts/**',
        'src/store/**',
        'src/api/**',
        'src/utils/apiClient.ts',
        'src/utils/localStorage.ts',
        'src/config/**',
      ],
    },
    globals: true,
    include: ['src/**/*.test.ts'],
    exclude: ['node_modules', 'dist', '.git'],
  },
});