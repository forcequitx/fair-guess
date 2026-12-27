import { ExternalLink } from "@/components/ui/ExternalLink";
import { Notice } from "@/components/ui/Notice";
import { transactionUrl } from "@/lib/explorer";

export function DoneNotice({ text, hash }: { text: string; hash: string }) {
  return (
    <Notice tone="good" isLive>
      <p>{text}</p>
      <ExternalLink href={transactionUrl(hash)}>View transaction</ExternalLink>
    </Notice>
  );
}
