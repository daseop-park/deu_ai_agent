import { fileURLToPath } from 'node:url';
import { defineConfig, searchForWorkspaceRoot } from 'vite';

const webRoot = fileURLToPath(new URL('.', import.meta.url));
// campus.json and demo_search.json live with the backend that builds and searches them.
const sharedData = fileURLToPath(new URL('../api/data', import.meta.url));

export default defineConfig(({ command }) => ({
  publicDir: false,
  esbuild: { jsx: 'automatic' },
  define: { 'process.env.NODE_ENV': JSON.stringify(command === 'build' ? 'production' : 'development') },
  server: {
    host: '127.0.0.1',
    proxy: { '/api': 'http://127.0.0.1:48732' },
    fs: { allow: [searchForWorkspaceRoot(webRoot), sharedData] },
  },
  // The existing Python server and the double-click demo both load this classic script.
  build: {
    outDir: 'assets',
    emptyOutDir: false,
    license: { fileName: 'app.LICENSE.md' },
    lib: { entry: 'src/main.jsx', formats: ['iife'], name: 'CampusSearch', fileName: () => 'app.js' },
  },
  plugins: [
    {
      name: 'campus-development-entry',
      apply: 'serve',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) =>
          html.replace(
            '<script src="assets/app.js" defer></script>',
            '<script type="module" src="/src/main.jsx"></script>',
          ),
      },
    },
  ],
}));
