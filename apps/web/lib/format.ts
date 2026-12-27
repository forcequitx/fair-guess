import { toNumber } from "@fair-guess/kit/units";

const LOCALE = "en-US";

const dollars = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD" });
const wholeDollars = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const signedDollars = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});
const shortDollars = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const cents = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const exactNumber = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 7 });
const dateAndTime = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const clock = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const shortDay = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric" });
const day = new Intl.DateTimeFormat(LOCALE, { month: "long", day: "numeric", year: "numeric" });

export function formatMoney(amount: number | bigint): string {
  return dollars.format(typeof amount === "bigint" ? toNumber(amount) : amount);
}

export function formatWholeMoney(amount: number): string {
  return wholeDollars.format(amount);
}

/** For places with little room, such as $950 or $12.3K. */
export function formatShortMoney(amount: number | bigint): string {
  const value = typeof amount === "bigint" ? toNumber(amount) : amount;
  return value < 1_000 ? formatWholeMoney(value) : shortDollars.format(value);
}

/** The price of a share that wins with this chance, such as 14.2¢. */
export function formatCents(chance: number): string {
  return `${cents.format(chance * 100)}¢`;
}

/** In whole percents. A chance is never written as 0% or 100% while the result is open. */
export function formatChance(chance: number): string {
  const percent = Math.round(chance * 100);
  if (percent < 1) return "<1%";
  return percent > 99 ? ">99%" : `${percent}%`;
}

/** With a plus or minus sign, so that a gain never depends on colour alone. */
export function formatChange(amount: number): string {
  return signedDollars.format(amount);
}

export function formatNumber(value: number, decimals: number): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** With every decimal that the contract keeps, such as 115.4 or 2.3750001. */
export function formatExactNumber(value: number): string {
  return exactNumber.format(value);
}

/** In the visitor's own time zone. */
export function formatTime(seconds: number): string {
  return dateAndTime.format(seconds * 1000);
}

export function formatClock(seconds: number): string {
  return clock.format(seconds * 1000);
}

export function formatShortDay(seconds: number): string {
  return shortDay.format(seconds * 1000);
}

export function formatDay(seconds: number): string {
  return day.format(seconds * 1000);
}

/** The time left until a moment in the future, such as "2 days" or "14 min". Only complete hours and days
    count, so nobody relies on more time than there is. */
export function formatTimeLeft(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 1) return "a moment";
  if (minutes < 120) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} hours` : `${Math.floor(hours / 24)} days`;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
