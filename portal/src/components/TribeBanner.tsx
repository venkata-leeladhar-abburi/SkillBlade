import { Img } from "@/components/Img";
import type { Tribe } from "@/lib/types";

/** The tribe's war flag. Rendered from cloth, thread and brass in design-system/tools/tribe-flags (run render.mjs to change it). */
export function TribeBanner({ t }: { t: Tribe }) {
  return <Img className="tb-flag" src={`/tribes/page/flag-${t.id}.webp`} width={720} height={1068} alt={`${t.name} war flag: embroidered ${t.animal.toLowerCase()} crest on ${t.colour.toLowerCase()} cloth`} />;
}
