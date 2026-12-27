export const THEME_STORAGE_NAME = "fair-guess:theme";

/** Runs before the first paint, so that a dark page never starts white. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_NAME}")}catch(e){}
document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"`;
