import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/exams/',
  plugins: [react()],
  resolve: {
    alias: [
      // The version for the processor. It works on every device and weighs half.
      { find: /^onnxruntime-web(\/webgpu)?$/, replacement: 'onnxruntime-web/wasm' },
    ],
  },
  optimizeDeps: { exclude: ['@electric-sql/pglite', '@electric-sql/pglite-pgvector'] },
  worker: { format: 'es' },
  build: { outDir: 'dist/exams', target: 'es2022', chunkSizeWarningLimit: 1500 },
  server: { fs: { allow: ['..'] } },
});
