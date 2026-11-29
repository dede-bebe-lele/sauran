import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' — относительные пути: сайт работает и локально (server.mjs), и на GitHub Pages в подпапке репозитория
export default defineConfig({ plugins: [react()], base: './' });
