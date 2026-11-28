import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const preloadLatinVariableFont = () => ({
  name: 'preload-latin-variable-font',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      if (!ctx?.bundle) return html;
      const fontAsset = Object.keys(ctx.bundle).find(
        (key) => key.includes('plus-jakarta-sans-latin-wght-normal') && key.endsWith('.woff2')
      );
      if (!fontAsset) return html;
      const tag = `    <link rel="preload" as="font" type="font/woff2" href="/${fontAsset}" crossorigin />\n`;
      return html.replace('</head>', `${tag}  </head>`);
    },
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), preloadLatinVariableFont()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      }
    }
  }
})
