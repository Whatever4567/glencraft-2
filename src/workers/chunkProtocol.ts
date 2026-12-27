export interface ChunkRequest {
  id: number;
  cx: number;
  cz: number;
  seed: number;
}

export interface ChunkMesh {
  id: number;
  cx: number;
  cz: number;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

export type ChunkWorkerIn = { type: "build"; job: ChunkRequest };
export type ChunkWorkerOut = { type: "built"; mesh: ChunkMesh };
