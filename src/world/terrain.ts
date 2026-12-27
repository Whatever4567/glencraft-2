import * as THREE from "three";

/** Placeholder until the Firmament disc sampler is migrated. */
export function createTerrainStub(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(32, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color: 0x4f7a3a });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "terrain-stub";
  return mesh;
}
