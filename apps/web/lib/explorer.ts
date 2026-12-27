const EXPLORER = "https://stellar.expert/explorer/testnet";

export const transactionUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const contractUrl = (id: string) => `${EXPLORER}/contract/${id}`;
export const accountUrl = (address: string) => `${EXPLORER}/account/${address}`;
/** `page` is the last part of the question's address, as saved in the contract. */
export const polymarketUrl = (page: string) => `https://polymarket.com/event/${encodeURIComponent(page)}`;
