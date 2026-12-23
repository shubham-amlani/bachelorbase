import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'pg-portal-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html
            .replace(/<title>.*<\/title>/i, '<title>BachelorBase | PG Partner Portal</title>')
            .replace('/src/main.jsx', '/src/main-pg.jsx');
        },
      },
    },
  ],
  build: {
    outDir: 'dist-pg',
    emptyOutDir: true,
  },
  server: {
    port: 5175,
  },
});
