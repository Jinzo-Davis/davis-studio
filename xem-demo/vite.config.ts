import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Trang Xem demo của Studio: một file xem.js tên cố định, Studio tải khi khách mở mục này.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/xem-demo/',
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL('../dist/xem-demo', import.meta.url)), emptyOutDir: true,
    rollupOptions: { input: fileURLToPath(new URL('./xem.ts', import.meta.url)), preserveEntrySignatures: 'exports-only', output: { entryFileNames: 'xem.js' } },
  },
});
