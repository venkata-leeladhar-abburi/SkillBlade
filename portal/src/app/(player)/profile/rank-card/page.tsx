import type { Metadata } from "next";
import { CopyLink } from "@/components/CopyLink";
import { Switch } from "@/components/Motion";
import { Experience } from "@/components/rankcard/Experience";
import { Button, Icon, Panel, PanelHead, RankEmblem } from "@/components/ui";
import { ME, PLAYERS, player } from "@/lib/data";
import { cardData } from "@/lib/performance";
import { fmt, rankOf } from "@/lib/rank";
import "./rank-card.css";
import "./realms.css";
import { zpText } from "@/lib/standings";

export const metadata: Metadata = { title: "Rank Card" };

export default function RankCardPage() {
  // The first card is the signed-in player. The other two let the founder review the other card types.
  const rider = player("p-cap-2");
  const elite = player("p-cap-3");
  const cards = [
    { d: cardData(ME, true), missions: ME.missions, sRank: ME.sRank },
    { d: cardData(rider), missions: rider.missions, sRank: rider.sRank },
    { d: cardData(elite), missions: elite.missions, sRank: elite.sRank },
  ];
  const url = `skillblade.app/p/${ME.tag.toLowerCase().replaceAll(" ", "-")}`;
  const board = PLAYERS.filter((p) => p.role === "player").toSorted((a, b) => b.xp - a.xp);
  const at = board.findIndex((p) => p.id === ME.id);
  const from = Math.max(0, Math.min(at - 2, board.length - 5));
  const near = board.slice(from, from + 5).map((p, i) => ({ p, n: from + i + 1 }));

  return (
    <Experience cards={cards}>
      <div className="rk-foot">
        <div className="rk-foot-l">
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
        <p>
          <Icon name="info" size="sm" />
          <span>
            <b>“Evaluated”</b> means a Skillblade judge scored the work on SB-W100. It isn&apos;t a certification.
          </span>
        </p>
        </div>

        <Panel aria-labelledby="compact-h" className="rcp-compact">
          <PanelHead glyph="board" id="compact-h" title="Around you" sub="Global XP board" />
          <ol className="rcp-rows">
            {near.map(({ p, n }) => {
              const me = p.id === ME.id;
              return (
                <li key={p.id} className={me ? "me" : undefined}>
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
      </div>
    </Experience>
  );
}
