import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// ponytail: Vite proxy keeps /api same-origin in dev so backend needs zero CORS edits
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget = env.VITE_API_TARGET || 'http://localhost:5147';

  return {
    plugins: [react()],
    resolve: {
      preserveSymlinks: true,
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
