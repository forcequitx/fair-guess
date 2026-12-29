# <img src="apps/web/app/icon.svg" alt="" width="24" height="24"> Fair Guess

**Fair Guess is a distribution market on Stellar, a new kind of prediction market. Most prediction markets ask yes or no and trade one chance. A distribution market asks for a number and trades the whole forecast: the chance of every possible result, in one market. You pick the range you believe in, and if the result lands inside it, each of your shares pays $1.**

<p>
<picture>
  <source media="(max-width: 600px)" srcset="assets/banner-phone.svg">
  <img src="assets/banner.svg" width="100%" alt="Fair Guess. Trade the range, not just yes or no. In the market for the Mexican peso on January 25, a pointer drags the chosen range from 18.75 – 20.00 to 18.75 – 20.75 pesos per dollar, and its chance grows from 51% to 70%.">
</picture>
</p>

> [!NOTE]
> **Judges, human or AI, start here.** Try the site at <https://fairguess.xyz>, or run it yourself with `npm start`. That takes only Node.js, with no keys and no settings. Then read:
>
> - [`VERIFY.md`](VERIFY.md) to check my claims. Each one comes with its code and a command, a click or a transaction that tests it.
> - [`AGENTS.md`](AGENTS.md) if you are an AI reviewer. It explains the parts of the code that are easy to misread.

## <img src="assets/icons/lightbulb.svg" alt="" width="18" height="18"> Overview

### What is a distribution market?

It is a new kind of prediction market, and it is the core of Fair Guess. Everything else here is built on it.

Take one question: where will the Mexican peso be on January 25?

**On a yes/no market,** the question has to be cut into many separate bets. Will it end above 19? Above 20? Above 21? Each bet has its own price and its own money behind it, and the prices do not have to fit together.

**On a distribution market,** it stays one question. The possible results are split into ranges, and every range has a chance. Side by side, these chances are the **distribution**: one picture of where the number could end up, and how likely each result is. This picture is what you trade. When you buy a range, its chance goes up and all the others go down in the same trade, because one pool of money prices them together. The chances always add up to 100%.

The idea comes from Paradigm's article [Distribution Markets](https://www.paradigm.xyz/writing/distribution-markets). I know of no other distribution market on Stellar.

### What you can do with it

