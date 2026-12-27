import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk/base";

import { NETWORK_PASSPHRASE } from "@fair-guess/kit/network";

export type WalletOption = {
  id: string;
  name: string;
  icon: string;
  /** Where the wallet can be installed. */
  url: string;
  access: WalletAccess;
};

/** In the order of the list. A wallet that is a website works without an installation. */
const ACCESS_ORDER = ["installed", "website", "missing"] as const;
type WalletAccess = (typeof ACCESS_ORDER)[number];

/** The kit reports these as available in every browser, because their websites open in a new window. */
const WEBSITE_WALLETS: ReadonlySet<string> = new Set(["albedo", "ghostsig", "xbull"]);

/** The wallets reach into the browser as soon as they load, so they load only when they are needed. */
async function loadKit() {
  const [{ StellarWalletsKit }, { Networks }, { defaultModules }] = await Promise.all([
    import("@creit.tech/stellar-wallets-kit/sdk"),
    import("@creit.tech/stellar-wallets-kit/types"),
    import("@creit.tech/stellar-wallets-kit/modules/utils"),
  ]);
  StellarWalletsKit.init({ modules: defaultModules(), network: Networks.TESTNET });
  return StellarWalletsKit;
}

let kit: ReturnType<typeof loadKit> | undefined;

function getKit(): ReturnType<typeof loadKit> {
  kit ??= loadKit().catch((error: unknown) => {
    /** The next call loads it again. */
    kit = undefined;
    throw error;
  });
  return kit;
}

function accessTo(id: string, isAvailable: boolean): WalletAccess {
  if (!isAvailable) return "missing";
  return WEBSITE_WALLETS.has(id) ? "website" : "installed";
}

/** Every wallet that Stellar Wallets Kit knows, the installed ones first. */
export async function listWallets(): Promise<WalletOption[]> {
  const wallets = await (await getKit()).refreshSupportedWallets();
  return wallets
    .map(({ id, name, icon, url, isAvailable }) => ({
      id,
      name,
      icon,
      url,
      access: accessTo(id, isAvailable),
    }))
    .toSorted((a, b) => ACCESS_ORDER.indexOf(a.access) - ACCESS_ORDER.indexOf(b.access));
}

/** Asks the owner for permission in the wallet, and returns the address. */
export async function connectWallet(id: string): Promise<string> {
  const loaded = await getKit();
  loaded.setWallet(id);
  return (await loaded.fetchAddress()).address;
}

export async function forgetWallet(): Promise<void> {
  await (await getKit()).disconnect();
}

/** `false` only when the wallet says that it is on another network. Many wallets cannot tell. */
export async function mayBeOnTestnet(): Promise<boolean> {
  try {
    return (await (await getKit()).getNetwork()).networkPassphrase === NETWORK_PASSPHRASE;
  } catch {
    return true;
  }
}

/** Rejects when the owner declines. */
export async function signWithWallet(text: string, address: string): Promise<string> {
  const loaded = await getKit();
  const signed = await loaded.signTransaction(text, { address, networkPassphrase: NETWORK_PASSPHRASE });
  return signed.signedTxXdr;
}

/** A signature from another account, or for another network, does not fit the transaction. */
export function isSignedBy(address: string, signed: string): boolean {
  const transaction = TransactionBuilder.fromXDR(signed, NETWORK_PASSPHRASE);
  const key = Keypair.fromPublicKey(address);
  return transaction.signatures.some(({ signature }) => key.verify(transaction.hash(), signature));
}
