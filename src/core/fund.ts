import seriesData from '../data/series.json';
import { babyNeeds, sumCost } from './baby';
import { momNeeds } from './mom';
import { priceList } from './prices';
import { calendar, entryStages, momStage } from './stage';
import type { Feeding, GoodId, PriceList, RegionCode, Stage, Variant } from './types';

export interface MonthCost { formula: number; diapers: number; complementary: number; mom: number; total: number }

/** Базовая корзина месяца: смесь (если нужна), подгузники по умолчанию, прикорм с 6 месяцев, набор маме под прибавку */
export function monthCost(prices: PriceList, stage: Stage, feeding: Feeding, variant: Variant): MonthCost {
  const needs = stage.kind === 'baby'
    ? babyNeeds(stage.age, feeding, { startedEarly: false, variant }, prices)
    : [];
  const ms = momStage(stage, feeding);
  if (ms) needs.push(...momNeeds(ms, prices));
  const by = (g: string) => sumCost(needs.filter((n) => n.group === g));
  const c = { formula: by('formula'), diapers: by('diapers'), complementary: by('complementary'), mom: by('mom') };
  return { ...c, total: c.formula + c.diapers + c.complementary + c.mom };
}

export const ceilTo = (x: number, step = 500): number => Math.ceil(x / step) * step;
export const avg = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Полгода программы с данной точки входа: стоимость корзины по месяцам */
export const pathCosts = (prices: PriceList, start: Stage, feeding: Feeding, variant: Variant): number[] =>
  calendar(start).map((s) => monthCost(prices, s, feeding, variant).total);

/** Доля корзины, которую закрывает номинал за полгода: недобор в дорогие месяцы не перекрыть излишком в дешёвые */
export const pathCoverage = (costs: number[], nominal: number): number =>
  costs.reduce((s, c) => s + Math.min(c, nominal), 0) / costs.reduce((s, c) => s + c, 0);

export interface RegionRow {
  region: RegionCode;
  /** средняя корзина в месяц беременности (5–9 мес.) */
  pregnant: number;
  /** средняя корзина в месяц с малышом до года */
  breast: number;
  formula: number;
  /** средняя по всем 17 точкам входа, полгода */
  programBreast: number;
  programFormula: number;
  coverBreast: number;
  coverFormula: number;
  /** сколько из 17 точек входа хоть в одном месяце упираются в номинал */
  shortBreast: number;
  shortFormula: number;
  recommendBreast: number;
  recommendFormula: number;
}

export function regionRow(region: RegionCode, variant: Variant, nominal: number, prices = priceList(region)): RegionRow {
  const preg = [5, 6, 7, 8, 9].map((m) => monthCost(prices, { kind: 'pregnant', month: m }, 'breast', variant).total);
  const ages = Array.from({ length: 12 }, (_, a) => a);
  const baby = (f: Feeding) => avg(ages.map((a) => monthCost(prices, { kind: 'baby', age: a }, f, variant).total));
  const paths = (f: Feeding) => entryStages().map((s) => pathCosts(prices, s, f, variant));
  const pb = paths('breast');
  const pf = paths('formula');
  const prog = (ps: number[][]) => avg(ps.map(avg));
  return {
    region,
    pregnant: avg(preg),
    breast: baby('breast'),
    formula: baby('formula'),
    programBreast: prog(pb),
    programFormula: prog(pf),
    coverBreast: avg(pb.map((p) => pathCoverage(p, nominal))),
    coverFormula: avg(pf.map((p) => pathCoverage(p, nominal))),
    shortBreast: pb.filter((p) => p.some((c) => c > nominal)).length,
    shortFormula: pf.filter((p) => p.some((c) => c > nominal)).length,
    recommendBreast: ceilTo(prog(pb)),
    recommendFormula: ceilTo(prog(pf)),
  };
}

/** Сколько женщин можно взять в программу на бюджет */
export const womenFor = (budget: number, nominal: number, months = 6): number => Math.floor(budget / (nominal * months));

/**
 * «Номинал по нужде»: те же деньги на женщину за полгода, но каждый месяц пропорционально корзине.
 * Возвращает долю корзины, которую закрывают эти деньги.
 */
export const proportionalCoverage = (costs: number[], perWoman: number): number =>
  Math.min(1, perWoman / costs.reduce((s, c) => s + c, 0));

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
