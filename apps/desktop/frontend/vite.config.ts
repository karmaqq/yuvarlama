/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          VITE AYARLARI                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* ─────────────────── defineConfig ─────────────────── */
export default defineConfig({
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: '127.0.0.1',
  },
  plugins: [react()],
});
