import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend yalnızca 127.0.0.1'de dinler; tarayıcı istekleri Vite üzerinden proxy'lenir.
const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: apiProxy,
  },
  preview: {
    port: 4173,
    host: true,
    proxy: apiProxy,
  },
});
