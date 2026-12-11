let ctx: AudioContext | null = null;

/** A short, soft two-note chime made with Web Audio (no audio files to download). */
export function playChime(kind: "open" | "sparkle" = "open") {
  if (typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    const notes = kind === "open" ? [659.25, 987.77] : [1318.5, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      const start = ctx!.currentTime + i * 0.09;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.65);
    });
  } catch {
    // Audio unavailable: stay silent.
  }
}
