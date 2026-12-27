/** Frame-budget governor scaffold. Mirrors the live GLX-PERF-GOVERNOR-394 idea:
 * track smoothed frame time and expose a budget later modules must respect.
 * It does not change textures. */
export class PerfGovernor {
  emaMs = 16.7;
  fps = 60;
  tier: "high" | "mid" | "low" = "high";
  private start = 0;

  beginFrame(now: number): void {
    this.start = now;
  }

  endFrame(now: number): void {
    const ms = Math.max(0.1, now - this.start);
    this.emaMs = this.emaMs * 0.9 + ms * 0.1;
    this.fps = 1000 / this.emaMs;
    if (this.emaMs > 28) this.tier = "low";
    else if (this.emaMs > 20) this.tier = "mid";
    else this.tier = "high";
  }

  /** Max milliseconds of chunk/mesh work allowed on the main thread this frame. */
  mainThreadBudgetMs(): number {
    if (this.tier === "low") return 2;
    if (this.tier === "mid") return 4;
    return 6;
  }
}
