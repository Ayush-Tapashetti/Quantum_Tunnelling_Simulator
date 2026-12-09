import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { offlineShell } from './vite/swPlugin.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShell()],
  server: { port: Number(process.env.VITE_DEV_PORT ?? 5173) },
  build: { target: 'es2022', sourcemap: true },
});
