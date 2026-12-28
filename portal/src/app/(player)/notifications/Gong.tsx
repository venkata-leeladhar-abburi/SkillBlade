"use client";

import { Img } from "@/components/Img";
import { useRef } from "react";

let ac: AudioContext | null = null;

/** The sound of a bronze gong, made on the spot: a soft strike, then the low tones ring on while the high ones die away. */
function ring() {
  try {
    ac ??= new AudioContext();
    void ac.resume();
    const t = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = 0.26;
    out.connect(ac.destination);
    const tones: [number, number, number][] = [
      [1, 0.9, 5.2],
      [1.49, 0.45, 4.2],
      [2.02, 0.5, 3.4],
      [2.74, 0.32, 2.5],
      [3.46, 0.22, 1.8],
      [4.58, 0.14, 1.2],
      [6.1, 0.08, 0.7],
    ];
    for (const [ratio, loud, long] of tones) {
      for (const off of [-0.35, 0.35]) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.frequency.setValueAtTime(98 * ratio * 1.012 + off, t);
        o.frequency.exponentialRampToValueAtTime(98 * ratio + off, t + 0.4);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(loud * 0.3, t + 0.012 + 0.05 / ratio);
        g.gain.exponentialRampToValueAtTime(0.0001, t + long);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + long + 0.05);
      }
    }
  } catch {
    // no sound on this device: the gong still moves
  }
}

/** The gong clock can be struck: it shivers, the rings run out into the page, and it sounds. */
export function Gong({ src }: { src: string }) {
  const box = useRef<HTMLDivElement>(null);
  const off = useRef<ReturnType<typeof setTimeout>>(undefined);
  function strike() {
    const el = box.current;
    if (!el) return;
    ring();
    clearTimeout(off.current);
    el.removeAttribute("data-hit");
    void el.offsetWidth; // start the movement again when it is struck twice
    el.setAttribute("data-hit", "");
    off.current = setTimeout(() => el.removeAttribute("data-hit"), 2600);
  }
  return (
    <div className="nb-art" ref={box}>
      <Img src={src} alt="" width={2000} height={1250} fetchPriority="high" />
      <Img className="nb-disc" src={src} alt="" width={2000} height={1250} />
      <button type="button" className="nb-gong" onClick={strike} aria-label="Strike the gong">
        <i />
        <i />
        <i />
      </button>
    </div>
  );
}
