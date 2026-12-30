import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // The browser only talks to Vite, so the API needs no CORS headers.
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
    css: true, // styles.test.ts reads the real stylesheet
    setupFiles: './src/test-setup.ts',
    coverage: { include: ['src/**/*.{ts,tsx}'], exclude: ['src/test-setup.ts', 'src/**/*.test.*'] },
  },
});
