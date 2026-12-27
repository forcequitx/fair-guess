import type { ReactNode } from "react";

/** Goes around content whose numbers are missing. Its controls look real but cannot be used yet, and a
    screen reader hears one sentence instead of empty places. */
export function Loading({ what, children }: { what: string; children: ReactNode }) {
  return (
    <>
      <p className="visually-hidden" role="status">
        {`Loading ${what}`}
      </p>
      <div style={{ display: "contents" }} inert>
        {children}
      </div>
    </>
  );
}
