import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@vacaverse/engine': path.resolve(__dirname, '../engine/src/index.ts'),
    },
  },
});
