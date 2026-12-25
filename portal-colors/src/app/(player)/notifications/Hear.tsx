"use client";

import Link from "next/link";
import { Icon } from "@/components/ui";
import { MOMENTS, usePrefs } from "../settings/prefs";

/** What the player hears about, read from what they chose in Settings. */
export function Hear() {
  const p = usePrefs();
  return (
    <section className="nb-hear" aria-labelledby="ntf-what-h">
      <div className="nb-hear-h">
        <h2 id="ntf-what-h">What you hear about</h2>
        <Link href="/settings#notifications" className="nb-all">
          Change in Settings
          <Icon name="arrow" size="sm" />
        </Link>
      </div>
      <ul>
        {MOMENTS.map((m) => {
          const app = m.app === "always" || (m.app !== "none" && p.app.includes(m.id));
          const mail = m.mail && p.mail.includes(m.id);
          return (
            <li key={m.id} data-off={app || mail ? undefined : ""}>
              <b>{m.title}</b>
              <span>{app && mail ? "In the app and by email" : app ? "In the app" : mail ? "By email" : "Off"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
