// The colour theme. Dark is the default for every visitor (owner, 2026-10-24: the site was light-first); a visitor who picks light
// with the header's toggle (components/ThemeToggle.tsx) keeps it, in their own browser only (localStorage "dex-theme").
//
// Why the client decides, not the server: every page is one CDN-cached copy that reads no cookie or header (as lib/season.ts).
// THEME_BOOT_SCRIPT runs in <head> before first paint and stamps data-theme="light" on <html> only for a saved light choice, so a
// light visitor never sees a dark flash, and a page without JavaScript is dark (globals.css: dark unless data-theme="light").
// The observer keeps the attribute through a failed hydration, which resets <html>'s attributes to React's props.

export const THEME_KEY = "dex-theme";
export type Theme = "light" | "dark";
export const THEME_COLOR: Record<Theme, string> = { light: "#ffffff", dark: "#17181d" };

/** The theme a saved value asks for: light only when "light" was saved; anything else (nothing, junk) is dark. */
export function themeFromSaved(saved: string | null | undefined): Theme {
  return saved === "light" ? "light" : "dark";
}

// th1, the default-theme A/B (lib/xp.ts, 19 Dec - 1 Jan): the test kit's boot script (which layout.tsx runs BEFORE this one) marks
// <html data-xp-th1="dark|light"> while the test runs. A browser with no saved theme the first time it meets the test is marked
// TH1_IN and opens in its arm's theme; a saved choice (before or during the test) always wins; after the test, dark again.
export const TH1_IN = "xp-th1-in";

/** The theme the boot script applies. Pure; kept in step with THEME_BOOT_SCRIPT by tests/theme-th1.test.ts. */
export function bootTheme(saved: string | null | undefined, arm: string | null | undefined, inTest: boolean): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return inTest && arm === "light" ? "light" : "dark";
}

// Inline, dependency-free, never throws (storage blocked: dark).
export const THEME_BOOT_SCRIPT = `(function(){try{var e=document.documentElement,t=null,a=e.getAttribute("data-xp-th1"),n=false;try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(a&&t!=="light"&&t!=="dark"&&!localStorage.getItem(${JSON.stringify(TH1_IN)}))localStorage.setItem(${JSON.stringify(TH1_IN)},"1");n=localStorage.getItem(${JSON.stringify(TH1_IN)})==="1"}catch(x){}var w=t==="light"||t==="dark"?t:n&&a==="light"?"light":"dark";if(w!=="light")return;e.setAttribute("data-theme","light");window.__dexTheme=window.__dexTheme||"light";if(typeof MutationObserver=="function")new MutationObserver(function(){var v=window.__dexTheme||"light";if(e.getAttribute("data-theme")!==v&&v==="light")e.setAttribute("data-theme",v)}).observe(e,{attributes:true,attributeFilter:["data-theme"]})}catch(e){}})();`;