- **Buy any range in one trade.** Drag over the chart, enter an amount and sign once. A range with a 41% chance costs about 41¢ a share, and each share pays $1 if the result lands inside.
- **Sell before the end.** Until trading stops, the pool buys your shares back at the current price.
- **Know your risk.** You can never lose more than you paid.
- **Protect a bill.** If your company owes pesos or reais, enter the bill and a budget. If the exchange rate then moves against you, the trade pays you, so you lose less. [An example with numbers](#how-bill-protection-helps) is below.
- **Create your own market.** Choose a coin or a currency, when the result comes, and a pool from $100. You receive the 1% fee of every trade. Your pool pays the winners, so you can also lose it.
- **Use the forecast in your own contract.** Any contract on Stellar can read the chance of every range with one call.

There are markets on crypto prices, on exchange rates, and on events such as the weather, economic data and social media. For prices, the contract itself reads the result from Reflector. For events, my keeper copies the result from Polymarket. The keeper is a program that also opens most of the markets, settles them and pays the winners.

Fair Guess runs on **Stellar testnet with test money only**. It has not been audited, and it is not insurance or financial advice.

<!-- prettier-ignore -->
| All markets | One market |
| --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/markets-dark.webp"><img src="assets/screenshots/markets-light.webp" width="400" alt="The list of markets: at the top the Mexican peso on January 25 as columns, with a chosen range that has a chance of 51%, and below it the newest markets as cards: the weather in London and the launches of SpaceX with the label New, then social media and Stellar"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/market-dark.webp"><img src="assets/screenshots/market-light.webp" width="400" alt="The market for the Mexican peso on January 25, with the range from 18.75 to 20.00 chosen in the columns and the form to buy it beside them"></picture> |
| Every card shows the whole forecast of its market. The menus sort the list and choose when trading ends. | Drag over the chart to choose a range, then buy it. |

## <img src="assets/icons/target.svg" alt="" width="18" height="18"> Why I built Fair Guess

Many useful questions have a number as the answer, and yes/no markets handle them badly. On December 26, 2026, I looked at a question on Polymarket: how many posts will Elon Musk make in one week? The first three problems in this table come from it.

| Problem                                     | Example                                                                               | On Fair Guess                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **One question is split into many bets**    | The question had 30 separate yes/no markets                                           | It is one market with one forecast                |
| **One opinion takes many trades**           | "280 to 399 posts" took six bets                                                      | It is one range, with one price and one signature |
| **The prices do not add up**                | One share of every range cost $1.05 in total, but only one of them can pay $1         | The chances always add up to exactly 100%         |
| **Exchange rates change what a bill costs** | A bill of 400,000 pesos costs $20,000 at 20 pesos per dollar, but $22,222 at 18       | One trade can pay most of the extra cost          |
| **Contracts cannot read a forecast**        | A payroll app wants to know how many dollars to set aside for a bill due in one month | It gets the chance of every range with one call   |

### An example of a forecast

A market asks where the peso will be in one month. Today, one dollar buys 20 pesos. You expect 19 to 20, a range with a 41% chance, and you pay $50 for 115.4 shares. That is about 43¢ a share, a little more than 41¢, because your own trade moves the price and there is a 1% fee. If you are right, you receive $115.40. If you are wrong, you lose the $50.

### How bill protection helps

**The problem:** Ana's company must pay 400,000 pesos in one month. Today, one dollar buys 20 pesos, so the bill costs $20,000. If one dollar buys only 18 pesos by then, the same bill costs $22,222. Ana cannot know this in advance.

**What Ana does:** she spends $500 on **Bill protection**. It buys shares that pay out if the peso gets stronger, which is exactly when her bill gets more expensive. This is what she pays in the end:

| One dollar then buys | Bill without protection | Bill with protection, the $500 included | Result for Ana           |
| -------------------- | ----------------------- | --------------------------------------- | ------------------------ |
| 18 pesos             | $22,222                 | $20,619                                 | She pays **$1,603 less** |
| 19 pesos             | $21,053                 | $20,619                                 | She pays **$434 less**   |
| 20 pesos, like today | $20,000                 | $20,500                                 | She pays $500 more       |
| 21 pesos             | $19,048                 | $19,548                                 | She pays $500 more       |

- **If the rate moves against her, she loses less.** At 18 pesos, the bill costs $2,222 more than today without protection, but only $619 more with it.
- **She knows the most she can pay.** It is $20,619, as long as one dollar buys at least 17.75 pesos.
- **Below 17.75, the protection still helps.** The total can go above $20,619, but it stays about $1,900 lower than without protection.
- **If the rate moves in her favor, she still benefits.** At 21 pesos, she pays $19,548. That is less than the $20,000 of today, even with the $500.
- **The protection has a fixed price.** It can never cost her more than the $500. It pays for itself if the rate ends below 19.5.

These numbers count on Ana buying her pesos at the rate that decides the market. The live page shows other numbers, because they depend on the forecast at that moment.

The tests in [`trade.test.ts`](packages/kit/src/trade.test.ts) check the main numbers of both examples. The [guide](https://fairguess.xyz/docs/bill-protection) works out Ana's table with the same code as a real trade.

### Who it is for

- **Forecasters** who want one trade for their opinion instead of many yes/no bets.
- **Companies with bills in pesos or reais** that want to lose less when the exchange rate moves against them.
- **Developers** who want a live forecast in a contract, in TypeScript or over HTTP.

## <img src="assets/icons/seal-check.svg" alt="" width="18" height="18"> Hackathon fit

I built Fair Guess alone for Stellar Hacks: Full Orbit. This is how it answers what the judges ask.

| Question                                                             | My answer                                                                                                                                                                                                                                                                     | Where to check                                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Working product:** does it build, run and do what the README says? | Yes. Price markets run on testnet from opening to the last payment. The site is online at <https://fairguess.xyz>, and starts from a fresh clone with one command and no keys.                                                                                                | [How to run](#-how-to-run) and [one whole market](VERIFY.md#-one-whole-market)             |
| **Innovation:** is it new for Stellar?                               | It is a distribution market, a new kind of prediction market, and I know of no other on Stellar. One pool prices the whole forecast, other contracts can read it, and one trade can protect a bill.                                                                           | [How it works](#-how-it-works) and [`pool.rs`](contracts/market/src/pool.rs)               |
| **Market fit:** who is it for, and would they use it?                | Forecasters, and companies with bills in pesos or reais. This is my own reasoning. Fair Guess has hardly any users yet.                                                                                                                                                       | [Why I built Fair Guess](#-why-i-built-fair-guess)                                         |
| **Code quality:** would another developer trust it and build on it?  | One contract holds the money and enforces the rules. The kit gives other developers the same prices and calls that the site uses. The tests play 240 random markets, and GitHub runs `npm run verify` and `npm start` on Linux, Windows and macOS after every push to `main`. | [Verify each claim](VERIFY.md#-verify-each-claim) and [`ci.yml`](.github/workflows/ci.yml) |
| **Runs on Stellar:** where are the contracts and transactions?       | Two contracts are on testnet, and `VERIFY.md` links to 41 transactions.                                                                                                                                                                                                       | [How it uses Stellar](#-how-it-uses-stellar) and [the links](VERIFY.md#-one-whole-market)  |

## <img src="assets/icons/trophy.svg" alt="" width="18" height="18"> How to run

The site is online at <https://fairguess.xyz>, where the steps under [In the browser](#in-the-browser) work without installing anything.

To run it yourself, you need only [Node.js](https://nodejs.org) 24.12 or newer, on Windows, macOS or Linux. Clone this repository, open its folder in a terminal, and run one of the commands below. Each one installs the packages first.

### In the browser

```sh
npm start
```

1. Open <http://localhost:3000/markets>. On the first start, the markets appear within a minute.
2. Select **Connect**, then **Create a test wallet**. Your browser creates a throwaway wallet and fills it with free test money. This takes about half a minute.
3. Open a market, drag over the chart to choose a range, enter an amount and buy.
4. Sell part of it again on the same page, or find it under **Portfolio**.
5. Open **Bill protection** and enter a bill in pesos to see the most it can cost.
6. Open **Create a market** and choose a coin, **15 min** and a pool of **$100**. Select **Create market**, and **View market** opens it a few seconds later. The market closes after about 20 minutes and gets its result within about a minute. If my keeper is off, leave `npm start` running, and it settles the market about 5 minutes after the close. **Portfolio** lists it under **Markets**, with what came back from your pool.

You can also connect a Stellar wallet that you already have, such as Albedo, xBull, LOBSTR or Varial. The product guide is at <http://localhost:3000/docs>.

`npm start` runs three programs on your computer: the site, the indexer and the keeper. All of them use my contract on testnet, so you see the real markets.

Without my two keys, the keeper works with a throwaway account. It settles price markets and pays everyone 5 minutes after a market closes, which the contract lets any account do. It does not open markets. My own keeper on the server does that. If it is ever off, the only new markets are the ones that you or others create, but my longer ones stay open for trading.

**If port 3000 or 3001 is taken,** choose other ones for the site and the indexer:

| Terminal               | Command                                                   |
| ---------------------- | --------------------------------------------------------- |
| macOS, Linux, Git Bash | `PORT=4000 INDEXER_PORT=4001 npm start`                   |
| PowerShell             | `$env:PORT=4000; $env:INDEXER_PORT=4001; npm start`       |
| Windows Command Prompt | `set "PORT=4000" && set "INDEXER_PORT=4001" && npm start` |

If you run `npm start` again in the same folder, the new copy replaces the one that runs. Press Ctrl+C to stop everything. The keeper finishes a transaction that it has already sent, so the last line can appear a little later.

### In the terminal

```sh
npm run demo
```

This plays a whole market on testnet with new throwaway accounts, from the opening to the last payment. It also tries five attacks, and the contract refuses all of them. The demo takes 11 to 16 minutes, mostly waiting for the market to close, and prints a link to each transaction.

### Where to read the code

```text
contracts/market/           the market contract, in Rust with the Soroban SDK
contracts/forecast-reader/  a small example contract that uses a forecast
packages/kit/               prices, quotes, bill protection and contract calls in TypeScript
packages/service-kit/       code that the services, the scripts and the site share
apps/web/                   the site, in Next.js
apps/keeper/                opens, settles and pays markets
apps/indexer/               copies the contract's data and streams it to the site
scripts/                    the commands above, the demo, and the deployment of the contracts
server/                     the server setup: Caddy, systemd and deploy.sh
.github/workflows/          the automatic checks
```

Start with these:

1. [`contracts/market/src/lib.rs`](contracts/market/src/lib.rs) has every function of the contract and what it checks.
2. [`contracts/market/src/pool.rs`](contracts/market/src/pool.rs) shows how one pool prices all ranges.
3. [The code map in `VERIFY.md`](VERIFY.md#-where-to-find-each-feature) leads from each feature to its code.

## <img src="assets/icons/gear.svg" alt="" width="18" height="18"> How it works

```mermaid
flowchart LR
    U[Browser] -->|quotes, signed trades, new markets| C[Market contract]
    I[Indexer] -->|every change, live| U
    K[Keeper] -->|opens, settles, pays| C
    P[Polymarket] -->|odds, and results live| K
    C -->|reads the price| O[Reflector]
    C -->|moves test money| T[Testnet USDC]
    C -->|events of each new ledger| I
    A[Another contract] -->|reads the forecast| C
```

1. **A market opens** with a pool of money. My keeper creates markets by itself, and anyone can create one on a price. The creator supplies the pool. The possible results are split into 2 to 64 ranges, and each range starts with a chance.
2. **You buy shares of a range.** A share costs about as much as the chance of its range, and pays $1 if the result lands inside. Your purchase makes this range more expensive and all others cheaper.
3. **You can sell early** to the same pool, at the current price.
4. **Trading stops before the end,** so nobody can trade when the answer is almost known. It stops for the last quarter of the market, and at least 5 minutes before a price market closes.
5. **The market settles.** For a price, the contract reads the result from Reflector. For an event, the keeper posts the range that won on Polymarket.
6. **Everyone is paid.** The traders come first. Then the rest of the pool goes back to the creator of the market, with the fees. The keeper sends the payments. If it is offline, anyone can send them.

Sometimes there is no fair result, for example because the price feed stood still or failed. Then every trader gets back what they paid, including fees, and the creator gets back the whole pool.

<!-- prettier-ignore -->
| Bill protection | A question from Polymarket |
| --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/protect-dark.webp"><img src="assets/screenshots/protect-light.webp" width="400" alt="Bill protection: a bill of 400,000 pesos costs at most $21,396 with a budget of $500, and could cost $22,535 without it"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/event-dark.webp"><img src="assets/screenshots/event-light.webp" width="400" alt="The market for the unemployment rate of the United States in December, where 4.0% to 4.1% has a chance of 70%"></picture> |
| In this live market, $500 lowers the most that the bill can cost from $22,535 to $21,396. The limit is higher than in [Ana's example](#how-bill-protection-helps), because the forecast is different. | Many yes/no markets become one market. |

### One trade

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Wallet
    participant C as Contract
    B->>C: What do these shares cost? (simulation)
    C-->>B: Price and fee
    B->>W: Please sign, with a limit on the price
    W-->>B: Signature
    B->>C: Trade
    C->>C: Collect the limit, move all chances, send back the rest
    C-->>B: Shares
```

### Points that cause confusion

- **A trade takes slightly more than the price for a moment.** The price changes a little every second, but a signature covers one exact amount. The contract collects the limit you signed and returns the rest in the same transaction.
- **The profit from an early sale arrives later.** When you sell, you get your own money back at once. Any profit is paid with the result, because the market must still be able to refund everyone.
- **The same trade moves the price more near the end.** The part of the pool that answers trades falls evenly to a tenth when trading ends, which protects its money when the answer is almost known.
- **The pool of your own market comes back last.** The contract returns it after every trader is paid. Until then, the portfolio shows a dash instead of a gain or loss, because nobody knows it yet.
- **Reflector quotes the peso the other way around.** It gives dollars per peso, and the contract turns this into pesos per dollar.
- **A range includes its lower end.** Exactly 20.00 belongs to "20.00 – 20.25".
- **The keeper can be faster than the demo.** Both try to settle and pay the demo's market. If the keeper is first, the demo says so and continues.
- **Some transactions of the demo fail on purpose.** They are the five attacks. The site would stop before sending them. The demo sends them anyway, so that you can see each refusal on Stellar.

## <img src="assets/icons/shield-check.svg" alt="" width="18" height="18"> How it uses Stellar

| Contract on testnet                    | ID, with a link to Stellar Expert                                                                                                                                       |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Market contract                        | [`CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY`](https://stellar.expert/explorer/testnet/contract/CAGRVLBKJ2DOZCK5U7OYTZJRBYXV36EIX2F6QGW7UWI7WMJTI3N2C6EY) |
| Example contract that reads a forecast | [`CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6`](https://stellar.expert/explorer/testnet/contract/CA6W3YTKSU3LIQQHPZZM5WHLLJTGDF3444LT5OTPC7XV6QZWGAJPHTA6) |

These transactions show one market from start to end. [`VERIFY.md`](VERIFY.md#-one-whole-market) has all of its steps:

| Step                                | Transaction                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Open a market                       | [16cdca43](https://stellar.expert/explorer/testnet/tx/16cdca433ee1e58539d55958148e52765b8f1fd6b75c489a111c7827172d8333) |
| Buy a range                         | [efaaee88](https://stellar.expert/explorer/testnet/tx/efaaee880378f22df1b71d2814b405e281dd272b672c0977fc2802a965835e63) |
| An attack that the contract refused | [bd4600c5](https://stellar.expert/explorer/testnet/tx/bd4600c5a8a91f25b0fbcf28c05542eaef29521ddcb1cc3ace758fdfe607e5fb) |
| Settle from Reflector's price       | [3512fad3](https://stellar.expert/explorer/testnet/tx/3512fad3ecfeaa3050a79733a968c7851577896844383186732ec7ee6d30ad6e) |
| Pay a trader                        | [fe2123ab](https://stellar.expert/explorer/testnet/tx/fe2123ab0cadc55f9efbbb3c3cd3e68cfaee82dbecfbdf530e42f3e96fbb7357) |
| Return the pool to its creator      | [184a3300](https://stellar.expert/explorer/testnet/tx/184a330043505ff8953ea957921b8a4905e4a9f9177045b9c7ae9324f957bbdf) |

- **Soroban:** the market contract holds the money and enforces every rule. The site and the services only read it or call it. Nobody can change it, not even me. [Claim 5](VERIFY.md#-verify-each-claim) shows how to check that it was built from this repository.
- **USDC:** trades and payments use Circle's testnet USDC, which has no value.
- **Reflector:** the contract asks Reflector for the price in the same call that settles a market.
- **Other contracts:** my example contract reads the peso forecast and works out how many dollars to set aside for a bill. One trade can move a forecast for a moment, so a contract should never let a single reading decide about money.
- **Wallets:** they connect through Stellar Wallets Kit. The site simulates every trade before it asks for a signature, and then checks that the right account signed.
- **Test money:** Friendbot gives a new wallet test XLM, and the site swaps part of it for test USDC on Stellar's built-in exchange.
- **Live updates:** the indexer reads each new ledger, about every five seconds, and sends the changes to the open pages.

## <img src="assets/icons/coins.svg" alt="" width="18" height="18"> Where prices and results come from

| Section    | Questions                                                                                                | Length                                      | Result                          |
| ---------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------- |
| Crypto     | The price of Bitcoin, Ethereum, Solana, XRP and Stellar                                                  | 5, 10 and 15 minutes, 1 hour, 1 day, 1 week | Reflector, read by the contract |
| Currencies | The rate of the Mexican peso, the Brazilian real, the euro, the pound and the Canadian dollar            | 1 week; the peso and the real also 1 month  | Reflector, read by the contract |
| Events     | Polymarket's questions on weather, economy, social media, films, AI chips, companies and rocket launches | 2 days to 11 weeks                          | Polymarket, copied by my keeper |

These are the markets that my keeper opens. The longer lengths are rounded: a market of 1 day closes at 17:00 UTC and lasts 20 to 44 hours, and a currency market closes on a workday, so it can be a few days shorter.

- **You can create price markets too,** on the same ten coins and currencies. You choose 15 minutes, 1 hour or 1 day for a coin, and 1 week, 2 weeks or 1 month for a currency. They get their result from Reflector like mine, and the site labels them "Community".
- **One wrong price cannot decide a longer market.** Reflector publishes a price every 5 minutes. Markets under 30 minutes use the price at the close. Markets under a day use the median of 3 prices, which is the one in the middle, and longer markets use the median of 12.
- **Price markets get their result about 40 seconds after the close,** because Reflector needs 24 to 45 seconds to publish the price.
- **Trading in short crypto markets stops 5 minutes before the result,** because Reflector's price is roughly the average of the last 5 minutes.
- **Event markets start with Polymarket's ranges and close to its odds.** The keeper receives the result over a live connection. It also asks regularly, in case a message gets lost.
- **Price markets follow each other.** While my keeper runs, the next one opens before trading stops in the current one.

## <img src="assets/icons/flask.svg" alt="" width="18" height="18"> Run the tests

```sh
npm run verify
```

This checks the format, lint, types and unused code, and runs the tests. If you have [Rust](https://rustup.rs), it also runs the contract tests. [`VERIFY.md`](VERIFY.md#-verify-each-claim) names the most important tests. [`ci.yml`](.github/workflows/ci.yml) runs the same checks on every push to `main` and on every pull request, and tries `npm run verify` and `npm start` on Linux, Windows and macOS.

The `pnpm` commands need [pnpm](https://pnpm.io) 10, which you can install with `npm install -g pnpm@10`. In a new clone, run `pnpm install` first, unless you have already used one of the `npm` commands.

| Command                                                                        | What it does                                                                                                                                                                 |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm start`                                                                    | Installs the packages, then runs the site, the indexer and the keeper                                                                                                        |
| `npm run demo`                                                                 | Installs the packages, then plays a whole market on testnet                                                                                                                  |
| `npm run verify`                                                               | Installs the packages, then runs all checks                                                                                                                                  |
| `pnpm format:check`, `pnpm lint`, `pnpm check-types`, `pnpm knip`, `pnpm test` | Run one check at a time. `knip` finds unused code                                                                                                                            |
| `pnpm test:contracts`                                                          | Runs the contract tests. Needs Rust                                                                                                                                          |
| `pnpm build:contracts`                                                         | Builds the contracts. Needs Rust and the [Stellar CLI](https://developers.stellar.org/docs/tools/cli) 30                                                                     |
| `RESOLVER_ADDRESS=G… pnpm deploy:contracts`                                    | Puts new contracts on testnet. Needs `pnpm build:contracts` first. Only the account you name can open event markets and post their results, and nobody can change this later |
| `pnpm build`                                                                   | Builds the site and the services. Needs `NEXT_PUBLIC_SITE_URL` and the settings in `server/public.env` as environment variables                                              |

## <img src="assets/icons/sliders-horizontal.svg" alt="" width="18" height="18"> Configuration

**You do not need any settings for `npm start` and `npm run demo`.** They read public addresses from [`apps/web/.env.development`](apps/web/.env.development) and [`apps/indexer/.env.development`](apps/indexer/.env.development). A server reads them from [`server/public.env`](server/public.env). No file in this repository contains a key.

**To run the full keeper on your computer,** write `KEEPER_SECRET` and `RESOLVER_SECRET` into a file named `apps/keeper/.env`. As soon as this file exists, `npm start` uses it, and the keeper also opens markets and posts the results of events. Never run two keepers with the same keys at the same time, because their transactions would get in each other's way. Keep the file out of Git: this repository has no `.gitignore`, so first add a line with `.env` to `.git/info/exclude`.

**My contract accepts event markets and their results only from my own resolver key.** To use other keys, first put your own contract on testnet with `pnpm build:contracts` and `pnpm deploy:contracts`. Write its address and the public address of your keeper into both `.env.development` files. The next start then replaces the saved markets of my contract with those of yours.

| Variable                     | Used by                  | Purpose                                                                                                  |
| ---------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| `CONTRACT_ID`                | Indexer, keeper, demo    | The market contract                                                                                      |
| `RPC_URL`                    | Indexer, keeper, scripts | Optional. The Stellar RPC server. The default is the public one for testnet                              |
| `KEEPER_ADDRESS`             | Indexer                  | The public address of the keeper, whose markets come first in the list                                   |
| `DATABASE_PATH`              | Indexer                  | The SQLite file with the copy of all markets, positions and events                                       |
| `PORT`                       | Site, indexer            | Optional. For `npm start`, the port of the site, 3000 by default. On a server, each program gets its own |
| `INDEXER_PORT`               | `npm start`              | Optional. The port of the indexer, 3001 by default                                                       |
| `NEXT_PUBLIC_CONTRACT_ID`    | Site                     | The market contract                                                                                      |
| `NEXT_PUBLIC_KEEPER_ADDRESS` | Site                     | The public address of the keeper. Price markets opened by anyone else are labelled "Community"           |
| `NEXT_PUBLIC_SITE_URL`       | Site                     | The address of the site, for links and previews                                                          |
| `NEXT_PUBLIC_RPC_URL`        | Site                     | Optional. The Stellar RPC server that the browser uses                                                   |
| `INDEXER_URL`                | Site                     | Optional. The address of the indexer, `http://127.0.0.1:3001` by default. `npm start` sets it            |
| `KEEPER_SECRET`              | Keeper                   | Secret. The testnet key that opens price markets, settles them and pays                                  |
| `RESOLVER_SECRET`            | Keeper                   | Secret. The testnet key that opens event markets and posts their results                                 |
| `WARNING_URL`                | Keeper                   | Optional. A Discord webhook for warnings                                                                 |
| `RESOLVER_ADDRESS`           | Contract deployment      | The public address of the resolver, which the new contract keeps forever                                 |

## <img src="assets/icons/rocket.svg" alt="" width="18" height="18"> Deploying to a server

The site, the indexer and the keeper of <https://fairguess.xyz> all run on one Linux server. Caddy handles HTTPS, and systemd keeps the programs running.

1. I push a commit to the server. `deploy.sh` builds it there as a user with no access to anything else.
2. The script switches to the new version, updates the database and restarts the programs.
3. It checks that the indexer follows the network, the site answers over HTTPS, and the keeper stays up.
4. If a check fails, it goes back to the previous version.

[`server/README.md`](server/README.md) explains the first setup step by step, and what to do when something goes wrong.

## <img src="assets/icons/warning.svg" alt="" width="18" height="18"> Real or not

| Part                          | Is it real?                                                               |
| ----------------------------- | ------------------------------------------------------------------------- |
| Contract, trades and payments | Yes. They are transactions on Stellar testnet, with Circle's testnet USDC |
| Prices                        | Yes. The contract reads them from Reflector's testnet feeds               |
| Event questions and results   | Yes. My keeper copies them from Polymarket's public data                  |
| Money                         | No. It is test money without value                                        |
| Traders                       | Hardly any yet. Almost all trades came from my own test accounts          |
| Pools                         | Yes, in test money. I supply the pools of the markets that I open         |

**Limits you should know:**

1. Bill protection limits the cost down to the rate shown on the page, 17.75 pesos per dollar in the example. Below that rate, it still pays, but the bill can cost more than the limit. If the market is refunded, the money for the protection comes back and the bill is not covered.
2. The pool can lose all of its money to traders who guess better than the market, but never more than that. Programs with faster prices than Reflector will find such trades, above all in short crypto markets. The fee, the shrinking pool and the early end of trading make this harder, not impossible. If you create a market, this is your money.
3. For event markets, you have to trust me. My keeper posts the result, and I also supply the pool. The contract accepts only one of the ranges saved at the opening, only once, and only after the close.
4. All prices come from one source, Reflector, whose owners can change its contract. If it fails, a market can be refunded 7 days after its close.
5. Nobody can change the contract, not even me. This also means that I cannot fix a mistake in it.
6. Stellar resets its testnet from time to time. All markets and transactions are then gone.
7. Some things have not happened on testnet yet. [`VERIFY.md`](VERIFY.md#-what-you-cannot-check-yet) lists them.

## <img src="assets/icons/file-text.svg" alt="" width="18" height="18"> License and credits

Fair Guess is open source under the [MIT license](LICENSE). It builds on the work of others:

- [Paradigm: Distribution Markets](https://www.paradigm.xyz/writing/distribution-markets) gave me the idea of trading a whole forecast.
- [Robin Hanson](https://mason.gmu.edu/~rhanson/mktscore.pdf) described the logarithmic market scoring rule, the formula behind the prices.
- [sprd](https://github.com/ajeeshRS/sprd) (MIT) is the source of the fixed-point exponential that I adapted in `contracts/market/src/fixed.rs`.
- [xigma](https://github.com/iJ03l/xigma) (MIT) gave me the idea of a pool that shrinks over time.
- [Stellar Wallets Kit](https://github.com/Creit-Tech/Stellar-Wallets-Kit) (MIT) connects the wallets.
- [Phosphor Icons](https://phosphoricons.com) (MIT) are the icons on the site and in these pages.
