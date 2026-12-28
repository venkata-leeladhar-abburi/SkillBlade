"use client";

import { Img } from "@/components/Img";
import Link from "next/link";
import { useRef, useState } from "react";
import { ButtonLink, Icon } from "@/components/ui";
import { ago } from "@/lib/rank";
import { markRead, useNotices } from "@/lib/read";
import type { Notice } from "@/lib/types";
import { DAYS, dayOf, extraOf, topOf } from "./extra";
import { Gong } from "./Gong";
import "./inbox.css";

export function Inbox() {
  const list = useNotices();
  const [only, setOnly] = useState(false);
  const [said, setSaid] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const unread = list.filter((n) => n.unread).length;
  const top = topOf(list);
  const rest = list.filter((n) => n !== top && (!only || n.unread));
  const next = list.find((n) => dayOf(n) === "Today" && extraOf(n).kind === "call");

  function readTop(n: Notice) {
    markRead(n.id);
    setSaid(`Marked as read. ${unread - 1} unread.`);
    head.current?.focus();
  }
  function readAll() {
    if (!unread) return;
    markRead();
    setSaid("All notifications marked as read.");
  }
  function show(o: boolean) {
    setOnly(o);
    setSaid(o ? `Showing ${unread} unread.` : `Showing all ${list.length} notifications.`);
  }

  return (
    <div className="nb">
      {top ? <Call key={top.id} n={top} onOpen={() => markRead(top.id)} onRead={() => readTop(top)} /> : <Clear next={next} />}

      <div className="nb-bar">
        <h2 className="nb-h" ref={head} tabIndex={-1}>
          {unread ? (
            <>
              <b className="num">{unread}</b> unread
            </>
          ) : (
            "All read"
          )}
        </h2>
        <div className="nb-seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={!only} onClick={() => show(false)}>
            All <span className="num">{list.length}</span>
          </button>
          <button type="button" aria-pressed={only} onClick={() => show(true)}>
            Unread <span className="num">{unread}</span>
          </button>
        </div>
        {unread ? (
          <button type="button" className="nb-all" onClick={readAll}>
            <Icon name="check" size="sm" />
            Mark all as read
          </button>
        ) : null}
      </div>
      <p className="sr" role="status">
        {said}
      </p>

      {DAYS.map((d) => {
        const rows = rest.filter((n) => dayOf(n) === d);
        return rows.length ? (
          <section key={d} className="nb-day" aria-labelledby={`nb-${d}`}>
            <h3 id={`nb-${d}`}>{d}</h3>
            <ul>
              {rows.map((n) => (
                <Row key={n.id} n={n} onOpen={() => markRead(n.id)} />
              ))}
            </ul>
          </section>
        ) : null;
      })}

      {rest.length ? null : (
        <p className="nb-none">
          {top ? "Nothing else is unread." : "Nothing is unread."}
          <button type="button" className="nb-all" onClick={() => show(false)}>
            Show all {list.length}
          </button>
        </p>
      )}
    </div>
  );
}

/** The opening: the one notice that matters now, set like a poster. The object stands beside the words, never under them. */
function Call({ n, onOpen, onRead }: { n: Notice; onOpen: () => void; onRead: () => void }) {
  const x = extraOf(n);
  return (
    <section className="nb-top" data-kind={x.kind} aria-labelledby="nb-top-h">
      {x.kind === "call" ? (
        <Gong src={x.wide} />
      ) : (
        <div className="nb-art" aria-hidden="true">
          <Img src={x.wide} alt="" width={2000} height={1250} fetchPriority="high" />
        </div>
      )}
      <div className="nb-in">
        <p className="nb-k">
          <span className="nb-new">New</span>
          {x.kicker} · {ago(n.time)}
        </p>
        <h2 id="nb-top-h">
          {x.big ? (
            <span className="nb-big num" data-long={x.big.length > 4 ? "" : undefined}>
              {x.big}
              <small>{x.unit}</small>
            </span>
          ) : null}
          <span className={x.big ? "nb-head" : "nb-head solo"}>{x.head ?? n.title}</span>
        </h2>
        <p className="nb-line">{x.line ?? n.text}</p>
        <div className="nb-act">
          <ButtonLink href={n.href} variant="main" onClick={onOpen}>
            {x.action}
            <Icon name="arrow" size="sm" />
          </ButtonLink>
          <button type="button" className="nb-all" onClick={onRead}>
            Mark as read
          </button>
        </div>
      </div>
    </section>
  );
}

/** Nothing waits: a glass of chai, and only what comes next. */
function Clear({ next }: { next?: Notice }) {
  const x = next ? extraOf(next) : null;
  return (
    <section className="nb-top" data-kind="clear" aria-labelledby="nb-top-h">
      <div className="nb-art" aria-hidden="true">
        <Img src="/notifications/chai.webp" alt="" width={2000} height={1250} />
      </div>
      <div className="nb-in">
        <h2 id="nb-top-h">
          <span className="nb-head solo">All caught up. Have a chai.</span>
        </h2>
        <p className="nb-line">{next && x ? `Next: ${(x.head ?? next.title).replace(/^./, (c) => c.toLowerCase())}${x.big ? ` at ${x.big} ${x.unit}` : ""}.` : "Results, match reminders and tribe news will land here."}</p>
        <div className="nb-act">
          <ButtonLink href={next ? next.href : "/missions"} variant="main">
            {next && x ? x.action : "Pick a mission"}
            <Icon name="arrow" size="sm" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function Row({ n, onOpen }: { n: Notice; onOpen: () => void }) {
  const x = extraOf(n);
  return (
    <li>
      <Link href={n.href} onClick={onOpen} className="nb-row" data-new={n.unread ? "" : undefined} data-kind={x.kind}>
        <span className="nb-pic" aria-hidden="true">
          <Img src={x.pic} alt="" width={640} height={400} loading="lazy" />
        </span>
        <span className="nb-txt">
          <span className="nb-meta">
            {n.unread ? <span className="nb-new">New</span> : null}
            {n.time === "Yesterday" ? x.kicker : `${x.kicker} · ${ago(n.time)}`}
          </span>
          <b>{n.title}</b>
          <span>{n.text}</span>
        </span>
        {x.big ? (
          <span className="nb-fact num">
            <b>{x.big}</b>
            <small>{x.unit}</small>
          </span>
        ) : null}
        <span className="nb-go">
          <span>{x.action}</span>
          <Icon name="arrow" size="sm" />
        </span>
      </Link>
    </li>
  );
}
