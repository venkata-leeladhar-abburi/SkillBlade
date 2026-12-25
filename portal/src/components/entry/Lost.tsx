"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ButtonLink, Icon, cx } from "@/components/ui";
import type { Clouds } from "./clouds";
import { Logo, Stage } from "./Stage";

/** 404. The city is behind the clouds. Sweep them away to find it. */
export function Lost() {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sky = useRef<Clouds | null>(null);
  const [found, setFound] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let gone = false;
    import("./clouds")
      .then(({ clouds }) => {
        if (gone || !cv.current) return;
        sky.current = clouds(cv.current, matchMedia("(prefers-reduced-motion: reduce)").matches, () => setFound(true));
      })
      .catch(() => {});
    return () => {
      gone = true;
      sky.current?.stop();
      sky.current = null;
    };
  }, []);

  // inside the app this page covers the sidebar, so the keyboard must not reach what is behind it
  useEffect(() => {
    const shut: Element[] = [];
    for (let el: Element | null = box.current; el && el !== document.body; el = el.parentElement) {
      for (const x of el.parentElement?.children ?? []) if (x !== el && !x.hasAttribute("inert") && !["SCRIPT", "STYLE"].includes(x.tagName)) shut.push(x);
    }
    shut.forEach((x) => x.setAttribute("inert", ""));
    return () => shut.forEach((x) => x.removeAttribute("inert"));
  }, []);

  function sweep(e: PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect();
    sky.current?.to((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }

  return (
    <div ref={box} className="en en-lost">
      <Stage view={{ kind: "one", at: 2 }}>
        <canvas ref={cv} aria-hidden="true" className={cx("en-clouds", found && "off")} onPointerMove={sweep} onPointerDown={sweep} />
      </Stage>
      <main className="en-panel">
        <header className="en-head">
          <Logo />
        </header>
        <div className="en-body">
          <h1>{found ? "There it is" : "Lost in the clouds"}</h1>
          <p className="en-lead" role="status">
            {found ? "The page is still missing, but you found the city." : "Page not found. Sweep the clouds away, or head back."}
          </p>
          <div className="en-nav">
            <ButtonLink href="/home" variant="main">
              Back to Home
              <Icon name="arrow" size="sm" />
            </ButtonLink>
            <button type="button" className="en-back" onClick={() => (history.length > 1 ? router.back() : router.push("/"))}>
              Go back
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
