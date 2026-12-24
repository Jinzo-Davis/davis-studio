import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// App nằm ở /ds-file; Studio giữ nguyên ở gốc (cong-cu/chep-studio.mjs chép vào dist).
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/ds-file/',
  build: { outDir: fileURLToPath(new URL('../dist/ds-file', import.meta.url)), emptyOutDir: true },
});
