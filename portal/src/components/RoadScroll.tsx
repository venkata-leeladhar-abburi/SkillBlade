"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** On narrow screens the road scrolls sideways; start it with "you are here" in view. */
export function RoadScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const now = box?.querySelector<HTMLElement>(".node.now");
    if (!box || !now || box.scrollWidth <= box.clientWidth) return;
    box.scrollLeft = now.offsetLeft - box.clientWidth / 2;
  }, []);
  return (
    <div ref={ref} className="road-scroll">
      {children}
    </div>
  );
}
