# <img src="apps/web/app/icon.svg" alt="" width="24" height="24"> Verify Fair Guess

**This page lets you check what the README claims. Each claim names its code, what to look for there, and a command, a click or a transaction that tests it.**

---

Fair Guess is a distribution market, a new kind of prediction market: one pool prices the whole forecast of a number, and one trade buys any part of it. Claims 2 and 3 test exactly this.

Start with the [README](README.md). AI reviewers should also read [AGENTS.md](AGENTS.md), which lists what is easy to misread in this code.

[Before you start](#-before-you-start) · [Verify each claim](#-verify-each-claim) · [One whole market](#-one-whole-market) · [What you cannot check yet](#-what-you-cannot-check-yet) · [The contract](#-the-contract) · [The API](#-the-api) · [Code map](#-where-to-find-each-feature) · [Privacy](#-privacy) · [Glossary](#-glossary)

## <img src="assets/icons/download-simple.svg" alt="" width="18" height="18"> Before you start

| You have   | Do this                                                                             | You need                                                                                              |
| ---------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2 minutes  | Open the transactions of [one whole market](#-one-whole-market)                     | A browser                                                                                             |
| 5 minutes  | Trade a range on <https://fairguess.xyz>, as in [How to run](README.md#-how-to-run) | A browser                                                                                             |
| 5 minutes  | Compare the code on testnet with this repository, claim 5                           | [Rust](https://rustup.rs) and the [Stellar CLI](https://developers.stellar.org/docs/tools/cli) 30.0.1 |
| 15 minutes | Run `npm run demo`, which plays and attacks a new market, claim 9                   | Node.js                                                                                               |

- **If you only want to read,** open the files named under each claim.
- **If you want to run the checks,** use a terminal in the main folder of this repository. On Windows, use the Git Bash that comes with [Git](https://git-scm.com/downloads/win). No command needs a key.
- **The commands with `stellar contract invoke` send nothing.** With `--send=no`, they only ask testnet what the call would answer. The tool needs the address of an account, so `--source-account` names the public address of my keeper.
- **All accounts in the links below are mine** or were created by my programs.
- **Some links lead to my contract before this one.** I replaced it on December 29, 2026 with better rules for the pool, for prices that stand still and for a failing price feed. These links are marked with "earlier contract", [`CDV4GWQL…`](https://stellar.expert/explorer/testnet/contract/CDV4GWQLOOPJJN7Z6VN73PTCWCZUFWJ2EDN7LBXLV44M2BM6FZZ6VN33). The steps that they show work the same way now.

## <img src="assets/icons/seal-check.svg" alt="" width="18" height="18"> Verify each claim

**1. The site starts from a fresh clone with one command, and no keys or settings**

> **Code:** [`scripts/run.mjs`](scripts/run.mjs), [`scripts/src/start.ts`](scripts/src/start.ts), [`apps/web/.env.development`](apps/web/.env.development), [`apps/indexer/.env.development`](apps/indexer/.env.development)<br>
> **Look for:** `run.mjs` needs nothing but Node.js. It installs the packages from the lockfile, then `start.ts` runs the site, the indexer and the keeper. The two settings files contain only public settings, such as addresses.<br>
> **Check:** run the first command and leave it running. When it says `Fair Guess is running.`, run the second one in another terminal. It shows how many seconds the indexer is behind the network, which should be a small number, such as `{"secondsBehind":4}`. On the first start, the number is very large until the indexer has copied the markets, which takes up to a minute.

```sh
npm start
curl http://localhost:3000/api/health
```

**2. One signature buys any range**

> **Code:** `trade` in [`lib.rs`](contracts/market/src/lib.rs), `fill` in [`pool.rs`](contracts/market/src/pool.rs), `buy` in [`trade.ts`](packages/kit/src/trade.ts)<br>
> **Look for:** an order names the first and the last range and a number of shares. `trade` takes a list of orders and asks the trader for permission once. All orders succeed, or none does.<br>
> **Check:** [this transaction](https://stellar.expert/explorer/testnet/tx/5f3c6ef9cfe8d2b459a258270d4ae8101e6619abf7aa9e34ccf964972cd56999) bought five ranges for $10. On the site, drag over several columns and buy: the wallet signs once, and the chosen columns grow while the others shrink.

**3. One pool prices every range, and all chances add up to exactly 100%**

> **Code:** `fill` and `add_rest_to_highest` in [`pool.rs`](contracts/market/src/pool.rs)<br>
> **Look for:** a chance is a whole number out of 2^62. Rounding leaves a tiny remainder after every trade. It goes to the likeliest range, so the sum is always exactly 2^62.<br>
> **Check:** the command reads a peso market from testnet and adds up its chances. It prints `19 ranges, exactly 100%: true`.

```sh
stellar contract invoke --network testnet --send=no \
  --source-account GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS \
  --id CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY \
  -- market --market_id 4 | node -e '
const text = require("fs").readFileSync(0, "utf8");
const chances = /"chances":\[([^\]]+)/.exec(text)[1].match(/\d+/g).map(BigInt);
console.log(chances.length, "ranges, exactly 100%:", chances.reduce((sum, chance) => sum + chance) === 2n ** 62n);'
```

**4. The pool can pay every trader at every possible result**

> **Code:** `Pool::open` and `fill` in [`pool.rs`](contracts/market/src/pool.rs), the tests in [`solvency.rs`](contracts/market/src/tests/solvency.rs)<br>
> **Look for:** the contract works out how deep the pool is from its money and the least likely range, and rounds each order up by one unit. Between almost 0% and almost 100% the maths can be wrong by more than that, but by far less than the 1% fee, so a round trip always loses money. The tests trade, settle and pay 240 random markets to the last cent. One more test buys up the least likely range and lets it win. `buying_and_selling_back_never_earns` in [`maths.rs`](contracts/market/src/tests/maths.rs) shows that rounding cannot be used against the pool.<br>
> **Check:** the command ends with `5 passed; 0 failed`.

```sh
cargo test --locked --manifest-path contracts/Cargo.toml the_vault_covers
```

**5. The code on testnet is the code in this repository, and nobody can replace it**

> **Code:** [`contracts/`](contracts), [`rust-toolchain.toml`](rust-toolchain.toml)<br>
> **Look for:** `rust-toolchain.toml` makes Rust use the same compiler that I used. The Stellar CLI must be version 30.0.1, because it writes its own version into the contract, which changes the hash. On Stellar, only a contract itself can change its own code, by calling `update_current_contract_wasm`. The contract also has no function for an owner: its four addresses are written once, by the constructor.<br>
> **Check:** the first command builds both contracts and prints the hash of each, which is like a fingerprint. The next two commands ask testnet for the hashes there. They should match. The last command should find nothing.

```sh
stellar contract build --locked --manifest-path contracts/Cargo.toml
stellar contract info hash --network testnet --contract-id CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY
stellar contract info hash --network testnet --contract-id CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6
git grep update_current_contract_wasm -- contracts
```

| Contract         | Hash                                                               |
| ---------------- | ------------------------------------------------------------------ |
| Market contract  | `cd41e5904f00357aa51467ca58b196bbe055f2a0ec06e09835b7c66250b2f8a0` |
| Example contract | `7aa7a5b49e11b6397d4c0ccca18a01b711cc58e36e44393f79178d4b3a0ac477` |

I compared these hashes with a build on Windows. The [Testnet workflow](.github/workflows/testnet.yml) can compare the market contract on Linux.

**6. The result of a price market comes only from Reflector, and is the same whoever settles**

> **Code:** `closing_rate` in [`price_feed.rs`](contracts/market/src/price_feed.rs), `settle` in [`lib.rs`](contracts/market/src/lib.rs)<br>
> **Look for:** `settle` takes the number of a market and nothing else. The contract asks Reflector for each price by its exact time, not for the latest one, so settling later gives the same result. Reflector keeps its prices for less than a day. After that, the market can only be refunded, as in claim 7. If Reflector's contract itself fails, the market waits, and can be refunded after 7 days.<br>
> **Check:** the command runs `the_result_is_the_middle_price_whenever_someone_settles`. In [this transaction](https://stellar.expert/explorer/testnet/tx/8aa59abcc7262492c52e4f92044d328ca68313c58ee9b7b3d0e2544f80269aa9) (earlier contract), my keeper settled five markets at once, 45 seconds after they closed.

```sh
cargo test --locked --manifest-path contracts/Cargo.toml the_result_is_the_middle_price
```

**7. A market without a fair result pays everything back, and a market with one cannot be refunded**

> **Code:** `void` in [`lib.rs`](contracts/market/src/lib.rs), `refund` in [`trading.rs`](contracts/market/src/trading.rs)<br>
> **Look for:** in a price market, `void` works out the result itself and refuses with `CanBeSettled` if there is one. A refund pays what the trader put in, fees included, less what sales already returned.<br>
> **Check:** the command runs the five tests with "refund" in their name. [This transaction](https://stellar.expert/explorer/testnet/tx/d42599608e43bcddf06beaba3ffbf12384b047aa25c22c346cb996bf8a363f6c) tried to refund a market that had a fair price, and failed. [This one](https://stellar.expert/explorer/testnet/tx/1236b7155d7aaaf7a7566775bd2d1ffd86a0e328adeef21f2829dc80e11f6b06) (earlier contract) refunded a short market whose prices Reflector no longer had, and returned its $1,000 pool to my keeper.

```sh
cargo test --locked --manifest-path contracts/Cargo.toml refund
```

**8. Nobody can take money out of an open market, and payments go only to their owner**

> **Code:** `claim` and `withdraw_pool` in [`lib.rs`](contracts/market/src/lib.rs)<br>
> **Look for:** anyone can call both functions, but `claim` pays the trader of the position and `withdraw_pool` the creator of the market, never the caller. The pool goes back only when no position is unpaid. If a trader cannot receive money, it waits for them and does not hold up the others (`a_failed_payment_waits_and_does_not_block_the_pool` in [`price_markets.rs`](contracts/market/src/tests/price_markets.rs)).<br>
> **Check:** the command asks for the pool of an open peso market. The contract refuses with `Error(Contract, #40)`, which is `NotFinished` in [`errors.rs`](contracts/market/src/errors.rs). In [this transaction](https://stellar.expert/explorer/testnet/tx/bdbef944a25c0307930e0cee16d5d64289c04c29b45f45171245eb8caa7d3d20) (earlier contract), my keeper started the payment, and the $16.50 went to the trader.

```sh
stellar contract invoke --network testnet --send=no \
  --source-account GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS \
  --id CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY \
  -- withdraw_pool --market_id 4
```

**9. Five attacks are refused on testnet**

> **Code:** [`play-market.ts`](scripts/src/play-market.ts), [`send-refused.ts`](scripts/src/send-refused.ts)<br>
> **Look for:** the demo settles before the close, sells shares that were never bought, buys below the price, pushes a range to certainty, and refunds a market that has a fair price. It stops with an error if the contract accepts one of them, or if any money is left in the market at the end.<br>
> **Check:** the command plays a new market with new accounts. It takes 11 to 16 minutes and ends with a table of links to your own transactions. The links from my run are [below](#-one-whole-market).

```sh
npm run demo
```

**10. An event result can only be one of the saved ranges, once, after the close**

> **Code:** `settle_event` in [`lib.rs`](contracts/market/src/lib.rs), `outcomeOf` in [`polymarket.ts`](apps/keeper/src/polymarket.ts)<br>
> **Look for:** only the resolver, one address set when the contract was deployed, can post the result. It passes the number of a range, never a free value, and it has no power over price markets. The keeper posts only when one range has won on Polymarket, all others have lost, and the ranges are still the saved ones.<br>
> **Check:** the command runs `the_resolver_can_only_name_a_saved_range_once_after_the_close`. On the earlier contract, my keeper posted 11°C as [the result of market 27](https://stellar.expert/explorer/testnet/tx/493ec515ae56c6d5d28ea6d5cc785ace488830912525f8d1e4b0e14bf1d30585), the highest temperature in Tokyo on December 28. The contract cannot see whether the range matches Polymarket. For that, every event market on the site links to [the question it follows](https://polymarket.com/event/highest-temperature-in-tokyo-on-december-28-2026).

```sh
cargo test --locked --manifest-path contracts/Cargo.toml the_resolver_can_only
```

**11. With bill protection, a bill costs less if the rate moves against you, as in the README's example**

> **Code:** `planBill` in [`bill.ts`](packages/kit/src/bill.ts)<br>
> **Look for:** it buys shares of every range in which the bill would cost more than the limit. The shares pay the difference. It then finds the lowest limit that the budget can pay for.<br>
> **Check:** the command runs `the peso bill in the README is planned as described`, which gives the $20,619 and the 17.75 pesos per dollar. Without protection, the same bill costs 400,000 / 17.75 = $22,535 at that rate. The [guide](https://fairguess.xyz/docs/bill-protection) shows both costs at four rates, worked out with the same code. [This transaction](https://stellar.expert/explorer/testnet/tx/497410d85a059feedd3ef5bef39c1c34b05b874a09a59eaedb28cc02dcc74033) protected a bill of 400,000 pesos with nine ranges in one trade.

```sh
node --test packages/kit/src/trade.test.ts
```

**12. The site and the contract calculate the same prices**

> **Code:** [`pool.ts`](packages/kit/src/pool.ts) and [`pool.rs`](contracts/market/src/pool.rs)<br>
> **Look for:** the tests of both languages read the same file of trades, [`trades.csv`](contracts/market/shared/trades.csv): [`shared_numbers.rs`](contracts/market/src/tests/shared_numbers.rs) and [`trade.test.ts`](packages/kit/src/trade.test.ts). Before each trade, the site also asks the contract for its own price, and that one counts.<br>
> **Check:** the command runs the test in Rust. The command of claim 11 runs the one in TypeScript, `trades cost the same as in the contract`.

```sh
cargo test --locked --manifest-path contracts/Cargo.toml trades_cost_what_the_shared_file_says
```

**13. Another contract can use a forecast**

> **Code:** [`forecast-reader`](contracts/forecast-reader/src/lib.rs)<br>
> **Look for:** `plan` calls `forecast` of the market contract and works out how many dollars are enough for a bill in 50 and in 85 of 100 cases.<br>
> **Check:** the command asks about a bill of 400,000 pesos. The amounts have 7 decimals. On December 29, 2026 it answered `{"careful":"216367657739","likely":"206559132913"}`: about $20,656 in the likely case, and $21,637 to be careful. The answer moves with the market, which closes on January 28, 2027.

```sh
stellar contract invoke --network testnet --send=no \
  --source-account GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS \
  --id CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6 \
  -- plan --fair_guess CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY --market_id 4 --bill 4000000000000
```

**14. No key is in this repository**

> **Code:** [`apps/keeper/src/config.ts`](apps/keeper/src/config.ts), the only place that reads my two keys<br>
> **Look for:** the keeper takes its keys from the settings of the server, or from a file that is not in Git. The keeper of `npm start` without that file, the demo and the test wallet make new keys while they run.<br>
> **Check:** the first command lists the three settings files, which hold only public settings, such as addresses. The second searches for the shape of a Stellar secret key, an `S` and 55 more characters, and finds nothing.

```sh
git ls-files "*.env*"
git grep -nwE "S[A-Z2-7]{55}"
```

**15. The public API can only read**

> **Code:** [`server.ts`](apps/indexer/src/server.ts), [`config.ts`](apps/indexer/src/config.ts) of the indexer<br>
> **Look for:** the server answers `GET` and nothing else, and its settings have no key. Even a broken indexer could not touch any money.<br>
> **Check:** the command answers with the status 405 and "Only GET is allowed here."

```sh
curl -X POST https://fairguess.xyz/api/markets
```

**16. The repository began during the hackathon**

> **Look for:** submissions opened on December 14, 2026.<br>
> **Check:** the command prints the date of the first commit, `2026-12-27`.

```sh
git log --reverse --format="%ad" --date=short | head -1
```

**17. Anyone can create a price market on the site, and gets back what is left of the pool with the fees**

> **Code:** [`MarketCreator.tsx`](apps/web/components/create/MarketCreator.tsx) and [`create-form.ts`](apps/web/lib/create-form.ts) of the page, `createPriceMarkets` in [`operation.ts`](packages/kit/src/operation.ts), `create_price_markets` and `withdraw_pool` in [`lib.rs`](contracts/market/src/lib.rs), [`CreatedMarketActions.tsx`](apps/web/components/position/CreatedMarketActions.tsx) in the portfolio<br>
> **Look for:** `draftMarket` makes the market that the page shows, and `termsOf` turns the same object into what the wallet signs. The contract checks the pool, the times and the ranges again, reads the opening price itself, and takes the pool from the creator. `withdraw_pool` pays the creator that was saved with the market, whoever calls it.<br>
> **Check:** the command runs two tests: one that the pool is taken, and one that unsafe terms are refused. To see it on the site, follow step 6 of [How to run](README.md#in-the-browser). The transactions of a market that was created this way are [below](#a-market-created-on-the-site).

```sh
cargo test --locked --manifest-path contracts/Cargo.toml price_markets::opening
```

## <img src="assets/icons/list-numbers.svg" alt="" width="18" height="18"> One whole market

`npm run demo` played this market on December 29, 2026. Three throwaway accounts opened it, traded, attacked it and were paid. Each link opens the transaction on Stellar Expert.

| Step                                           | Transaction                                                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Open a market                                  | [16cdca43](https://stellar.expert/explorer/testnet/tx/16cdca433ee1e58539d55958148e52765b8f1fd6b75c489a111c7827172d8333) |
| Buy the ranges above the middle                | [fbc78845](https://stellar.expert/explorer/testnet/tx/fbc78845af07548a70cab4f9518a48158f631267d09eb4216a3a0ebb7ac66753) |
| Buy every range but the highest                | [37550837](https://stellar.expert/explorer/testnet/tx/37550837efd6f381a5464d61f1a17089dc140340235a9cf1873e6fa8f6ce3bf2) |
| Buy the middle range                           | [efaaee88](https://stellar.expert/explorer/testnet/tx/efaaee880378f22df1b71d2814b405e281dd272b672c0977fc2802a965835e63) |
| Sell a part early                              | [de42ee4c](https://stellar.expert/explorer/testnet/tx/de42ee4c3dcf3dbd0b08a2dabcfcd6c82522a0c6bffb60fffa1edc0c7ed49ae3) |
| Refused: settle before the close               | [a355721d](https://stellar.expert/explorer/testnet/tx/a355721dfd2bf7c909b9d964ce49508c079eebf9b2477d2f9d0e3bc1dfd22bdd) |
| Refused: sell shares that were never bought    | [759b3c15](https://stellar.expert/explorer/testnet/tx/759b3c159d0a0498989181bfae1bfe8cc323f5e149e4f0dce4e79f4ae37c28e9) |
| Refused: buy below the price                   | [66fd23c5](https://stellar.expert/explorer/testnet/tx/66fd23c5f8a9b64bc4a750d345836c5ddcdcf4ef97a6e8620e6c4d8e015553a1) |
| Refused: push a range to certainty             | [bd4600c5](https://stellar.expert/explorer/testnet/tx/bd4600c5a8a91f25b0fbcf28c05542eaef29521ddcb1cc3ace758fdfe607e5fb) |
| Refused: refund a market that has a fair price | [d4259960](https://stellar.expert/explorer/testnet/tx/d42599608e43bcddf06beaba3ffbf12384b047aa25c22c346cb996bf8a363f6c) |
| Settle, by a trader                            | [3512fad3](https://stellar.expert/explorer/testnet/tx/3512fad3ecfeaa3050a79733a968c7851577896844383186732ec7ee6d30ad6e) |
| Pay the first trader, by the second            | [dceb410c](https://stellar.expert/explorer/testnet/tx/dceb410c9c6740635be8988b90d4bdeafb676dace431e0295c69ea4d7ca50f43) |
| Pay the second trader                          | [fe2123ab](https://stellar.expert/explorer/testnet/tx/fe2123ab0cadc55f9efbbb3c3cd3e68cfaee82dbecfbdf530e42f3e96fbb7357) |
| Return the pool to its creator                 | [184a3300](https://stellar.expert/explorer/testnet/tx/184a330043505ff8953ea957921b8a4905e4a9f9177045b9c7ae9324f957bbdf) |

**You should see** that the five refused transactions failed and the others succeeded. At the close, the market held $248.31. The first trader got $19.40, the second $19.89, the creator the rest, and nothing was left behind.

Three more throwaway accounts used the peso market of the commands above. It closes on January 28, 2027:

| What                                                                     | Transaction                                                                                                             |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| A peso market of one month opened with $5,000, on the terms of my keeper | [b040625b](https://stellar.expert/explorer/testnet/tx/b040625ba7ae94ab193f28227e7874ac5bfd015bae65c22048f270c160b4fdd0) |
| $10 on 18.75 to 20.00 pesos, five ranges in one trade                    | [5f3c6ef9](https://stellar.expert/explorer/testnet/tx/5f3c6ef9cfe8d2b459a258270d4ae8101e6619abf7aa9e34ccf964972cd56999) |
| Half of these shares sold again                                          | [dc8d6fb6](https://stellar.expert/explorer/testnet/tx/dc8d6fb6241fc3061979ed8d60229e32432ae7fdc57e2be13477be693a8dd2ee) |
| A bill of 400,000 pesos protected, nine ranges in one trade              | [497410d8](https://stellar.expert/explorer/testnet/tx/497410d85a059feedd3ef5bef39c1c34b05b874a09a59eaedb28cc02dcc74033) |
| The example contract read the forecast and planned a bill                | [7e0985a0](https://stellar.expert/explorer/testnet/tx/7e0985a0e09727ebe4d5ab940ebd3e7a4355883f0dcb684da3162e04678603c0) |

These transactions on the earlier contract show the steps in daily use, through the site and my programs:

| What                                                                                                                                                | Transaction                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| $10 on a price in a 5-minute Bitcoin market, five ranges in one trade                                                                               | [aefc0569](https://stellar.expert/explorer/testnet/tx/aefc056977c800f506def29f3b56b895352e5874d824546f19b280b3356042fb) |
| $10 on 280 to 399 posts, six ranges in one trade                                                                                                    | [0aad29a5](https://stellar.expert/explorer/testnet/tx/0aad29a50f30e7b0c430afe7a2d20d07b28e86f41e53a9b035a48b7a682f8308) |
| Half of these shares sold again                                                                                                                     | [f1e928b2](https://stellar.expert/explorer/testnet/tx/f1e928b29deee3a58d19d255cede33617f7b7af551a6b95b6c91eec6ec732fec) |
| $25 on a price in a 1-day Ethereum market                                                                                                           | [83b0ea7a](https://stellar.expert/explorer/testnet/tx/83b0ea7a1a3d5b1ddb829418030c1a6da727477a3abdf94c3ba95b649915dff2) |
| A bill of 400,000 pesos protected, nine ranges in one trade                                                                                         | [b2d92f3b](https://stellar.expert/explorer/testnet/tx/b2d92f3b7cca162f8b5dbbabac3c9c293b9decd85577bdec56361454d9804d8c) |
| The keeper opened 6 currency markets, two on the peso                                                                                               | [d4bebef4](https://stellar.expert/explorer/testnet/tx/d4bebef4709729d9721ffb9a859f90a391861f646ec3993e747d798cc121aeae) |
| The keeper opened 8 short crypto markets                                                                                                            | [a456f457](https://stellar.expert/explorer/testnet/tx/a456f457edaeb6eeaaf39deede9d06aefdec25418ff91e9fed2589e195b1534d) |
| The keeper opened a market close to Polymarket's odds                                                                                               | [89f64a89](https://stellar.expert/explorer/testnet/tx/89f64a892c5126307069a2583ecaf390ee842feec22991fb56ae5c6ccb05b6ca) |
| The keeper settled five 5-minute markets from Reflector's prices, 45 seconds after they closed                                                      | [8aa59abc](https://stellar.expert/explorer/testnet/tx/8aa59abcc7262492c52e4f92044d328ca68313c58ee9b7b3d0e2544f80269aa9) |
| The keeper of `npm start` settled five 1-day markets in one call, each from the median of 12 Reflector prices, with a throwaway account and no keys | [2c907faf](https://stellar.expert/explorer/testnet/tx/2c907fafbd52e4c3eedd0d399ca3c2062f63028afbfab5431912e613c012352f) |
| A short market refunded because Reflector no longer had its prices, its $1,000 pool back to my keeper                                               | [1236b715](https://stellar.expert/explorer/testnet/tx/1236b7155d7aaaf7a7566775bd2d1ffd86a0e328adeef21f2829dc80e11f6b06) |
| The keeper paid $16.50 for the $10 in the Bitcoin market above                                                                                      | [bdbef944](https://stellar.expert/explorer/testnet/tx/bdbef944a25c0307930e0cee16d5d64289c04c29b45f45171245eb8caa7d3d20) |
| A throwaway account started the payment of $46.00 for the $25.00 in the Ethereum market above                                                       | [f3248438](https://stellar.expert/explorer/testnet/tx/f3248438085a804ecea3460dd6390325e4a45fe0318526dcce356dea57bdafff) |
| The keeper took back the pool for the next market                                                                                                   | [cbbbb0cc](https://stellar.expert/explorer/testnet/tx/cbbbb0cc2d65477f97eed78a55688a7c169274457c06a799c03346014c3711ac) |
| The example contract read the peso forecast and planned a bill                                                                                      | [f13c5c1c](https://stellar.expert/explorer/testnet/tx/f13c5c1cc71c968f7e630df875b8c44b974eb0c78e7a02e7048b900dd3f9688a) |

### A market created on the site

I created this market on the page `/create` with a new test wallet, as in claim 17. Two other test wallets bought the same range for $20.03 and $10.00, and it won. They received $29.88 and $12.93, and $237.22 of the $250 pool came back to its creator.

| Step                           | Transaction                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Create                         | [1db499a7](https://stellar.expert/explorer/testnet/tx/1db499a7ba31a8a8f939b250fe1f6b8b00123be14f8beb074a22afd4e3deb1a7) |
| First trade                    | [7c729345](https://stellar.expert/explorer/testnet/tx/7c729345a683d003a17f7a59dc5f169b3b07dba37503a5be4003ab222963d56e) |
| Second trade                   | [87f4c619](https://stellar.expert/explorer/testnet/tx/87f4c619e202c49b1a4a758156bceb329f4e9327d65660f25cb342fcff8fa404) |
| Settle                         | [fa67b0a7](https://stellar.expert/explorer/testnet/tx/fa67b0a75bb729b09c0e9b004b93833356d28ce34923013be8972010db1e624f) |
| Pay both traders at once       | [bcaf1d07](https://stellar.expert/explorer/testnet/tx/bcaf1d07f050bad127a2d4cc20476dc855f139f45f50dbac5f4b0f89c21cb4dc) |
| Return the pool to its creator | [1f5ac6ba](https://stellar.expert/explorer/testnet/tx/1f5ac6ba447ab0f3d797412dc154c27db46033d72106f28a01fd1222e9399953) |

## <img src="assets/icons/warning.svg" alt="" width="18" height="18"> What you cannot check yet

1. **No trader has been paid from an event market on testnet, and no refund has reached a trader.** On December 28, 2026, 25 short price markets of the earlier contract were refunded, because nobody settled them within a day and Reflector no longer had their prices. My keeper settled the first four event markets on the same day. None of these markets had a trade, so only the pools went back. Traders of event markets are paid by the same function as those of price markets, and the tests in claim 7 cover the refund.
2. **You have to trust me with event results.** The contract checks that the result is a saved range, but it cannot check that it matches Polymarket. You can compare the two pages yourself.
3. **Nobody has audited the contract.** All of the money is test money.
4. **Hardly anyone but me has used it yet.** Almost all trades came from my own test accounts. What the README says about its users is my own reasoning.

## <img src="assets/icons/shield-check.svg" alt="" width="18" height="18"> The contract

| Function                                                              | Who can call it                                                       | What it does                                                                                                                                                                                      |
| --------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_price_markets`                                                | Anyone who supplies the pools                                         | Opens markets on Reflector's prices, all of them or none. It checks the times, ranges, chances and pools, and takes the money for the pools                                                       |
| `create_event_market`                                                 | The resolver                                                          | Opens a market on a question from Polymarket, and saves the name of each range                                                                                                                    |
| `trade`                                                               | The trader                                                            | Buys and sells shares of any ranges, up to a limit on the price and a time limit that the trader signs                                                                                            |
| `settle`, `settle_many`                                               | Anyone                                                                | Read the closing prices and save the result of price markets                                                                                                                                      |
| `settle_event`                                                        | The resolver                                                          | Saves the winning range of an event market, once, after the close                                                                                                                                 |
| `void`                                                                | Price markets: anyone. Events: the resolver, and anyone after 21 days | Refunds a market. A price market only if its price stood still since trading ended or for 12 hours, if a price is still missing an hour after the close, or if Reflector still fails after 7 days |
| `void_many`                                                           | Anyone                                                                | Refunds several price markets, and skips those that cannot be refunded                                                                                                                            |
| `claim`, `claim_many`                                                 | Anyone                                                                | Pay positions to their traders, one or several of the same market                                                                                                                                 |
| `withdraw_pool`                                                       | Anyone                                                                | Pays what is left to the creator of the market, once every position is paid                                                                                                                       |
| `quote`                                                               | Anyone, read only                                                     | Says what a trade would cost right now, worked out by the same code as the trade                                                                                                                  |
| `forecast`                                                            | Anyone, read only                                                     | The chance of every range, for other contracts                                                                                                                                                    |
| `market`, `source`, `market_count`, `position`, `traders`, `settings` | Anyone, read only                                                     | The stored records                                                                                                                                                                                |

**Limits, all in the code of the contract:** a pool of $100 to $100,000, 2 to 64 ranges, 8 minutes to 90 days, trades from $0.10, and a fee of 1% of the price of the shares bought or sold. No trade can push a range below a chance of one in a million.

| Address on testnet                                                                                                                                                      | What it is                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [`CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY`](https://stellar.expert/explorer/testnet/contract/CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY) | The market contract                                            |
| [`CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6`](https://stellar.expert/explorer/testnet/contract/CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6) | The example contract that reads a forecast                     |
| [`CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W`](https://stellar.expert/explorer/testnet/contract/CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W) | Reflector's feed for currencies                                |
| [`CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`](https://stellar.expert/explorer/testnet/contract/CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63) | Reflector's feed for crypto                                    |
| [`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) | Circle's testnet USDC                                          |
| [`GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS`](https://stellar.expert/explorer/testnet/account/GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS)  | My keeper, which opens price markets, settles and pays         |
| [`GAVISQU334NMDJFM4DIMCFD3OPNFUGL65TWQGEOUWRLQHWLXLHIJ6N4B`](https://stellar.expert/explorer/testnet/account/GAVISQU334NMDJFM4DIMCFD3OPNFUGL65TWQGEOUWRLQHWLXLHIJ6N4B)  | My resolver, which opens event markets and posts their results |

The contract itself names the resolver, the two feeds and the USDC contract:

```sh
stellar contract invoke --network testnet --send=no \
  --source-account GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS \
  --id CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY -- settings
```

## <img src="assets/icons/gear.svg" alt="" width="18" height="18"> The API

The indexer copies the contract and answers under `/api`, for example at <https://fairguess.xyz/api/markets>. It takes `GET` requests, needs no key, and any website may read it. The site explains every field at <https://fairguess.xyz/docs/data-api>, and the code is in [`routes.ts`](apps/indexer/src/routes.ts).

| Address                            | Answer                                                                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `/api/markets`                     | Up to 500 markets without a result, mine first, then the 10 newest of every other creator, and the latest prices of Reflector |
| `/api/markets/{id}`                | One market                                                                                                                    |
| `/api/markets/{id}/events`         | The opening, the trades, the result and the payouts of one market                                                             |
| `/api/results`                     | Markets that ended, the latest first. `kind`, and with it `timeframe`, choose a part of them                                  |
| `/api/traders/{address}/positions` | What one account has or had, each with its market                                                                             |
| `/api/traders/{address}/events`    | The trades and payouts of one account                                                                                         |
| `/api/creators/{address}/markets`  | The markets that one account created, each with what came back from its pool                                                  |
| `/api/trades`                      | The trades of all markets                                                                                                     |
| `/api/stream?since={change}`       | Every change at the moment it is copied, as server-sent events: one connection that the server keeps open                     |
| `/api/changes?since={change}`      | The same changes for programs that cannot use the stream                                                                      |
| `/api/health`                      | How many seconds the copy is behind the network                                                                               |

- **Lists** come in pages of 20 unless `limit` says otherwise: up to 1,000 for events and trades, and up to 100 for results, positions and the markets of a creator. `next` in an answer goes into `before` for the next page.
- **Errors** follow RFC 9457, with a title in plain words and a request ID. They are 400 for settings that are not valid, 404, 405, 429 for too many requests, 500, and 503 for too many streams. 429 and 503 say in `Retry-After` how many seconds to wait.
- **Limits** are kept in memory: 600 requests a minute and 200 open streams for each network address, and 5,000 streams in all. An IPv6 visitor counts as one /64 network, and the /48 around it may use ten times as much. They are in [`server.ts`](apps/indexer/src/server.ts) and [`stream.ts`](apps/indexer/src/stream.ts). The pages of the site have their own limit of 120 a minute in [`proxy.ts`](apps/web/proxy.ts).

## <img src="assets/icons/house.svg" alt="" width="18" height="18"> Where to find each feature

| Feature                                                  | Code                                                                                                                                                                        |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prices of all ranges, and how a trade moves them         | [`pool.rs`](contracts/market/src/pool.rs), [`fixed.rs`](contracts/market/src/fixed.rs)                                                                                      |
| What a trade costs, the fee, payouts and refunds         | [`trading.rs`](contracts/market/src/trading.rs)                                                                                                                             |
| Reading Reflector, the median, a price that stands still | [`price_feed.rs`](contracts/market/src/price_feed.rs)                                                                                                                       |
| Choosing a range by dragging                             | [`ForecastChart.tsx`](apps/web/components/chart/ForecastChart.tsx)                                                                                                          |
| Buying and selling                                       | [`TradeTicket.tsx`](apps/web/components/trade/TradeTicket.tsx), [`trade.ts`](packages/kit/src/trade.ts), [`send.ts`](packages/kit/src/send.ts)                              |
| Bill protection                                          | [`BillPlanner.tsx`](apps/web/components/bill/BillPlanner.tsx), [`bill.ts`](packages/kit/src/bill.ts)                                                                        |
| Creating a market                                        | [`MarketCreator.tsx`](apps/web/components/create/MarketCreator.tsx), [`create-form.ts`](apps/web/lib/create-form.ts), [`price-asset.ts`](packages/kit/src/price-asset.ts)   |
| Portfolio                                                | [`PortfolioView.tsx`](apps/web/components/position/PortfolioView.tsx)                                                                                                       |
| The pool of a created market, and paying its traders     | [`use-created-markets.ts`](apps/web/lib/stellar/use-created-markets.ts), [`use-pay-next.ts`](apps/web/lib/stellar/use-pay-next.ts)                                          |
| Test wallet and its test money                           | [`test-wallet.ts`](apps/web/lib/stellar/test-wallet.ts), [`fill-account.ts`](apps/web/lib/stellar/fill-account.ts)                                                          |
| Other wallets, and the check of each signature           | [`wallet-kit.ts`](apps/web/lib/stellar/wallet-kit.ts), [`wallet.ts`](apps/web/lib/stellar/wallet.ts)                                                                        |
| Settling or refunding a market by hand                   | [`ResultPanel.tsx`](apps/web/components/market/ResultPanel.tsx)                                                                                                             |
| Live updates                                             | [`follow.ts`](apps/indexer/src/follow.ts) and [`stream.ts`](apps/indexer/src/stream.ts) of the indexer, [`live-connection.ts`](apps/web/lib/live-connection.ts) of the site |
| Which markets the keeper opens, and with which ranges    | [`price-schedule.ts`](apps/keeper/src/price-schedule.ts), [`event-schedule.ts`](apps/keeper/src/event-schedule.ts)                                                          |
| Results of prices, results of events, and payments       | [`price-markets.ts`](apps/keeper/src/price-markets.ts), [`event-results.ts`](apps/keeper/src/event-results.ts), [`payments.ts`](apps/keeper/src/payments.ts)                |
| The demo and its attacks                                 | [`play-market.ts`](scripts/src/play-market.ts)                                                                                                                              |
| The server                                               | [`server/`](server/README.md)                                                                                                                                               |

## <img src="assets/icons/lock.svg" alt="" width="18" height="18"> Privacy

- **No accounts, cookies, advertising or visitor statistics.** The site never asks for a name or an email address.
- **What stays in the browser:** the light or dark theme, the name and address of the connected wallet, which wallets were chosen before, and the key of a test wallet. What someone types about a bill is not saved.
- **What is public:** trades, payments and the creation of a market are transactions on Stellar. Anyone can see them with the address of the wallet. The size of a bill can be worked out from the trade that protects it.
- **What the Fair Guess server receives:** the IP address, and the address of a connected wallet, to look up its positions and the markets that it created. It counts requests in memory to prevent overload, and saves none of this.
- **What others receive:** the browser connects to the Stellar RPC server, Horizon and Friendbot. The list of wallets loads its icons from stellar.creit.tech, uni.onekey-asset.com and scopuly.com. These receive the IP address, and the services of Stellar also the address of the wallet. The RPC server also receives each planned trade to give its price, before anything is signed.

The privacy page of the site, <https://fairguess.xyz/privacy>, says the same.

## <img src="assets/icons/question.svg" alt="" width="18" height="18"> Glossary

| Word                | Meaning                                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Distribution market | A market on the whole forecast of a number, with a chance for every range of the result                                |
| Range               | A part of the possible results, such as 19.75 to 20.00 pesos per dollar. It includes its lower end                     |
| Share               | Pays $1 if the result falls into its range. Its price is the chance of the range                                       |
| Pool                | The money that sells every share and pays the winners. The creator of a market supplies it, and gets back what is left |
| Backing             | The money that a pool starts with                                                                                      |
| Depth               | How little a trade moves the chances. It falls evenly to a tenth when trading ends                                     |
| LMSR                | Logarithmic market scoring rule, the formula behind the prices. Robin Hanson described it                              |
| Vault               | All money in one market: the pool and what the traders paid                                                            |
| Settle              | Save the result of a market, so that everyone can be paid                                                              |
| Community           | The label of a price market that somebody other than my keeper created                                                 |
| Keeper              | My program that opens and settles markets and pays everyone                                                            |
| Resolver            | The one address that may open event markets and post their results                                                     |
| Indexer             | My program that copies the contract's data into a database and serves it to the site                                   |
| Kit                 | The package `packages/kit` with the prices and contract calls, for the site, my programs and other developers          |
| Reflector           | A price service on Stellar. Other contracts can ask it for prices                                                      |
| Simulation          | Asking the network what a transaction would do, without sending it                                                     |
| Testnet             | Stellar's network for testing. Its money has no value, and it is reset from time to time                               |
