import seriesData from '../data/series.json';
import { monthCost } from './fund';
import type { Feeding, GoodId, PriceList, RegionCode, Stage, Variant } from './types';

// ---------- Динамика: цены по месяцам ----------
type Series = { months: string[]; prices: Record<string, Record<string, Array<number | null>>> };
const SERIES = seriesData as Series;
export const SERIES_MONTHS = SERIES.months;

/** Цены месяца i; если в месяце пропуск, берём ближайший прошлый месяц */
export function pricesAt(region: RegionCode, i: number): PriceList {
  const byGood = SERIES.prices[region];
  const out = {} as PriceList;
  for (const [good, line] of Object.entries(byGood)) {
    let j = i;
    while (j > 0 && line[j] == null) j--;
    const v = line[j] ?? line.find((x) => x != null);
    if (v != null) out[good as GoodId] = v;
  }
  return out;
}

export function costSeries(region: RegionCode, stage: Stage, feeding: Feeding, variant: Variant): Array<{ month: string; cost: number }> {
  return SERIES.months.map((month, i) => ({ month, cost: monthCost(pricesAt(region, i), stage, feeding, variant).total }));
}

/** Средняя корзина месяца после родов (малышу 0–11 месяцев) по ценам каждого месяца ряда */
export function babySeries(region: RegionCode, feeding: Feeding, variant: Variant): Array<{ month: string; cost: number }> {
  return SERIES.months.map((month, i) => {
    const p = pricesAt(region, i);
    let s = 0;
    for (let a = 0; a < 12; a++) s += monthCost(p, { kind: 'baby', age: a }, feeding, variant).total;
    return { month, cost: s / 12 };
  });
}

/** Как изменилась цена товара с первого до последнего месяца ряда */
export function priceChange(region: RegionCode, good: GoodId): { from: number; to: number; change: number } | null {
  const line = SERIES.prices[region]?.[good];
  if (!line) return null;
  const from = line.find((x) => x != null);
  const to = [...line].reverse().find((x) => x != null);
  if (from == null || to == null) return null;
  return { from, to, change: to / from - 1 };
}
