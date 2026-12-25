"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui";

/** Asks for the player name before anything happens. In this preview nothing is deleted, and it says so. */
export function DeleteAccount({ tag }: { tag: string }) {
  const box = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState(false);
  const ok = typed.trim() === tag;
  const close = () => box.current?.close();

  return (
    <>
      <button
        type="button"
        className="btn-text set-del"
        aria-haspopup="dialog"
        onClick={() => {
          setTyped("");
          setDone(false);
          box.current?.showModal();
        }}
      >
        Delete account
      </button>
      <dialog ref={box} className="set-dlg" aria-labelledby="del-h" aria-describedby="del-t" onClick={(e) => e.target === e.currentTarget && close()}>
        {done ? (
          <div>
            <h2 id="del-h" tabIndex={-1} ref={(el) => el?.focus()}>
              Nothing was deleted
            </h2>
            <p id="del-t">This is a preview with sample data, so the account is still here.</p>
            <div className="set-dlg-act">
              <Button variant="main" onClick={close}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ok) setDone(true);
            }}
          >
            <h2 id="del-h">Delete your account?</h2>
            <p id="del-t">Your rank, XP, ZP and projects would go with it. This is a preview, so nothing will really be deleted.</p>
            <div className="field">
              <label htmlFor="del-in">Type {tag} to confirm</label>
              <input id="del-in" className="inp" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} autoFocus />
            </div>
            <div className="set-dlg-act">
              <Button variant="ghost" onClick={close}>
                Keep my account
              </Button>
              <Button type="submit" variant="danger" disabled={!ok}>
                Delete account
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
