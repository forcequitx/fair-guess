# The server

Everything runs on one Linux server, without a cloud build and without serverless functions. This folder holds all of its files. Only the address of the site and the keys of the keeper are written on the server itself.

```mermaid
flowchart LR
    V[Visitor] -->|HTTPS| C[Caddy, ports 80 and 443]
    C --> W[Web app, local port 3100]
    C -->|/api, with the live stream| I[Indexer, local port 3101]
    W -->|markets for the first HTML| I
    K[Keeper, no port] --> S[Stellar testnet]
    K <-->|live results| P[Polymarket]
    I --> S
    I --> D[(SQLite)]
```

The keeper and the indexer open their connections from the inside, so nothing else has to reach the server, and the firewall stays closed.

| File                             | What it is                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| `deploy.sh`                      | Builds a commit, puts it on the site, checks it, and goes back to the version before when it fails |
| `public.env`                     | The addresses of the contract and of the keeper, for the build and for the services                |
| `caddy/sites/fair-guess.caddy`   | The site: HTTPS, which address goes to which program, and the way from `www.` to the site          |
| `caddy/Caddyfile`                | The main file of Caddy on a server that runs nothing else                                          |
| `systemd/fair-guess-.service.d/` | What all services share: a user of their own, and a list of what they may not do                   |
| `systemd/fair-guess-*.service`   | One file for each program, for the changes of the database, and for its daily copy                 |
| `systemd/caddy.service.d/`       | Gives Caddy the address of the site, starts it again after a crash, and limits what it can reach   |

**What a program can reach.** Each service has a user without a login. It sees nothing of `/home` and the processes of others, can listen only on its own port, and can write nowhere, except the indexer into the folder of its database. The web app can talk only to programs on the same server. The keeper alone gets the two keys, and it has no port.

## First setup

The commands are for Debian or Ubuntu, and run as root. The server needs at least 2 GB of memory and 1 GB of swap.

