import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://juegosdle.app',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    server: {
      fs: {
        // Permite importar catálogos JSON directamente desde carpetas hermanas (../Simidle, ../3B, ../Medicdle, etc.)
        allow: ['..'],
      },
    },
  },
});
