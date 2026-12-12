export const THEME_STORAGE_KEY = "tmn-theme";

/**
 * Runs before the page is drawn, so a visitor who chose dark (or whose system is dark) never sees a flash of the
 * light theme. The dashboard keeps its own light look.
 */
export const themeInitScript = `(function(){try{if(location.pathname.indexOf("/admin")===0)return;var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})();`;
