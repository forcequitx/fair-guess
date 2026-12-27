import { Fragment } from "react";

/** A function of the contract. On a narrow screen its name breaks after an underscore. */
export function FunctionName({ children }: { children: string }) {
  return (
    <code>
      {children.split("_").map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              _<wbr />
            </>
          )}
          {part}
        </Fragment>
      ))}
    </code>
  );
}
