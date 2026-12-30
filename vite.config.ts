import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/conditional-form/' : '/',
  root: 'examples',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
}));
