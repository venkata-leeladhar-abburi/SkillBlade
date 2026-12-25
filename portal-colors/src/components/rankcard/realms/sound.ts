/** Small synthesised sounds, so there is nothing to download. Off until the player turns it on. */
export function soundscape() {
  let ac: AudioContext | null = null;
  let out: GainNode;
  let bed: { stop: () => void } | null = null;
  let noise: AudioBuffer;
  const boot = () => {
    if (ac) return ac;
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = 0.5;
    out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  };
  const tone = (f: number, len: number, gain: number, type: OscillatorType = "sine", at = 0, to = f) => {
    const a = ac!;
    const o = a.createOscillator();
    const g = a.createGain();
    const t = a.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  const air = (f: number, q: number, gain: number, sway: number) => {
    const a = ac!;
    const s = a.createBufferSource();
    const b = a.createBiquadFilter();
    const g = a.createGain();
    const l = a.createOscillator();
    const lg = a.createGain();
    s.buffer = noise;
    s.loop = true;
    b.type = "bandpass";
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(0, a.currentTime);
    g.gain.linearRampToValueAtTime(gain, a.currentTime + 1.6);
    l.frequency.value = 0.13;
    lg.gain.value = sway;
    l.connect(lg).connect(b.frequency);
    s.connect(b).connect(g).connect(out);
    s.start();
    l.start();
    return () => {
      g.gain.cancelScheduledValues(a.currentTime);
      g.gain.setTargetAtTime(0, a.currentTime, 0.3);
      setTimeout(() => (s.stop(), l.stop()), 1400);
    };
  };
  return {
    place(key: string | null) {
      bed?.stop();
      bed = null;
      if (!key) return;
      boot();
      void ac!.resume();
      const parts = key === "forge" ? [air(110, 0.7, 0.55, 40), air(2400, 3, 0.018, 900)] : key === "sky" ? [air(620, 0.6, 0.16, 320), air(1500, 1.2, 0.03, 600)] : key === "court" ? [air(420, 0.8, 0.07, 160)] : [air(340, 0.8, 0.13, 190)];
      bed = { stop: () => parts.forEach((f) => f()) };
    },
    play(n: string) {
      if (!ac || !bed) return;
      if (n === "strike") {
        [523, 1187, 1879, 2741, 3920].forEach((f, i) => tone(f, 1.6 - i * 0.22, 0.16 / (i + 1), "triangle"));
        tone(92, 0.5, 0.7, "sine", 0, 38);
      }
      if (n === "gate") [659, 988].forEach((f, i) => tone(f, 0.9, 0.08, "sine", i * 0.07));
      if (n === "rise") [196, 294, 392, 587].forEach((f, i) => tone(f, 3.2, 0.09, "sine", i * 0.16));
      if (n === "chime") [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 2.6, 0.06, "sine", i * 0.11));
    },
    close() {
      bed?.stop();
      setTimeout(() => void ac?.close(), 1600);
    },
  };
}
