import { kenyaToday } from "./academic";
import type { LeaderLevel } from "./types";

/**
 * MSAK leadership terms (same rules as the database, step 20):
 *   national            1 March → end of February   e.g. 2026/27 = Mar 2026 – Feb 2027
 *   regional and campus 1 December → 30 November    e.g. 2025/26 = Dec 2025 – Nov 2026
 * A term is identified by its first year (2026 → "2026/27").
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026/27" */
export function termLabel(year: number): string {
  return `${year}/${pad((year + 1) % 100)}`;
}

/** First day of the term, "YYYY-MM-DD". */
export function termStart(level: LeaderLevel, year: number): string {
  return level === "national" ? `${year}-03-01` : `${year}-12-01`;
}

/** Last day of the term, "YYYY-MM-DD". */
export function termEnd(level: LeaderLevel, year: number): string {
  if (level !== "national") return `${year + 1}-11-30`;
  const y = year + 1;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return `${y}-02-${leap ? 29 : 28}`;
}

/** The term a day falls in. */
export function currentTermYear(level: LeaderLevel, day: string = kenyaToday()): number {
  const y = Number(day.slice(0, 4));
  const m = Number(day.slice(5, 7));
  return level === "national" ? (m < 3 ? y - 1 : y) : m < 12 ? y - 1 : y;
}

const monthYear = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-KE", { month: "short", year: "numeric" });

/** "Mar 2026 – Feb 2027" */
export function termRange(level: LeaderLevel, year: number): string {
  return `${monthYear(termStart(level, year))} – ${monthYear(termEnd(level, year))}`;
}

/** Terms a leader can ask for now: the current one and the next. */
export function requestableTerms(level: LeaderLevel): { year: number; label: string; range: string; note: string }[] {
  const now = currentTermYear(level);
  return [now, now + 1].map((year) => ({
    year,
    label: termLabel(year),
    range: termRange(level, year),
    note: year === now ? (termEnd(level, year) === kenyaToday() ? "ends today" : "current term") : "next term",
  }));
}

/** Earliest term offered anywhere: 2018/19. */
export const FIRST_TERM_YEAR = 2018;

/**
 * Term years to offer, oldest first: 2018/19 up to `top` (default: this year's term).
 * `keep` adds an older saved year so an existing entry still shows its value.
 */
export function pastTermYears(top: number = Number(kenyaToday().slice(0, 4)), keep?: number | null): number[] {
  const from = keep != null && keep < FIRST_TERM_YEAR ? keep : FIRST_TERM_YEAR;
  return Array.from({ length: Math.max(0, top - from + 1) }, (_, i) => from + i);
}

/** "2023/24" or "2021/22 – 2023/24" */
export function termSpan(from: number, to: number): string {
  return from === to ? termLabel(from) : `${termLabel(from)} – ${termLabel(to)}`;
}

/** "2026/27 (Mar 2026 – Feb 2027)" */
export function termText(level: LeaderLevel, year: number | null | undefined): string {
  return year == null ? "Term not chosen" : `${termLabel(year)} (${termRange(level, year)})`;
}