1. Allow SSH only with a key. Open only the ports for SSH, 80 and 443 in the firewall. Check with `timedatectl` that the clock is synchronized, because transactions carry a time limit.
2. Install Git, curl and [Caddy](https://caddyserver.com/docs/install). Install Node.js 24 for the whole system, so that `/usr/bin/node` exists, and then pnpm with `npm install -g pnpm@10`. A Node.js from `nvm` does not work, because it lies in a home folder that the services cannot see.
3. Create the user that builds, the folders and the repository:

   ```sh
   useradd --system --create-home --home-dir /var/lib/fair-guess-build --shell /usr/sbin/nologin fair-guess-build
   install -d /srv/fair-guess/releases /etc/caddy/sites
   install -d -m 700 /etc/fair-guess
   git init --bare /srv/fair-guess/repo.git
   ```

4. Write the two settings files, then run `chmod 600 /etc/fair-guess/*.env`:

   | File                         | Setting           | Contains                                                     |
   | ---------------------------- | ----------------- | ------------------------------------------------------------ |
   | `/etc/fair-guess/site.env`   | `SITE_ADDRESS`    | The web address without `https://`                           |
   | `/etc/fair-guess/keeper.env` | `KEEPER_SECRET`   | Testnet key that opens price markets, settles and pays       |
   |                              | `RESOLVER_SECRET` | Testnet key that opens event markets and posts their results |
   |                              | `WARNING_URL`     | Optional. A Discord webhook for warnings                     |

   `RESOLVER_SECRET` must be the key of the resolver that the contract was deployed with, because the contract accepts no other. `KEEPER_SECRET` must belong to the `KEEPER_ADDRESS` in `public.env`, or the site labels its price markets "Community". Stop every other keeper that uses these keys, because their transactions would get in each other's way.

   Never use a key that holds money on the main network. The keeper needs both keys, so a hostile package inside it could read them. It could then spend the test money of the keeper and post wrong results for event markets. The results of price markets come from Reflector, and neither key can change them.

5. Point the web address at the server, and the same address with `www.` in front, which Caddy sends on to the site.
6. If the server has no other site, put `server/caddy/Caddyfile` at `/etc/caddy/Caddyfile`. If it has one, add the line `import sites/*.caddy` to the end of its Caddyfile instead, and copy `admin off` and the `log default` block from `server/caddy/Caddyfile` into the options at its top. Without the block, Caddy logs the address of a visitor whose request failed. Without `admin off`, every program on the server can change all sites through Caddy's control port 2019. `caddy reload` uses this port too, so from then on a change of the Caddyfile needs `systemctl restart caddy`.
7. Deploy the first version, as below.

## Deploying a version

On your own computer, push the commit to the server:

```sh
git push ssh://root@<server>/srv/fair-guess/repo.git main
```

On the server, take the script from that commit and run it:

```sh
git --git-dir=/srv/fair-guess/repo.git show main:server/deploy.sh > /srv/fair-guess/deploy.sh
bash /srv/fair-guess/deploy.sh
```

1. It builds the commit as a user who can reach nothing else, because packages may run code while they are installed. Root then takes only the finished programs. The site keeps running during this time. The scripts and styles of earlier versions stay for a week, for pages that are still open.
2. It checks the file for Caddy before it changes anything.
3. It switches to the new version, changes the database, and restarts the programs. For a few seconds the site waits, and open pages connect again by themselves.
4. It checks that the indexer follows the network, that the pages answer, that the site answers over HTTPS with a valid certificate, and that the keeper keeps running. It waits up to 5 minutes for the certificate, which Caddy fetches during the first deployment.
5. If one of them fails, it puts the version from before back and says so.

`deploy.sh <commit>` puts any other commit on the site. The last three versions stay on the server, so going back to one of them takes no build.

**What going back does not undo.** Changes to the database stay. If an older version cannot read it, put back a copy of the database (see below). The contract cannot be changed at all, so a new contract always has a new address, which `public.env` brings to all programs at once. With a new address, `migrate.ts` empties the database, and the indexer reads the markets of the new contract. Versions from before December 29, 2026 cannot do this. After going back to one of them, stop the indexer, delete `history.db*` in `/var/lib/fair-guess-indexer`, run `systemctl start fair-guess-migrate` and start the indexer again, or the markets of both contracts mix.

## Checking the running site

| Check                                          | Good result                                            |
| ---------------------------------------------- | ------------------------------------------------------ |
| The site from another network                  | Opens with a valid certificate                         |
| `systemctl status 'fair-guess-*'`              | Three programs are running                             |
| `journalctl -u fair-guess-keeper`              | An action less than 5 minutes ago, and no `WARNING`    |
| **Results** of the 5-minute crypto markets     | The last one is less than 10 minutes old               |
| `/api/health`                                  | `secondsBehind` is below 30                            |
| `curl -N https://<address>/api/stream?since=0` | A first message at once, then `alive` every 20 seconds |

## When something goes wrong

| Problem                             | What happens                                                                                                                                    | What to do                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Keeper stops                        | systemd starts it again. Until then users can settle price markets and claim, event results wait, and only users create new markets             | Read its log if it happens again                                                   |
| Indexer stops                       | systemd starts it again. Until then the site says that the markets could not be loaded                                                          | Read its log if it happens again                                                   |
| A live connection breaks            | The programs and the open pages connect again by themselves. Meanwhile they ask at fixed times: pages every 10 seconds, the keeper every minute | Nothing                                                                            |
| Polymarket's API is down or changed | Event results wait. After 21 days anyone can refund                                                                                             | Compare with Polymarket's page. If it does not come back, refund the market        |
| Public RPC is slow or refuses       | Reads and trades fail                                                                                                                           | Add `RPC_URL` and `NEXT_PUBLIC_RPC_URL` to `public.env`, and deploy the new commit |
| Server restarts                     | Everything starts by itself                                                                                                                     | Check the running site                                                             |
| Keeper runs out of money            | It gets more by itself. If that fails it warns, and opens no new markets                                                                        | Send test XLM and USDC to its address                                              |
| Testnet is reset                    | Contract, accounts and markets are gone                                                                                                         | Follow the steps below                                                             |

**After a reset of testnet:**

1. Check that the addresses of Reflector's two feeds in `packages/kit/src/addresses.ts` are still those in Reflector's documentation, because a new contract keeps them forever. Then put the contracts on testnet again. `RESOLVER_ADDRESS` is the public address that belongs to `RESOLVER_SECRET`:

   ```sh
   pnpm build:contracts
   RESOLVER_ADDRESS=G… pnpm deploy:contracts
   ```

2. Write the new address of the market contract into `server/public.env`, `apps/web/.env.development` and `apps/indexer/.env.development`, and the new addresses of both contracts into the README and `VERIFY.md`. The address of the example contract is also in `apps/web/app/docs/forecasts-in-contracts/page.tsx`.
3. Deploy the new commit. The saved markets of the old contract are removed, and the keeper opens new ones by itself.
4. The examples in `apps/web/lib/code-samples.ts` and the commands in `VERIFY.md` use market 4, a peso market. Write the number of a new peso market there, replace the sample answers and the links to transactions, and deploy again. The example for the markets of a creator uses market 6 and the address that created it, so replace these too.

## Copies and logs

- The blockchain holds everything important. From it the indexer can read all markets and positions again, but the events behind the charts, and the amounts that came back from the pools, only for the last 7 days or so.
- `fair-guess-backup.timer` therefore copies the database every day while the indexer keeps running. Seven copies stay in `/var/lib/fair-guess-indexer`, one for each day of the week. To use one, stop the indexer, delete `history.db-wal` and `history.db-shm`, put the copy in the place of `history.db`, and start the indexer.
- Logs hold no keys and no data of visitors. Limit them with `MaxRetentionSec=14day` and `SystemMaxUse=200M` in `/etc/systemd/journald.conf`.
