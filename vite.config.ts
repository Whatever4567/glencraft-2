import { defineConfig, type Plugin } from "vite";
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function copyClassicModules(): Plugin {
  return {
    name: "copy-classic-modules",
    closeBundle() {
      const from = resolve("src/modules");
      const to = resolve("dist/modules");
      mkdirSync(to, { recursive: true });
      cpSync(from, to, { recursive: true });
    },
  };
}

export default defineConfig({
  base: "./",
  worker: { format: "es" },
  plugins: [copyClassicModules()],
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        index: resolve("index.html"),
        game: resolve("game.html"),
      },
    },
  },
});
