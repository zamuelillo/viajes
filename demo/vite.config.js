// `npm run build:demo` genera demo-dist/index.html: la app real en un solo archivo, sin servidor.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const singleFile = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const files = Object.values(bundle);
    const js = files.find((f) => f.type === 'chunk').code.replaceAll('</script', '<\\/script');
    const css = files.find((f) => f.fileName.endsWith('.css')).source;
    const html = files.find((f) => f.fileName.endsWith('.html')).source
      .replace(/\s*<(script|link)\b[^>]*(src|href)="[^"]*"[^>]*>(<\/script>)?/g, '')
      .replace('</head>', () => `<style>${css}</style></head>`)
      .replace('</body>', () => `<script type="module">${js}</script></body>`);
    mkdirSync('demo-dist', { recursive: true });
    writeFileSync('demo-dist/index.html', html);
    for (const name of Object.keys(bundle)) delete bundle[name];
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), singleFile],
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    chunkSizeWarningLimit: 5000,
    rolldownOptions: { input: 'demo/index.html', output: { codeSplitting: false } },
  },
});
