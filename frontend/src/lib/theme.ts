/* Light / dark theme. Light is the default; the choice is saved on this device.
   THEME_SCRIPT runs in <head> before first paint (no flash of the wrong theme). */
export type Theme = "light" | "dark";
export const THEME_KEY = "rp.theme";
const THEME_COLOR: Record<Theme, string> = { light: "#f6f8fa", dark: "#0c131b" };

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"){document.documentElement.classList.add("dark");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","${THEME_COLOR.dark}")}}catch(e){}
addEventListener("beforeprint",function(){var d=document.documentElement;d.dataset.printDark=d.classList.contains("dark")?"1":"";d.classList.remove("dark")});
addEventListener("afterprint",function(){var d=document.documentElement;if(d.dataset.printDark)d.classList.add("dark")})})();`;

export function readTheme(): Theme {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", t === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[t]);
  try { localStorage.setItem(THEME_KEY, t); } catch { /* private mode: session only */ }
  listeners.forEach((l) => l());
}

const listeners = new Set<() => void>();
export const subscribeTheme = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
