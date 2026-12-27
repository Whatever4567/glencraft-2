/** Gated ambience and mob audio. Calls only play when a matching living mob is nearby. */
export function createAudioGate(): { dispose(): void } {
  return { dispose() {} };
}
