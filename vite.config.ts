import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          dedication: path.resolve(__dirname, 'dedication/index.html'),
          listen: path.resolve(__dirname, 'listen/index.html'),
        },
      },
    },
  };
});
