import { babyNeeds, sumCost } from './baby';
import { momNeeds } from './mom';
import { priceList } from './prices';
import { calendar, entryStages, momStage } from './stage';
import type { Feeding, PriceList, RegionCode, Stage, Variant } from './types';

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

/**
 * Доля корзины за полгода, которую закрывает одинаковый номинал. Остаток месяца переходит дальше
 * (остаётся на карте или тратится на подгузники про запас), недобор следующими сертификатами не покрыть.
 */
export function pathCoverage(costs: number[], nominal: number): number {
  let balance = 0;
  let covered = 0;
  let total = 0;
  for (const c of costs) {
    balance += nominal;
    const spent = Math.min(balance, c);
    balance -= spent;
    covered += spent;
    total += c;
  }
  return total > 0 ? covered / total : 1;
}

export const PREGNANT_ENTRIES: Stage[] = entryStages().filter((s) => s.kind === 'pregnant');
export const BABY_ENTRIES: Stage[] = entryStages().filter((s) => s.kind === 'baby');

export interface RegionRow {
  region: RegionCode;
  /** средняя корзина в месяц беременности (5–9 мес.) */
  pregnant: number;
  /** средняя корзина в месяц с малышом до года */
  breast: number;
  formula: number;
  /** доля корзины за полгода у тех, кто вошёл в программу беременной (после родов грудное) */
  coverPregnant: number;
  /** то же у мам малышей */
  coverBreast: number;
  coverFormula: number;
  /** номинал средней корзины с малышом, вверх до 500 ₽ */
  needBreast: number;
  needFormula: number;
}

export function regionRow(region: RegionCode, variant: Variant, nominal: number, prices = priceList(region)): RegionRow {
  const preg = [5, 6, 7, 8, 9].map((m) => monthCost(prices, { kind: 'pregnant', month: m }, 'breast', variant).total);
  const ages = Array.from({ length: 12 }, (_, a) => a);
  const baby = (f: Feeding) => avg(ages.map((a) => monthCost(prices, { kind: 'baby', age: a }, f, variant).total));
  const cover = (entries: Stage[], f: Feeding) => avg(entries.map((s) => pathCoverage(pathCosts(prices, s, f, variant), nominal)));
  const breast = baby('breast');
  const formula = baby('formula');
  return {
    region,
    pregnant: avg(preg),
    breast,
    formula,
    coverPregnant: cover(PREGNANT_ENTRIES, 'breast'),
    coverBreast: cover(BABY_ENTRIES, 'breast'),
    coverFormula: cover(BABY_ENTRIES, 'formula'),
    needBreast: ceilTo(breast),
    needFormula: ceilTo(formula),
  };
}

/** Сколько женщин можно взять в программу на бюджет */
export const womenFor = (budget: number, nominal: number, months = 6): number => Math.floor(budget / (nominal * months));

/** Разный номинал: беременным один, мамам малышей другой; share — доля беременных среди участниц */
export const womenForMix = (budget: number, nPregnant: number, nBaby: number, share: number, months = 6): number =>
  Math.floor(budget / (months * (share * nPregnant + (1 - share) * nBaby)));
