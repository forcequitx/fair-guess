/** Remembers the account for the next visit, never a key. */
export const WALLET_STORAGE_NAME = "fair-guess:account";

/** Runs before the first paint, so that the page knows whether to wait for a wallet or to offer one. */
export const WALLET_SCRIPT = `try{if(localStorage.getItem("${WALLET_STORAGE_NAME}"))document.documentElement.dataset.wallet="remembered"}catch(e){}`;
