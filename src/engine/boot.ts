import { createRenderer } from "./renderer";
import { createScene } from "./scene";
import { createCamera } from "./camera";
import { bindInput } from "./input";
import { PerfGovernor } from "./perfGovernor";
import { ChunkWorkerPool } from "../workers/chunkPool";
import { createTerrainStub } from "../world/terrain";
import { mountHud } from "../ui/hud";
import { createAudioGate } from "../audio/ambience";

export function boot(root: HTMLDivElement | null): void {
  if (!root) throw new Error("Missing #app");
  const renderer = createRenderer(root);
  const scene = createScene();
  const camera = createCamera();
  const input = bindInput(renderer.domElement);
  const governor = new PerfGovernor();
  const pool = new ChunkWorkerPool();
  const terrain = createTerrainStub();
  const hud = mountHud(root);
  const audio = createAudioGate();

  scene.add(terrain);
  hud.setStatus("Scaffold ready. Active game modules are not migrated yet.");
  void pool;

  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    governor.beginFrame(now);
    input.update(camera, dt);
    renderer.render(scene, camera);
    governor.endFrame(now);
    hud.setFps(governor.fps);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  window.addEventListener("beforeunload", () => {
    pool.dispose();
    audio.dispose();
  });
}
