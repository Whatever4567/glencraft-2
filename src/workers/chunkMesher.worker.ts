import type { ChunkMesh, ChunkRequest, ChunkWorkerIn, ChunkWorkerOut } from "./chunkProtocol";

/** Off-main-thread chunk generation + meshing.
 * This scaffold builds a flat placeholder mesh so the worker pool can be tested.
 * The real Firmament sampler and block mesher move here from Grook's final game.html.
 * Texture images are not generated or downgraded here. */

function buildPlaceholder(job: ChunkRequest): ChunkMesh {
  const size = 16;
  const positions = new Float32Array([
    0, 0, 0,
    size, 0, 0,
    size, 0, size,
    0, 0, size
  ]);
  const normals = new Float32Array([
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const indices = new Uint32Array([0, 1, 2, 0, 2, 3]);
  return { id: job.id, cx: job.cx, cz: job.cz, positions, normals, uvs, indices };
}

self.onmessage = (event: MessageEvent<ChunkWorkerIn>) => {
  if (event.data.type !== "build") return;
  const mesh = buildPlaceholder(event.data.job);
  const out: ChunkWorkerOut = { type: "built", mesh };
  self.postMessage(out, { transfer: [mesh.positions.buffer, mesh.normals.buffer, mesh.uvs.buffer, mesh.indices.buffer] });
};
