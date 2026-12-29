import Link from "next/link";

import { DocsPage } from "@/components/docs/DocsPage";
import { docsMetadata } from "@/lib/docs-pages";

const PATH = "/docs/risks";

export const metadata = docsMetadata(PATH);

const PARTS = [
  {
    id: "traders",
    title: "For traders",
    content: (
      <p>
        Shares that do not win pay nothing, so a trader can lose everything that was paid for them. More than
        that can never be owed. The profit of an early sale is paid with the result, and not at all if the
        market is refunded.
      </p>
    ),
  },
  {
    id: "pools",
    title: "For liquidity pools",
    content: (
      <>
        <p>
          A liquidity pool sells every share and pays the winners. It can lose all of its money when an
          unlikely range wins, but never more. Whoever creates a market supplies its pool and carries this
          risk: Fair Guess for its own markets, and the creator for a Community market.
        </p>
        <p>
          On average, a pool loses to traders who know more than the forecast, for example because they follow
          a faster price than Reflector. The pool gets shallower until trading ends, which makes late
          knowledge worth less, but it does not remove this loss.
        </p>
        <p>
          A market cannot be changed or cancelled, and its pool cannot be taken out before the result.{" "}
          <Link href="/docs/create-a-market#example">Create a market</Link> shows what a pool can win and
          lose.
        </p>
      </>
    ),
  },
  {
    id: "contract",
    title: "The contract",
    content: (
      <p>
        The contract has not been audited. It cannot be changed, so an error in it would remain. Nobody,
        including Fair Guess, can withdraw the money of a trader.
      </p>
    ),
  },
  {
    id: "sources",
    title: "Result sources",
    content: (
      <p>
        Price markets rely on Reflector, whose owner can change its contract. If it stops answering, open
        price markets wait and can be refunded seven days after their close. Event markets rely on Polymarket
        and on the Fair Guess server copying the result correctly. Fair Guess also supplies the pools of event
        markets, so it could gain from a wrong result. Every event market links to the original question for
        comparison. The creator of a Community market cannot influence its result, which the contract reads
        from Reflector. <Link href="/docs/results">Results and refunds</Link> describes both sources and when
        a market is refunded.
      </p>
    ),
  },
  {
    id: "testnet",
    title: "The test network",
    content: (
      <p>
        Fair Guess runs on Stellar testnet with test money, which has no value. Stellar resets this network
        from time to time, which removes all markets, positions and test money.
      </p>
    ),
  },
];

export default function RisksPage() {
  return (
    <DocsPage
      path={PATH}
      lead="Fair Guess is a testnet release for trying out a new kind of market. These are its known risks."
      parts={PARTS}
    />
  );
}
