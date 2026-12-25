import type { Metadata } from "next";
import { Medal, PageHead, Panel, PanelHead } from "@/components/ui";
import { SB_W100 } from "@/lib/rank";
import type { Glyph } from "@/lib/types";

export const metadata: Metadata = { title: "SB-W100 guide" };

const GLYPH: Record<string, Glyph> = { brief: "brief", ia: "board", visual: "gem", ux: "user", content: "scroll", technical: "code", polish: "medal" };

const STEP_TEXT = [
  { pct: "0%", text: "Missing or does not work." },
  { pct: "25%", text: "Attempted, with big gaps." },
  { pct: "50%", text: "Works, but plain or uneven." },
  { pct: "75%", text: "Solid. A few small issues." },
  { pct: "100%", text: "Hard to improve within the time limit." },
];

export default function Rubric() {
  return (
    <>
      <PageHead title="SB-W100 guide" lede="One sheet for every web hand-in, for both skills. Seven parts add up to 100. Judge the work against its time limit: a 30-minute duel is not a one-week project." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel aria-labelledby="parts-h">
          <PanelHead glyph="judge" tone="gold" id="parts-h" title="The seven parts" sub="Weights add to 100" />
          <div className="rubric" aria-hidden="true">
            {SB_W100.map((c) => (
              <i key={c.key} style={{ ["--w" as string]: c.weight }} />
            ))}
          </div>
          <ul className="grid gap-2">
            {SB_W100.map((c) => (
              <li key={c.key} className="flex items-center gap-4 border border-[var(--rule2)] bg-[var(--sunk)] px-4 py-3">
                <Medal glyph={GLYPH[c.key] ?? "target"} tone="steel" size="sm" />
                <span className="min-w-0 flex-1">
                  <b className="block font-[family-name:var(--font-display)] text-[20px] font-extrabold uppercase leading-none">{c.label}</b>
                  <span className="text-[14px] text-[var(--fg2)]">{c.asks}</span>
                </span>
                <b className="font-[family-name:var(--font-display)] text-[30px] font-extrabold leading-none text-[var(--gold-ink)] num">{c.weight}</b>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid content-start gap-6">
          <Panel aria-labelledby="stepg-h">
            <PanelHead glyph="target" id="stepg-h" title="The five steps" />
            <dl className="grid gap-2">
              {STEP_TEXT.map((s) => (
                <div key={s.pct} className="flex gap-3">
                  <dt className="w-12 flex-none font-[family-name:var(--font-label)] text-[13px] font-bold text-[var(--gold-ink)] num">{s.pct}</dt>
                  <dd className="text-[14px] text-[var(--fg2)]">{s.text}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel aria-labelledby="fair-h">
            <PanelHead glyph="shield" tone="steel" id="fair-h" title="Fair judging" />
            <ul className="grid gap-2 text-[14px] text-[var(--fg2)]">
              <li>Score what was handed in, not what was promised in the note.</li>
              <li>Duel entries are A and B. Don&apos;t try to find out who made them.</li>
              <li>Penalties need a reason the player can see.</li>
              <li>Feedback names a real screen or line, and one change that would help most.</li>
              <li>Publish within 48 hours of hand-in.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
