import type { Metadata } from "next";
import { cardData } from "@/lib/performance";
import { ME } from "@/lib/data";
import { rankOf } from "@/lib/rank";
import { Locker } from "./Locker";
import "./settings.css";

export const metadata: Metadata = { title: "Settings" };

export default function Settings() {
  const d = cardData(ME, true);
  return (
    <Locker card={{ kind: d.kind, playerId: d.playerId, rank: d.rank, rankKey: rankOf(ME).key, roman: d.roman, tier: d.tier, xp: d.xp, zp: d.zp, overall: d.overall }} />
  );
}
