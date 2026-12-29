import { cp } from 'node:fs/promises';
import { defineConfig } from 'vite';

// models, sounds and pictures are fetched by name while playing, so they are copied as they are
const files = {
  name: 'game-files',
  apply: 'build',
  async closeBundle() {
    await cp('_headers', 'dist/_headers');
    for (const dir of ['models', 'sounds', 'assets']) await cp(dir, `dist/${dir}`, { recursive: true });
  },
};

export default defineConfig({
  base: './', // works at the root of a site and in a folder, as on GitHub Pages
  publicDir: false,
  resolve: { alias: [{ find: /^\.\/three\.min\.js$/, replacement: 'three' }] },
  build: {
    target: 'es2022',
    assetsDir: 'code',
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: ['index.html', 'stats.html'] },
  },
  plugins: [files],
});
