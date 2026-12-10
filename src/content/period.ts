import { z } from 'astro/zod';
import type { Lang } from '../i18n/dictionary';

/** A month, `YYYY-MM`, or a year, `YYYY`, when only the year matters. */
export const month = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'expected YYYY-MM or YYYY');

/** A year-only end date sorts as its last month. */
export const endKey = (date: string) => (date.length === 4 ? `${date}-12` : date);

/** `{ from, to? }`; no `to`: ongoing. */
export const periodSchema = z
  .object({ from: month, to: month.optional() })
  .strict()
  .refine((p) => !p.to || endKey(p.to) >= p.from, { message: 'period ends before it starts' });

export type Period = z.infer<typeof periodSchema>;

/** Ongoing first, then the latest end date, then the latest start. */
export function latestFirst(a: Period, b: Period): number {
  const end = (p: Period) => (p.to ? endKey(p.to) : '9999-99');
  return end(b).localeCompare(end(a)) || b.from.localeCompare(a.from);
}

const MONTHS: Record<Lang, string[]> = {
  fr: [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juill.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ],
  en: [
    'Jan.',
    'Feb.',
    'Mar.',
    'Apr.',
    'May',
    'June',
    'July',
    'Aug.',
    'Sept.',
    'Oct.',
    'Nov.',
    'Dec.',
  ],
};

const ONGOING: Record<Lang, (from: string) => string> = {
  fr: (from) => `depuis ${from}`,
  en: (from) => `since ${from}`,
};

/**
 * A period as people write it: `sept.–déc. 2026`, `May–Aug. 2025`, `2022–2024`,
 * `Sept. 2025 – Jan. 2026`, `2023 – May 2027`, `since 2024`.
 */
export function formatPeriod({ from, to }: Period, lang: Lang): string {
  const [fromYear, fromMonth] = from.split('-');
  const name = (m: string | undefined) => (m ? MONTHS[lang][Number(m) - 1] : undefined);
  const full = (year: string, m: string | undefined) => (m ? `${name(m)} ${year}` : year);
  if (!to) return ONGOING[lang](full(fromYear, fromMonth));
  const [toYear, toMonth] = to.split('-');
  if (from === to) return full(fromYear, fromMonth);
  if (!fromMonth && !toMonth) return `${fromYear}–${toYear}`;
  if (!fromMonth || !toMonth) return `${full(fromYear, fromMonth)} – ${full(toYear, toMonth)}`;
  if (fromYear === toYear) return `${name(fromMonth)}–${name(toMonth)} ${toYear}`;
  return `${full(fromYear, fromMonth)} – ${full(toYear, toMonth)}`;
}
