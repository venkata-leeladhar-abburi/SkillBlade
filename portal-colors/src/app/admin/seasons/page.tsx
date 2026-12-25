import type { Metadata } from "next";
import { Chip, Icon, Note, PageHead, Panel, PanelHead, SampleTag } from "@/components/ui";
import { IMPORT_PREVIEW, PLATFORM } from "@/lib/admin-data";
import { fmt } from "@/lib/rank";

export const metadata: Metadata = { title: "Seasons · Admin" };

export default function AdminSeasons() {
  const bad = IMPORT_PREVIEW.filter((r) => !r.ok).length;
  return (
    <>
      <PageHead title="Seasons" lede="Season 5 runs 1 January to 31 March 2027. XP, ZP and results from Seasons 1–4 carry over." action={<SampleTag />} />
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Panel aria-labelledby="s5-h">
          <PanelHead glyph="cal" tone="gold" id="s5-h" title="Season 5" sub="Starts 1 Jan 2027" />
          <div className="field">
            <label htmlFor="s-start">Start</label>
            <input id="s-start" className="inp num" type="date" defaultValue="2027-01-01" />
          </div>
          <div className="field">
            <label htmlFor="s-end">End</label>
            <input id="s-end" className="inp num" type="date" defaultValue="2027-03-31" />
          </div>
          <Note>Season boards reset on the start date. All-time XP and ZP never reset.</Note>
        </Panel>
        <Panel aria-labelledby="imp-h">
          <PanelHead glyph="scroll" id="imp-h" title="Import Seasons 1–4" sub={`${fmt(PLATFORM.imported)} players imported so far`} />
          <label className="drop">
            <Icon name="upload" size="lg" />
            <span>
              <b className="text-[var(--fg)]">Drop a CSV</b> or choose a file
            </span>
            <span className="text-[13px] text-[var(--fg3)]">Columns: Player ID, player name, XP, ZP, missions, S-rank missions</span>
            <input type="file" accept=".csv,text/csv" className="sr" />
          </label>
          <div className="tbl-wrap">
            <table className="tbl">
              <caption className="sr">Import preview</caption>
              <thead>
                <tr>
                  <th>Player</th>
                  <th className="r">XP</th>
                  <th className="r">ZP</th>
                  <th className="r">Missions</th>
                  <th>Check</th>
                </tr>
              </thead>
              <tbody>
                {IMPORT_PREVIEW.map((r) => (
                  <tr key={r.playerId}>
                    <td>
                      <b className="block">{r.tag}</b>
                      <span className="meta num whitespace-nowrap">{r.playerId}</span>
                    </td>
                    <td className="r z">{fmt(r.xp)}</td>
                    <td className="r z">{fmt(r.zp)}</td>
                    <td className="r z">{r.missions}</td>
                    <td>{r.ok ? <Chip tone="green">OK</Chip> : <span className="block min-w-[200px] text-[13px] text-[var(--ember-ink)]">{r.note}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="foot">
            <span className="meta">{bad === 1 ? "1 row needs" : `${bad} rows need`} fixing before import</span>
            <button type="button" className="btn" disabled>
              Import {IMPORT_PREVIEW.length - bad} rows
            </button>
          </div>
        </Panel>
      </div>
    </>
  );
}
