export interface Hud {
  setStatus(text: string): void;
  setFps(fps: number): void;
}

export function mountHud(root: HTMLElement): Hud {
  const el = document.createElement("div");
  el.id = "hud";
  el.style.cssText = "position:fixed;left:8px;top:8px;color:#fff;font:14px sans-serif;text-shadow:0 1px 2px #000;pointer-events:none";
  root.appendChild(el);
  let status = "";
  let fps = 0;
  const paint = () => { el.textContent = status + "  " + fps.toFixed(0) + " fps"; };
  paint();
  return {
    setStatus(text) { status = text; paint(); },
    setFps(value) { fps = value; paint(); }
  };
}
