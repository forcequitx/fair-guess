import type { FocusEvent } from "react";

/** Closes a popover when the keyboard moves on to something outside it. Without a next element, the visitor
    went to another window or clicked on an empty place, and the browser itself handles that click. */
export function closeOnLeave({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>): void {
  if (relatedTarget && !currentTarget.contains(relatedTarget)) currentTarget.hidePopover();
}
