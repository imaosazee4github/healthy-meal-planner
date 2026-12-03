
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const resolvePage = (path) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: 'src',
  publicDir: 'public',

  server: {
    port: 5173,
    open: true,
  },

  build: {
    outDir: '../dist',
    emptyOutDir: true,

    rolldownOptions: {
      input: {
        main: resolvePage('./src/index.html'),
        recipe: resolvePage('./src/recipe/index.html'),
        planner: resolvePage('./src/planner/index.html'),
        favourites: resolvePage('./src/favourites/index.html'),
        shopping: resolvePage('./src/shopping/index.html'),
        nutrition: resolvePage('./src/nutrition/index.html'),
      },
    },
  },
});
