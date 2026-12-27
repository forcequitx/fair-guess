import { readFile } from "node:fs/promises";

import { Address, hash, Keypair, Networks, Operation, StrKey } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { CRYPTO_FEED, CURRENCY_FEED } from "@fair-guess/kit/addresses";
import { connect, USDC } from "@fair-guess/kit/network";
import { readSettings, rpcUrl } from "@fair-guess/service-kit/settings";
import { openWallet } from "@fair-guess/service-kit/wallet";

/** Puts both contracts on testnet and prints their addresses. Run it again after a testnet reset. */

const settings = readSettings(
  v.object({
    RPC_URL: rpcUrl,
    /** The account that may open event markets and post their results. It can never be changed. */
    RESOLVER_ADDRESS: v.pipe(
      v.string(),
      v.check((text) => StrKey.isValidEd25519PublicKey(text), "must be an account address"),
    ),
    WASM_FOLDER: v.optional(v.string(), "../contracts/target/wasm32v1-none/release"),
  }),
);

/** The deployer has no power over the contracts, so its key is thrown away. */
const deployer = openWallet(connect("", settings.RPC_URL), Keypair.random().secret());

async function deploy(file: string, constructorArgs: string[]): Promise<string> {
  const wasm = await readFile(`${settings.WASM_FOLDER}/${file}`);
  const uploaded = await deployer.send(Operation.uploadContractWasm({ wasm }));
  if (!uploaded.ok) throw new Error(`${file} was not uploaded: ${JSON.stringify(uploaded.error)}`);
  const created = await deployer.send(
    Operation.createCustomContract({
      address: Address.fromString(deployer.address),
      wasmHash: hash(wasm),
      constructorArgs: constructorArgs.map((address) => Address.fromString(address).toScVal()),
    }),
  );
  if (!created.ok) throw new Error(`${file} was not created: ${JSON.stringify(created.error)}`);
  console.log(`${file}\n  address      ${String(created.value.value)}`);
  console.log(`  transaction  ${created.value.hash}`);
  console.log(`  wasm hash    ${Buffer.from(hash(wasm)).toString("hex")}`);
  return String(created.value.value);
}

if (!(await deployer.topUp())) throw new Error("Friendbot or the exchange did not answer. Try again.");
await deploy("fair_guess_market.wasm", [
  USDC.contractId(Networks.TESTNET),
  CURRENCY_FEED,
  CRYPTO_FEED,
  settings.RESOLVER_ADDRESS,
]);
await deploy("fair_guess_forecast_reader.wasm", []);
