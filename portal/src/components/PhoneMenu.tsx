"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export const MENU_ID = "menu";

/**
 * Below 1024px the sidebar opens as a side menu (the browser's own popover, so Esc and a tap outside close it).
 * This adds what the popover does not do: close after choosing a page, and keep the keyboard inside while it is open.
 */
export function PhoneMenu() {
  const path = usePathname();
  useEffect(() => {
    document.getElementById(MENU_ID)?.hidePopover?.();
  }, [path]);

  useEffect(() => {
    const menu = document.getElementById(MENU_ID);
    const page = document.getElementById("page");
    if (!menu?.hidePopover || !page) return;
    const wide = window.matchMedia("(min-width:1024px)");
    const close = () => menu.hidePopover();
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest("a")) close();
    };
    const onBefore = (e: Event) => {
      page.inert = (e as ToggleEvent).newState === "open";
    };
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") menu.querySelector<HTMLElement>(".side-x")?.focus();
    };
    menu.addEventListener("click", onClick);
    menu.addEventListener("beforetoggle", onBefore);
    menu.addEventListener("toggle", onToggle);
    wide.addEventListener("change", close);
    return () => {
      page.inert = false;
      menu.removeEventListener("click", onClick);
      menu.removeEventListener("beforetoggle", onBefore);
      menu.removeEventListener("toggle", onToggle);
      wide.removeEventListener("change", close);
    };
  }, []);
  return null;
}
