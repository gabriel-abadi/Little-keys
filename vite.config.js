import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the built files work both on GitHub Pages (/Little-keys/) and inside the Android app.
export default defineConfig({
  plugins: [react()],
  base: './',
});
