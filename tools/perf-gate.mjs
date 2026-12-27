/** Placeholder speed gate.
 * Fails the build if the production bundle is missing.
 * The real phone timing pass (load time, post-spawn settle, running frame spikes)
 * gets wired here after the active game is migrated. It must not rewrite textures. */
import { existsSync, readdirSync } from "node:fs";

if (!existsSync("dist/index.html")) {
  console.error("perf-gate: dist/index.html missing. Run npm run build first.");
  process.exit(1);
}
const assets = existsSync("dist/assets") ? readdirSync("dist/assets") : [];
if (!assets.some((name) => name.endsWith(".js"))) {
  console.error("perf-gate: no JS bundle in dist/assets.");
  process.exit(1);
}
console.log("perf-gate: scaffold build present (" + assets.length + " asset files). Timing checks land after migration.");
