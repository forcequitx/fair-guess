"use client";

import { type RefObject, useEffect } from "react";

import { followMouse } from "@/lib/pointer";

/** How far from the mouse a column still moves, as a share of the width of the row. */
const REACH = 0.09;

/** The columns of a row swell around the mouse while it is over their scene, the closest element with
    `data-mouse-scene`. Each column gets `--lift` from 0 to 1. */
export function useSwell(row: RefObject<HTMLElement | null>, columnCount: number): void {
  useEffect(() => {
    const own = row.current;
    const scene = own?.closest<HTMLElement>("[data-mouse-scene]");
    if (!own || !scene) return;
    const columns = [...own.children].slice(0, columnCount) as HTMLElement[];
    return followMouse(scene, {
      count: columns.length,
      aim(mouse) {
        if (!mouse) return columns.map(() => 0);
        const { width } = own.getBoundingClientRect();
        return columns.map((column) => {
          const box = column.getBoundingClientRect();
          return Math.exp(-(((mouse.x - box.left - box.width / 2) / (width * REACH)) ** 2));
        });
      },
      draw: (values) =>
        values.forEach((value, i) => columns[i]?.style.setProperty("--lift", value.toFixed(3))),
    });
  }, [row, columnCount]);
}
