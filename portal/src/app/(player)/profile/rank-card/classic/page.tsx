import type { Metadata } from "next";
import { CopyLink } from "@/components/CopyLink";
import { Switch } from "@/components/Motion";
import { RankCard } from "@/components/RankCard";
import { Button, Icon, PageHead, Panel, PanelHead, RankEmblem } from "@/components/ui";
import { ME, PLAYERS } from "@/lib/data";
import { fmt, rankOf } from "@/lib/rank";
import { zpText } from "@/lib/standings";

export const metadata: Metadata = { title: "Classic Rank Card" };

/** The earlier Rank Card, kept next to the new one until the founder picks. */

export default function ClassicRankCardPage() {
  const url = `skillblade.app/p/${ME.tag.toLowerCase().replaceAll(" ", "-")}`;
  const board = PLAYERS.filter((p) => p.role === "player").toSorted((a, b) => b.xp - a.xp);
  const at = board.findIndex((p) => p.id === ME.id);
  // Five places around the player, kept inside the board
  const from = Math.max(0, Math.min(at - 2, board.length - 5));
  const near = board.slice(from, from + 5).map((p, i) => ({ p, n: from + i + 1 }));

  return (
    <div className="rcp">
      <div className="rcp-card">
        <RankCard p={ME} />
      </div>

      <div className="rcp-side">
        <PageHead back={{ href: "/profile/rank-card", label: "New Rank Card" }} title="Classic card" lede="Your player identity and the evidence behind it. Share it instead of a list of claimed skills." />

        <Panel aria-labelledby="share-h" className="rcp-share">
          <PanelHead
            glyph="bolt"
            tone="gold"
            id="share-h"
            title="Share"
            sub="Public page and image"
            action={
              <span className="rcp-pub">
                <span className="meta">Public page</span>
                <Switch label="Public Rank Card page" defaultOn={ME.publicCard} onLabel="On" offLabel="Off" />
              </span>
            }
          />
          <div className="rcp-link">
            <CopyLink url={url} />
            <Button variant="ghost" disabled aria-describedby="png-soon">
              <Icon name="download" size="sm" />
              Download image
            </Button>
          </div>
          <p id="png-soon" className="rcp-help">
            When the public page is on, anyone with the link can see your card and public projects. Image download arrives with accounts.
          </p>
        </Panel>

        <Panel aria-labelledby="compact-h" className="rcp-compact">
          <PanelHead glyph="board" id="compact-h" title="Compact card" sub="How you appear on leaderboards" />
          <ol className="rcp-rows">
            {near.map(({ p, n }) => {
              const me = p.id === ME.id;
              return (
                <li key={p.id} className={me ? "me" : undefined} data-far={Math.abs(n - 1 - at) > 1 ? "" : undefined}>
                  <span className="n num">{n}</span>
                  <RankEmblem player={p} size={me ? 38 : 28} />
                  <span className="w">
                    <b>{p.tag}</b>
                    <span>{rankOf(p).name} · {p.college}</span>
                  </span>
                  <span className="v num">
                    <b>{fmt(p.xp)}</b> XP
                  </span>
                  <span className="v num">
                    <b>{zpText(p)}</b> ZP
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>

        <p className="rcp-note">
          <Icon name="info" size="sm" />
          <span>
            <b>“Evaluated”</b> means a Skillblade judge scored the work on SB-W100. It isn&apos;t a certification.
          </span>
        </p>
      </div>
    </div>
  );
}
