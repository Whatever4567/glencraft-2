import * as THREE from "three";

export interface InputState {
  update(camera: THREE.PerspectiveCamera, dt: number): void;
}

export function bindInput(target: HTMLElement): InputState {
  const keys = new Set<string>();
  window.addEventListener("keydown", (e) => keys.add(e.code));
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  let yaw = 0;
  let dragging = false;
  let lastX = 0;
  target.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.005;
    lastX = e.clientX;
  });
  return {
    update(camera, dt) {
      const speed = 12;
      const forward = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0);
      const strafe = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
      camera.position.x += (Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * speed * dt;
      camera.position.z += (Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * speed * dt;
      camera.rotation.set(0, yaw, 0);
    }
  };
}
