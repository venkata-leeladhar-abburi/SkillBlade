import { Img } from "@/components/Img";
/** The sample project itself, built for real: the Menu item card from the Brew & Bloom mission.
 *  Sizes are in container units, so the same card fills a phone or a laptop screen at any scale.
 *  design-system/tools/results/screens/card.html is the same design at 3x, used on the devices in the pictures. */
export function MenuCard({ wide, fixed, count, setCount }: { wide?: boolean; fixed?: boolean; count: number; setCount?: (n: number) => void }) {
  const Btn = setCount ? "button" : "span";
  const press = (d: number) => (setCount ? { type: "button" as const, onClick: () => setCount(Math.min(9, Math.max(0, count + d))), "aria-label": d > 0 ? "Add one filter coffee" : "Remove one filter coffee" } : {});
  return (
    <div className="mc" data-wide={wide || undefined} data-fixed={fixed || undefined}>
      <div className="mc-in">
        <div className="mc-top">
          <span className="mc-brand">Brew &amp; Bloom</span>
          <span className="mc-bag">{count}</span>
        </div>
        <div className="mc-card">
          <div className="mc-ph">
            <Img src="/results/coffee.webp" alt="" />
            <span className="mc-veg" />
          </div>
          <div className="mc-body">
            <span className="mc-name">Filter coffee</span>
            <span className="mc-line">Strong decoction, hot milk, poured high for the froth.</span>
            <div className="mc-row">
              <b>₹60</b>
              <span className="mc-add">
                <Btn {...press(-1)}>−</Btn>
                <em>{count}</em>
                <Btn {...press(1)} className="mc-plus">+</Btn>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
