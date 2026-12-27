import * as THREE from "three";

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87a0b8);
  scene.add(new THREE.HemisphereLight(0xddeeff, 0x3d4a32, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2d2, 1.4);
  sun.position.set(40, 80, 20);
  scene.add(sun);
  return scene;
}
