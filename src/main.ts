// Glencraft 2 entry. The playable game stays in ordered classic scripts under src/modules,
// loaded by game.html in the original boot order. This module only records the clean build
// and keeps the scaffold worker pool available without starting a second renderer.
import { ChunkWorkerPool } from "./workers/chunkPool";

declare global {
  interface Window {
    __glencraft2?: {
      build: string;
      workers: number;
      pool?: ChunkWorkerPool;
    };
  }
}

const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2;
window.__glencraft2 = {
  build: "glencraft-2",
  workers: Math.max(1, Math.min(7, cores - 1)),
};

export {};
