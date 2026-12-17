import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://juegosdle.app',
  integrations: [react()],
  vite: {
    plugins: [
      tailwindcss(),
      {
        // `astro build` levanta un servidor Vite temporal (sync) en modo production que pre-optimiza
        // react/jsx-dev-runtime con NODE_ENV=production (jsxDEV = undefined). Si comparte la caché con
        // `astro dev`, la sobrescribe y las islas React del dev server fallan con "jsxDEV is not a function".
        name: 'separar-cache-build',
        config: (_, { mode }) => (mode === 'production' ? { cacheDir: 'node_modules/.vite-build' } : undefined),
      },
    ],
    server: {
      fs: {
        // Permite importar catálogos JSON directamente desde carpetas hermanas (../Simidle, ../3B, ../Medicdle, etc.)
        allow: ['..'],
      },
    },
  },
});
