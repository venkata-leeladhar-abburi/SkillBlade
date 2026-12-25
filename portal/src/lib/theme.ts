export const THEME_KEY = "sb-theme";

/** Runs in <head> before paint so the saved theme shows with no flash. Light is the default. */
export const THEME_INIT = `try{var t=localStorage.getItem("${THEME_KEY}");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}`;
