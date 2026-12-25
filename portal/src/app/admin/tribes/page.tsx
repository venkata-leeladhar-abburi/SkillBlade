import type { Metadata } from "next";
import { PageHead, Panel, PanelHead, SampleTag } from "@/components/ui";
import { APPLICATIONS } from "@/lib/admin-data";
import { PLAYERS, TRIBES } from "@/lib/data";
import { Applications } from "./Applications";

export const metadata: Metadata = { title: "Tribes · Admin" };

const ROLES = ["Coach", "Tribe Leader", "Elite Four 1", "Elite Four 2", "Elite Four 3", "Elite Four 4"];

export default function AdminTribes() {
  const names = Object.fromEntries(PLAYERS.map((p) => [p.id, p.tag]));
  const tribes = Object.fromEntries(TRIBES.map((t) => [t.id, t.name]));
  return (
    <>
      <PageHead title="Tribes" lede="Founding selection for Season 5: review applications, run trials 29–31 December, then set each tribe's Coach, Leader and Elite Four." action={<SampleTag />} />
      <div className="grid gap-6">
        <Panel aria-labelledby="apps-h">
          <PanelHead glyph="tribe" id="apps-h" title="Applications" sub={`${APPLICATIONS.length} received · 6 spots per tribe`} />
          <Applications apps={APPLICATIONS} names={names} tribes={tribes} />
        </Panel>
        <div className="grid gap-6 lg:grid-cols-2">
          {TRIBES.map((t) => (
            <Panel key={t.id} aria-labelledby={`r-${t.id}`}>
              <PanelHead glyph="crown" tone={t.metal === "green" ? "green" : "gold"} id={`r-${t.id}`} title={t.name} sub="Roles · not set yet" />
              <div className="grid gap-3 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <div key={r} className="field">
                    <label htmlFor={`${t.id}-${r}`}>{r}</label>
                    <select id={`${t.id}-${r}`} className="inp" defaultValue="">
                      <option value="">To be selected</option>
                      {PLAYERS.filter((p) => p.role === "player").map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.tag}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </>
  );
}
