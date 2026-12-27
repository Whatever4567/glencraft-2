import type { ChunkMesh, ChunkRequest, ChunkWorkerOut } from "./chunkProtocol";

/** Pool sized to the phone's cores, leaving one core for the main thread. */
export class ChunkWorkerPool {
  readonly size: number;
  private workers: Worker[] = [];
  private idle: Worker[] = [];
  private queue: Array<{ job: ChunkRequest; resolve: (mesh: ChunkMesh) => void }> = [];
  private pending = new Map<number, { worker: Worker; resolve: (mesh: ChunkMesh) => void }>();
  private nextId = 1;

  constructor(cores = navigator.hardwareConcurrency || 4) {
    this.size = Math.max(1, Math.min(7, cores - 1));
    for (let i = 0; i < this.size; i++) {
      const worker = new Worker(new URL("./chunkMesher.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<ChunkWorkerOut>) => this.onBuilt(worker, event.data);
      this.workers.push(worker);
      this.idle.push(worker);
    }
  }

  build(cx: number, cz: number, seed: number): Promise<ChunkMesh> {
    const job: ChunkRequest = { id: this.nextId++, cx, cz, seed };
    return new Promise((resolve) => {
      this.queue.push({ job, resolve });
      this.pump();
    });
  }

  dispose(): void {
    for (const worker of this.workers) worker.terminate();
    this.workers = [];
    this.idle = [];
    this.queue = [];
    this.pending.clear();
  }

  private pump(): void {
    while (this.idle.length && this.queue.length) {
      const worker = this.idle.pop();
      const next = this.queue.shift();
      if (!worker || !next) return;
      this.pending.set(next.job.id, { worker, resolve: next.resolve });
      worker.postMessage({ type: "build", job: next.job });
    }
  }

  private onBuilt(worker: Worker, data: ChunkWorkerOut): void {
    if (data.type !== "built") return;
    const pending = this.pending.get(data.mesh.id);
    this.pending.delete(data.mesh.id);
    this.idle.push(worker);
    pending?.resolve(data.mesh);
    this.pump();
  }
}
