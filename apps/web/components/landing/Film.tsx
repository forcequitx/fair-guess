"use client";

import { UmbrellaIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { BillScene } from "@/components/landing/BillScene";
import { ForecastColumns } from "@/components/landing/ForecastColumns";
import { ForecastField } from "@/components/landing/ForecastField";
import { MarketComparison } from "@/components/landing/MarketComparison";
import { PriceScene } from "@/components/landing/PriceScene";
import { RisingWords } from "@/components/landing/RisingWords";
import { Placeholder } from "@/components/ui/Placeholder";
import { billMarkets } from "@/lib/bill-form";
import { marketInFront, useLandingMarkets } from "@/lib/landing-markets";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";
import type { Span } from "@/lib/market-text";
import { between, eased, followScene, partOf, wantsLessMotion } from "@/lib/motion";
import { followMouse } from "@/lib/pointer";
import { spanAround } from "@/lib/range-choice";
import { SITE } from "@/lib/site";

import styles from "./Film.module.css";

/** When each part of the film starts and ends, counted in screens of scrolling. */
const PARTS = {
  zoom: [0.1, 1.9],
  headline: [1.65, 2.25],
  columns: [1.95, 2.9],
  headlineLeaves: [3.05, 3.4],
  second: [3.3, 3.8],
  prices: [3.5, 4.5],
  secondLeaves: [4.65, 4.95],
  third: [4.85, 5.35],
  widening: [5.1, 5.9],
  thirdLeaves: [6.2, 6.5],
  fourth: [6.4, 6.9],
  result: [6.7, 7.6],
  fourthLeaves: [7.9, 8.2],
  rangeRises: [8.1, 8.7],
  rangeWidens: [8.3, 9],
  trade: [8.7, 9.2],
  circle: [9.9, 10.9],
  sides: [10.4, 11],
  markets: [10.9, 11.5],
  view: [11.9, 12.6],
  move: [13, 13.6],
  wipe: [13.9, 14.9],
  bill: [14.7, 15.05],
} as const;
const LENGTH = 15.4;
/** Where a scene can be used, for someone who reaches it with the Tab key. */
const STOPS = { trade: 9.5, bill: 15.2 };
/** How many columns the range covers when it opens into the trade. */
const RANGE_WIDTH = 4;
/** How far the letter leans towards the mouse, as a share of the size of its hole. */
const LEAN = 0.16;
/** The forecast is drawn again at most this often for each screen of scrolling. */
const MOMENTS_PER_SCREEN = 60;

/** The range that the forecast points out at a moment of the film, and the column of the result. */
function shownAt(moment: number, chances: readonly number[]): { chosen: Span | null; result: number | null } {
  if (moment < PARTS.prices[0]) return { chosen: null, result: null };
  if (moment < PARTS.widening[0]) {
    const column = Math.round(partOf(moment, PARTS.prices) * spanAround(chances, 1).first);
    return { chosen: { first: column, last: column }, result: null };
  }
  const width = 1 + Math.round(partOf(moment, PARTS.widening) * (RANGE_WIDTH - 1));
  const chosen = spanAround(chances, width);
  if (moment < PARTS.result[0]) return { chosen, result: null };
  /** The ring rolls from the first column into the range and stays there. */
  const target = Math.ceil((chosen.first + chosen.last) / 2);
  return { chosen, result: Math.round(partOf(moment, PARTS.result) * target) };
}

/** The film flies through the "O" of "OR" into the forecast, and through a range of it into a trade. Then
    it compares both kinds of market. With less motion, or without scripts, the scenes stand below each
    other. */
export function Film() {
  const { list, hasFailed } = useLandingMarkets();
  const film = useRef<HTMLElement>(null);
  const [moment, setMoment] = useState(0);

  const market = list && marketInFront(list);
  /** The film needs its columns also while no market is known. Only prices and names wait for one. */
  const chances = market?.chances ?? LOADING_HEIGHTS;
  const opening = spanAround(chances, RANGE_WIDTH);
  const billMarket = list && billMarkets(list.markets, "MXN", list.time).at(-1);
  /** The place of the range that opens depends on these. */
  const shape = market ? `${market.id}:${opening.first}:${opening.last}:${market.chances.length}` : "";

  useEffect(() => {
    const own = film.current;
    if (!own || wantsLessMotion()) return;
    const scenes = createFilm(own, setMoment);
    const stopScroll = followScene(own, scenes);
    const stopMouse = followMouse(own, {
      count: 2,
      aim: (mouse) => (mouse ? [(mouse.x / innerWidth) * 2 - 1, (mouse.y / innerHeight) * 2 - 1] : [0, 0]),
      draw: ([x = 0, y = 0]) => scenes.lean(x, y),
    });
    return () => {
      stopScroll();
      stopMouse();
    };
  }, [shape]);

  function goTo(stop: number): void {
    const own = film.current;
    const screen = own?.firstElementChild?.clientHeight;
    if (!own || !screen || wantsLessMotion()) return;
    const at = (scrollY - own.offsetTop) / screen;
    if (Math.abs(at - stop) > 0.4) scrollTo({ top: own.offsetTop + stop * screen });
  }

  const waiting = (
    <Placeholder
      icon={<WarningCircleIcon size={28} aria-hidden />}
      text={list ? "No open markets right now" : "The markets could not be loaded"}
    />
  );

  return (
    <section ref={film} className={styles.film} style={{ "--length": LENGTH } as CSSProperties}>
      <div className={styles.stage}>
        <div className={`${styles.layer} ${styles.question}`} data-part="question" data-theme="dark">
          <p className={styles.words}>
            <span className="visually-hidden">Yes or no?</span>
            <span aria-hidden data-part="words">
              YES <i data-part="letter" />R
              <br />
              NO?
            </span>
          </p>
          <div className={styles.under}>
            <p className={styles.slogan}>{SITE.tagline}</p>
            <p>
              The first <b>distribution market</b> on Stellar, a new kind of prediction market.
            </p>
          </div>
        </div>

        <div className={`${styles.layer} ${styles.world}`} data-part="world" data-mouse-scene>
          <div className={styles.headlines}>
            <div data-part="headline">
              <h1>
                <RisingWords>This is a distribution market</RisingWords>
              </h1>
              <p>
                In most prediction markets, a number question becomes a pile of yes or no bets. On Fair Guess,
                traders pick a range around their best guess. If the result lands inside, they win.
              </p>
            </div>
            <div data-part="second">
              <h2>
                <RisingWords>Every range has a price</RisingWords>
              </h2>
              <p>
                One pool prices all of them. The chances always make 100%, and each trade moves every range.
              </p>
            </div>
            <div data-part="third">
              <h2>
                <RisingWords>Wider range, higher price</RisingWords>
              </h2>
              <p>A range can cover any columns. Its price is their chances added together.</p>
            </div>
            <div data-part="fourth">
              <h2>
                <RisingWords>Inside pays, outside does not</RisingWords>
              </h2>
              <p>Each share pays $1 if the result ends in the range. Any other result pays nothing.</p>
            </div>
          </div>
          <div className={styles.forecast} data-part="forecast">
            <ForecastField
              market={market}
              opening={opening}
              {...(market ? shownAt(moment, chances) : { chosen: null, result: null })}
            />
          </div>
        </div>

        <div
          className={`${styles.layer} ${styles.trade}`}
          data-part="trade"
          data-mouse-scene
          onFocus={() => goTo(STOPS.trade)}
        >
          <div className={styles.content}>
            {list && market ? (
              <PriceScene market={market} startWidth={RANGE_WIDTH} time={list.time} />
            ) : (
              (list || hasFailed) && waiting
            )}
          </div>
        </div>

        <div className={`${styles.layer} ${styles.comparison}`} data-part="comparison">
          <MarketComparison />
        </div>

        <div className={`${styles.layer} ${styles.bill}`} data-part="bill" onFocus={() => goTo(STOPS.bill)}>
          <ForecastColumns chances={chances} className={styles.wipe} />
          <div className={styles.content}>
            {list && billMarket ? (
              <BillScene market={billMarket} time={list.time} />
            ) : (
              (list || hasFailed) && (
                <Placeholder
                  icon={<UmbrellaIcon size={28} aria-hidden />}
                  text={list ? "No peso market is open right now" : "The markets could not be loaded"}
                />
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Reads the places of the letter and the range once, and then only writes styles while scrolling. */
function createFilm(film: HTMLElement, showMoment: (moment: number) => void) {
  const find = (name: string) => film.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const [words, letter, world] = [find("words"), find("letter"), find("world")];
  const [headline, second, third, fourth] = [find("headline"), find("second"), find("third"), find("fourth")];
  const [question, forecast, trade] = [find("question"), find("forecast"), find("trade")];
  const [comparison, bill] = [find("comparison"), find("bill")];
  const written = new Map<string, string>();

  let screen = { width: 0, height: 0 };
  /** The middle of the letter on the screen and inside its words, and the size of its hole. */
  let hole = { x: 0, y: 0, insideX: 0, insideY: 0, radius: 1 };
  /** The free place on both sides of the range that opens. */
  let range = { left: 0, right: 0 };
  /** Where the mouse is, from -1 to 1 in both directions, and how much of it counts. */
  let mouse = { x: 0, y: 0, counts: 1 };

  function write(element: HTMLElement | null, name: string, value: string): void {
    if (!element) return;
    const key = `${element.dataset.part}${name}`;
    if (written.get(key) === value) return;
    written.set(key, value);
    element.style.setProperty(name, value);
  }

  const writePart = (element: HTMLElement | null, name: string, part: number) =>
    write(element, name, part.toFixed(4));

  function measure(): void {
    const stage = film.firstElementChild;
    if (!stage || !words || !letter) return;
    written.clear();
    words.style.transform = "none";
    letter.style.translate = "none";
    const box = stage.getBoundingClientRect();
    const [around, ring] = [words.getBoundingClientRect(), letter.getBoundingClientRect()];
    const [middleX, middleY] = [ring.left + ring.width / 2, ring.top + ring.height / 2];
    screen = { width: box.width, height: box.height };
    hole = {
      x: middleX - box.left,
      y: middleY - box.top,
      insideX: middleX - around.left,
      insideY: middleY - around.top,
      radius: letter.clientWidth / 2,
    };
    const columns = [...film.querySelectorAll<HTMLElement>("[data-opening]")];
    const [first, last] = [columns[0], columns.at(-1)];
    range =
      first && last
        ? { left: first.offsetLeft, right: box.width - last.offsetLeft - last.offsetWidth }
        : { left: box.width / 2, right: box.width / 2 };
  }

  /** The scene behind the hole moves with the letter, so the hole stays filled. */
  function writeLean(): void {
    const most = hole.radius * LEAN * mouse.counts;
    const way = most === 0 ? "none" : `${(mouse.x * most).toFixed(2)}px ${(mouse.y * most).toFixed(2)}px`;
    write(letter, "translate", way);
    write(world, "translate", way);
  }

  function lean(x: number, y: number): void {
    mouse = { ...mouse, x, y };
    writeLean();
  }

  function draw(at: number): void {
    const now = at * LENGTH;
    const part = (name: keyof typeof PARTS) => partOf(now, PARTS[name]);

    /** The letter is back in its place when the flight through it starts. */
    mouse = { ...mouse, counts: 1 - partOf(now, [0, PARTS.zoom[0]]) };
    writeLean();

    const zoom = part("zoom");
    const farthest = (Math.hypot(screen.width, screen.height) / 2 / hole.radius) * 1.06;
    /** Each step multiplies the size, which looks like a constant speed. */
    const scale = farthest ** (zoom ** 1.2);
    const x = between(hole.x, screen.width / 2, eased(zoom));
    const y = between(hole.y, screen.height / 2, eased(zoom));
    write(
      words,
      "transform",
      `translate(${x - hole.x + hole.insideX * (1 - scale)}px, ${y - hole.y + hole.insideY * (1 - scale)}px) scale(${scale})`,
    );
    /** The browser paints the letter on whole pixels before enlarging it. The circle reaches almost one
        such pixel over the inner edge, so no gap can show between them. */
    const radius = hole.radius * scale + 0.5 + scale * 0.8;
    write(world, "clip-path", zoom === 1 ? "none" : `circle(${radius}px at ${x}px ${y}px)`);
    write(question, "visibility", zoom === 1 ? "hidden" : "visible");
    writePart(question, "--gone", partOf(now, [0.1, 0.45]));

    writePart(headline, "--in", part("headline"));
    writePart(headline, "--out", part("headlineLeaves"));
    writePart(second, "--in", part("second"));
    writePart(second, "--out", part("secondLeaves"));
    writePart(third, "--in", part("third"));
    writePart(third, "--out", part("thirdLeaves"));
    writePart(fourth, "--in", part("fourth"));
    writePart(fourth, "--out", part("fourthLeaves"));
    writePart(forecast, "--grow", eased(part("columns")));
    showMoment(Math.round(Math.min(now, PARTS.result[1]) * MOMENTS_PER_SCREEN) / MOMENTS_PER_SCREEN);

    /** The scene rises over the chosen columns, which have its colour, and then takes the whole width. */
    const [rises, widens] = [eased(part("rangeRises")), eased(part("rangeWidens"))];
    const top = screen.height * (1 - rises);
    const [right, left] = [range.right * (1 - widens), range.left * (1 - widens)];
    const round = `calc(var(--column-radius) * ${1 - widens})`;
    writePart(forecast, "--open", rises);
    const isOpening = now >= PARTS.rangeRises[0];
    write(
      trade,
      "clip-path",
      isOpening ? `inset(${top}px ${right}px 0 ${left}px round ${round} ${round} 0 0)` : "inset(100% 50% 0)",
    );
    writePart(trade, "--in", eased(part("trade")));

    const circle = part("circle");
    const reach = Math.hypot(screen.width / 2, screen.height) * 1.02 * eased(circle);
    write(comparison, "clip-path", circle === 1 ? "none" : `circle(${reach}px at 50% 100%)`);
    writePart(comparison, "--sides", eased(part("sides")));
    writePart(comparison, "--markets", part("markets"));
    writePart(comparison, "--view", part("view"));
    writePart(comparison, "--move", eased(part("move")));

    /** Until the columns have closed, the scene before shows between them and stays usable. */
    const wipe = part("wipe");
    write(bill, "clip-path", wipe === 0 ? "inset(100% 0 0)" : "none");
    write(bill, "background-color", wipe === 1 ? "var(--brand-soft)" : "transparent");
    writePart(bill, "--wipe", wipe);
    writePart(bill, "--in", eased(part("bill")));
  }

  return { measure, draw, lean };
}
