import { defineConfig, loadEnv } from 'vite';

// Adds the canonical address once the public site address is known.
const siteAddress = (url) => ({
  name: 'site-address',
  transformIndexHtml: { order: 'post', handler: () => (url ? [
    { tag: 'link', attrs: { rel: 'canonical', href: `${url}/` }, injectTo: 'head' },
    { tag: 'meta', attrs: { property: 'og:url', content: `${url}/` }, injectTo: 'head' },
  ] : []) },
});

export default defineConfig(({ mode }) => ({
  plugins: [siteAddress((loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL || '').replace(/\/+$/, ''))],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
  optimizeDeps: { include: ['three', 'three/addons/utils/BufferGeometryUtils.js', 'gsap'] },
  server: { port: 5227, strictPort: true },
  preview: { port: 5228, strictPort: true },
}));
