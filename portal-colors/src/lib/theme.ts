export const THEME_KEY = "sb-theme";

/** Runs in <head> before paint so the saved theme shows with no flash. Light is the default. */
export const THEME_INIT = `try{var t=localStorage.getItem("${THEME_KEY}");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}`;

/** Colour design: "a" The Cut, "b" Lit Edge, "now" the current look. ?lux= and ?theme= in the address also work. */
export const LUX_KEY = "sb-lux";
export const LUX_INIT = `try{var q=new URLSearchParams(location.search),d=document.documentElement,x=q.get("lux")||localStorage.getItem("${LUX_KEY}")||"a";if(q.get("lux"))localStorage.setItem("${LUX_KEY}",x);d.dataset.lux=x;var m=q.get("theme");if(m){localStorage.setItem("${THEME_KEY}",m);d.dataset.theme=m}}catch(e){}`;
