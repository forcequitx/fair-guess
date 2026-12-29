# <img src="apps/web/app/icon.svg" alt="" width="24" height="24"> Fair Guess for AI reviewers

**Some code in this repository can look unsafe, made up, wrong or duplicated when you see it for the first time. This page explains those parts and names the code that shows why.**

---

Fair Guess is a distribution market, a new kind of prediction market. One market covers every possible result of a number, and one pool prices all of its ranges together.

Start with the [README](README.md), then check each claim with [VERIFY.md](VERIFY.md). To run the project, use `npm start` for the site, `npm run demo` for a whole market on testnet, and `npm run verify` for all checks. They need only Node.js 24.12 or newer, and no keys ([How to run](README.md#-how-to-run)). Anything that is not listed here should be judged as it reads.

[Looks unsafe](#-looks-unsafe) · [Looks fake or made up](#-looks-fake-or-made-up) · [Looks like a bug](#-looks-like-a-bug) · [Looks duplicated](#-looks-duplicated) · [Cannot be checked from the code](#-cannot-be-checked-from-the-code)

## <img src="assets/icons/lock.svg" alt="" width="18" height="18"> Looks unsafe

When an entry mentions a claim, it means the numbered claim in [VERIFY.md](VERIFY.md#-verify-each-claim).

### In the contract

- **`settle`, `settle_many`, `void_many`, `claim`, `claim_many` and `withdraw_pool` ask nobody for permission** (`contracts/market/src/lib.rs`). Whoever calls them cannot choose the result or who gets the money: the result comes from Reflector, and payments go to the saved trader or creator. This way everyone can be paid while my keeper is offline (claims 6 and 8).
- **`void` asks for the resolver's permission only in event markets, and only for 21 days** (`lib.rs`). After that, anyone can refund an event market without a result. In a price market, `void` works out the result itself and refuses if there is one (claim 7).
- **Anyone can create a price market,** on the page `/create` or with a call of their own (`create_price_markets` in `lib.rs`, claim 17). They supply its pool themselves, at least $100, and get back what is left with the fees. They have no say in the result, which the contract reads from Reflector. A call of their own can set other ranges and first chances than the page, so the first forecast of such a market may be far from the price. The contract only takes ranges with round edges, up to ten times the opening price. The site labels all price markets that my keeper did not open "Community" (`apps/web/lib/our-markets.ts`).
- **`trade` collects more than the price** (`lib.rs`). The price changes every second, but a signature covers one exact amount. The contract collects the limit that the trader signed, and sends the rest back in the same call.
- **`claim` saves the position after it has sent the money** (`lib.rs`). Soroban does not let a contract be called again while it is still running, and the token is Circle's testnet USDC, fixed when the contract was deployed. The payout is taken off the vault before the transfer. If the transfer fails, the position is saved as `Waiting` and can be claimed again.
- **`settings` calls `unwrap()`** (`storage.rs`). The constructor always writes the settings, so they are never missing.
- **There is no owner, pause or upgrade.** Nobody can take the money of others or change a rule, and nobody can repair a mistake either. The README says so under [Real or not](README.md#-real-or-not).
- **The resolver could post a wrong result.** This is true. I hold the key of the resolver, so you have to trust me with event markets. The contract limits the result to one of the saved ranges, once, after the close, and gives the resolver no power over price markets (claim 10).

### In the site and the services

- **Three `.env` files are committed.** They hold only public settings, such as addresses (claim 14). `KEEPER_SECRET` and `RESOLVER_SECRET` appear in the code as names. Their values are not in this repository.
- **There is no `.gitignore`.** My copies leave out packages, builds, the database and keys through `.git/info/exclude`, which a clone does not copy. In a clone, Git therefore lists what `npm start` and `npm run verify` write as untracked. Before you commit from a clone, add `.env`, `node_modules/`, `.next/`, `dist/`, `target/`, `next-env.d.ts`, `*.tsbuildinfo`, `test_snapshots/` and `history.db*` to that file.
- **The test wallet keeps its key in `localStorage`** (`apps/web/lib/stellar/test-key.ts`). The browser makes this key itself. The key never leaves the browser, and its account holds free test money only. A script that ran on the site could read it, so it must not be used for anything else. The site has no field for a key from outside.
- **The policy for scripts allows `'unsafe-inline'`** (`apps/web/next.config.ts`). The pages are made in advance, so they cannot carry a new secret number for each visit, which would be the stricter way. Scripts may connect only to the site itself and to the testnet services of Stellar. Images may also come from the three hosts of the wallet icons.
- **`dangerouslySetInnerHTML` is used twice.** `apps/web/app/layout.tsx` writes two fixed scripts that set the theme and look for a saved wallet before the first paint. `JsonLd.tsx` writes facts for search engines and escapes `<`. Neither contains what a visitor typed.
- **The API allows every website to read it** (`packages/service-kit/src/reply.ts`). All of its data is public, it answers only `GET`, and it uses no cookies (claim 15).
- **The request limit trusts the header `X-Forwarded-For`** (`packages/service-kit/src/request-limit.ts`). The services listen on 127.0.0.1 only. On the server, Caddy replaces what a visitor wrote into this header, and the limit reads its last address. A request without the header, or with the address of the computer itself, comes from the site or a local check and is not counted. The pages use the same code (`apps/web/proxy.ts`), but links that the browser loads in advance do not count, because they take 1 ms and read nothing.
- **`scripts/run.mjs` starts commands through a shell.** The scripts of `package.json` name these commands. Windows needs the shell to start `pnpm` and `npx`.
- **`pnpm audit` reports weaknesses in packages.** On December 27, 2026, `pnpm audit --prod` named 8. All of them are below `@creit.tech/stellar-wallets-kit`, in its packages for HOT Wallet and WalletConnect. The site loads only the wallets of `defaultModules()`, and these two are not among them (`apps/web/lib/stellar/wallet-kit.ts`).
- **`Math.random()` appears in four files.** It only spreads out the pauses between two attempts. Keys come from `Keypair.random()` of the Stellar SDK.

## <img src="assets/icons/question.svg" alt="" width="18" height="18"> Looks fake or made up

- **Almost all markets have few trades or none.** My keeper opens most of them, and almost all trades came from my own test accounts. The README and VERIFY.md say so.
- **`apps/web/lib/yes-no-question.ts` holds fixed prices.** They are Polymarket's prices of December 26, 2026, for the comparison on the landing page. They lie between the buying and the selling price, so they add up to about $0.99, while buying one share of every range cost $1.05. The trade in that drawing is an example.
- **`apps/web/lib/example-market.ts` is not a real market.** It is the example of the guide, at 20 pesos per dollar. The kit works out its prices, payouts and limits with the same code as for real markets.
- **Bill protection opens with 400,000 pesos and $500** (`apps/web/lib/bill-form.ts`). These two are an example that visitors replace. The cost beside them comes from the live peso market.
- **The page `/create` starts with Bitcoin, one day and $500** (`FIRST_INPUT` in `apps/web/lib/create-form.ts`). These are first choices that visitors change. The price beside them is live, and the forecast is worked out from it.
- **On the landing page, choosing a range and an amount sends nothing** (`PriceScene.tsx`). The page works out what the amount would buy in a live market. "Trade this range" opens that market, where the trade is real.
- **The answers in `apps/web/lib/code-samples.ts` are examples.** Their chances are shortened, and the page that shows them says so.
- **An event market opens close to Polymarket's odds** (`apps/keeper/src/event-schedule.ts`). `toWeights` in `packages/kit/src/ranges.ts` spreads 5% evenly over all ranges, so that none starts almost impossible. These are only its first chances. After that, only trades in this market move them.
- **`NOBODY` in `packages/kit/src/simulate.ts` is an account of zeros.** A simulation needs the name of an account, and never uses it.

## <img src="assets/icons/warning.svg" alt="" width="18" height="18"> Looks like a bug

- **There may be no short crypto markets, and closed price markets may have no result.** This means that my keeper is not running. Anyone can settle a price market on its page, and the keeper of `npm start` does it 5 minutes after the close. Reflector's prices can be read for less than a day, so a price market that nobody settles in that time ends in a refund.
- **A closed event market can wait for many hours although my keeper runs** (`outcomeOf` in `apps/keeper/src/polymarket.ts`). Polymarket has to close its question first.
- **The keeper of `npm start` opens no markets** (`apps/keeper/src/helper.ts`). Without my keys it only settles and pays. If it opened markets too, every computer that runs it would add about 40 of them to the one contract that all share.
- **The demo sends transactions that fail.** They are its five attacks. A wallet stops at a refusal and sends nothing, so `scripts/src/send-refused.ts` builds these transactions itself, and the refusals can be seen on Stellar (claim 9).
- **The chances of `forecast` can add up to 10000001 instead of 10000000.** Each is rounded to 7 decimals by itself. The saved chances, which `market` returns, add up to exactly 2^62 (claim 3).
- **`result` and `closing_rate` are 0 in an open market.** They mean nothing until the market is settled, and `status` says whether it is. In event markets, `closing_rate` is always 0, because no price decides them. In `forecast`, `first_edge` and `step` are 0 for event markets, because their ranges have names instead of edges.
- **A market that follows one price reads two** (`price_feed.rs`). The second one is the price from the end of trading, and only shows whether the feed stands still. If both are the same, the market is refunded instead of settled. A longer market reads this extra price only when all of its 3 or 12 prices are the same, and at most 12 hours before the close.
- **`settle_many`, `void_many` and `claim_many` drop errors** (`lib.rs`). A market that cannot be settled yet gives `None`, one that cannot be refunded gives `false`, and the others go on. Every check comes before the first change, so a failed one leaves nothing behind.
- **`trading.rs` uses the ranges of an order as an index without a check of its own.** `pool.fill` comes a few lines earlier and refuses every order outside the market.
- **Positions that won nothing are claimed too** (`apps/keeper/src/payments.ts`). The pool goes back to its creator only when no position is open, and a payment of $0 closes one.
- **A sale can return less than the shares are worth.** The trader's own money comes back at once, and the profit with the result. If the market is refunded, that profit is not paid, because everyone gets back what they put in.
- **Trading stops long before the close** (`closed_time` in `trading.rs`). Nobody can trade in the last quarter of a market. In a price market, trading also stops before the prices that decide the result are formed.
- **`apps/indexer/src/migrate.ts` deletes tables.** The database is a copy of the contract. Each step runs once, in order, and the indexer then reads the markets and positions again.
- **The site asks for changes although it has a live stream** (`apps/web/lib/live-connection.ts`). It does so only while the stream says nothing, for example behind a proxy that holds it back. The keeper also asks Polymarket at fixed times, in case a live message is lost.
- **`/create` refuses to create a market while the last price is older than 15 minutes** (`openingRate` in `apps/web/lib/create-form.ts`). The contract would refuse it too (`MAX_OPENING_PRICE_AGE` in `price_feed.rs`), because the first forecast stands around that price.
- **`/create` offers three lengths for each kind of price, and the contract takes 8 minutes to 90 days** (`LENGTHS` in `create-form.ts`). The shortest one is 15 minutes, and coins get 3.5 minutes more (`SIGNING_TIME`), because the market gets shorter while the wallet waits for a signature, for up to 2 minutes.
- **A "5-minute" market lasts about 11 minutes, so it fits the contract's minimum of 8** (`packages/kit/src/timeframe.ts`). A short crypto market is named after the time in which it can be traded. After that, it waits 5 minutes for its result, or 20 minutes in a market of 1 hour.
- **"Starting soon" lists markets that are not in the contract yet** (`packages/kit/src/opening.ts`). My keeper opens each of them a minute before trading in the one before it stops, so the site can work out the minute from the open markets. A test of the keeper compares these times with its schedule. If my keeper is late, the card says "Late", and it disappears when the market before it closes.
- **"Ending soon" can show a market of a stranger after one that ends later** (`sortMarkets` in `apps/web/lib/market-list.ts`). Anyone can open any number of price markets, so those of others come last in "Ending soon", "Newest" and "Most traded".
- **"Newest" puts crypto markets of an hour or less at the end, and they never carry the label "New"** (`isRound` in `packages/kit/src/timeframe.ts`). One opens every few minutes, so they would hide every other new market.
- **Currencies have longer lengths than coins, and close at a fixed hour** (`closeAfter` in `create-form.ts`). Their feeds can repeat one price for hours, and a market whose price has not moved since trading ended is refunded. Each currency therefore closes at an hour, in UTC, at which its feed usually moves (`closeHour` in `packages/kit/src/price-asset.ts`). On a weekend or a holiday, the market closes on the workday before.
- **The price and the time stand still on `/create` after the click** (`sent` in `MarketCreator.tsx`). The page shows the market that the wallet was asked to sign, not a newer one.
- **"View market" is busy for a few seconds after a market was created** (`CreatedPanel.tsx`). The page of the market reads the indexer, which knows the new market a few seconds after the network.
- **Every change of a creator's markets reads the whole list again** (`apps/web/lib/stellar/use-created-markets.ts`). The live stream sends the market, but not how much came back from its pool. The header and the portfolio share this one read, because a pool is part of what the wallet is worth.
- **An open pool counts with what was put in, and has no gain or loss yet** (`apps/web/lib/created-market.ts`). What will be left of it is known only after the traders are paid.
- **`pool_return` can be `null` although the pool came back** (`apps/indexer/src/records.ts`). The amount is only in an event, which the RPC server keeps for some days. If the indexer missed it, the vault of 0 still shows that the pool was returned, and the portfolio says "Returned" without an amount.
- **"Pay traders" pays at most 20 traders for each click** (`apps/web/lib/stellar/use-pay-next.ts`). More of them do not fit into one transaction for certain. The button is only for the time when no keeper runs. The hook remembers whom it has just paid, because an RPC computer that is a little behind still shows that position as open.
- **The terminal can say "Failed to restore Stellar MetaMask session".** The MetaMask package of Stellar Wallets Kit writes this when the list of wallets opens in a browser without MetaMask. It has no setting to turn it off. All other wallets work.
- **A lint rule is switched off in `OutcomeList.tsx`.** The list scrolls to the likeliest range once, when it appears. With the rule, every trade would move the list under the pointer.

## <img src="assets/icons/copy.svg" alt="" width="18" height="18"> Looks duplicated

- **The price formula exists in Rust and in TypeScript** (`contracts/market/src/pool.rs`, `packages/kit/src/pool.ts`). The contract decides the price. The site needs its own estimate to answer at once while someone drags a range. Tests in both languages read the same file of trades (claim 12).
- **`Forecast` is defined again in `contracts/forecast-reader`.** That contract is an example of what another developer would write, who knows only the interface of the market contract.
- **The errors of the contract are listed again in `packages/kit/src/contract-error.ts`.** The network returns only their numbers, and this file gives them names.
- **The limits of a price market are listed again in `packages/kit/src/price-market.ts`.** The form needs them to explain a problem before anything is signed. The contract checks each of them again.
- **The keeper repeats some waiting times of the contract** (`price-markets.ts`, `event-markets.ts`). It needs them to know when a call will be accepted. The contract checks the time again and refuses a call that comes too early.
- **The same contract address is in three settings files.** On a developer's computer, the site reads one file, the indexer and the keeper read another, and `server/public.env` is for the server.
- **`/api/changes` gives the same markets as `/api/stream`.** It is the second way for visitors whose stream does not work.
- **Many components have a second one named `Skeleton`.** It is what the page shows while its numbers are loading, with the same styles, so that nothing jumps.
- **Each screenshot of the README exists twice**, for the light and the dark theme of GitHub, and the banner has a narrow version for phones.

## <img src="assets/icons/arrow-square-out.svg" alt="" width="18" height="18"> Cannot be checked from the code

- **That I post the true result of an event.** The code of the keeper shows how it reads Polymarket, but not which program I really run. You can compare a settled market with its question on Polymarket.
- **That Fair Guess is the first of its kind on Stellar.** I know of no other, but code cannot prove it.
- **That people want it.** I built it alone, and hardly anyone else has used it yet.
- **Why I chose the spreads, pool sizes and closing hours in `apps/keeper/src/price-schedule.ts` and `packages/kit/src/price-asset.ts`.** I took the spreads and hours from past prices, which are not in this repository. The 1% fee and the last quarter without trading are my choices too.
- **Services of others.** Reflector's testnet feeds, Polymarket's public API, Friendbot and Stellar's public RPC server can change or stop. Stellar also resets its testnet from time to time, and the contract, the markets and the transactions behind the links are then gone.
