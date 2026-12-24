import { defineConfig, loadEnv } from 'vite';

// Adds the canonical address once the public site address is known.
const siteAddress = (url) => ({
  name: 'site-address',
  transformIndexHtml: { order: 'post', handler: () => (url ? [
    { tag: 'link', attrs: { rel: 'canonical', href: `${url}/` }, injectTo: 'head' },
    { tag: 'meta', attrs: { property: 'og:url', content: `${url}/` }, injectTo: 'head' },
  ] : []) },
});

// Says in the build log whether wishes will be saved, because the site still works without a sheet and the gap is easy to miss.
const sheetCheck = (endpoint) => ({
  name: 'sheet-check', apply: 'build',
  buildStart() {
    if (!endpoint) this.warn('VITE_SHEETS_ENDPOINT is empty: wishes will NOT be saved to the Google Sheet. See docs/GOOGLE-SHEETS-SETUP.md');
    else if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(endpoint)) this.warn('VITE_SHEETS_ENDPOINT should be the web app URL: it starts with https://script.google.com/ and ends in /exec');
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Netlify provides the site's address as URL, so it only needs setting by hand elsewhere.
  const site = (env.VITE_SITE_URL || (process.env.NETLIFY && process.env.URL) || '').trim().replace(/\/+$/, '');
  process.env.VITE_SITE_URL = site;
  return {
    plugins: [siteAddress(site), sheetCheck((env.VITE_SHEETS_ENDPOINT || '').trim())],
    build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
    optimizeDeps: { include: ['three', 'three/addons/utils/BufferGeometryUtils.js', 'gsap'] },
    server: { port: 5227, strictPort: true },
    preview: { port: 5228, strictPort: true },
  };
});
