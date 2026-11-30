import { babyNeeds, cfColumn, CF_TABLE, homeSavings, type CfColumn } from './baby';
import { basketItems, coverage, momNeeds, type Cover, type Key } from './mom';
import { priceList, unitPrice } from './prices';
import { calendar, momStage } from './stage';
import type { Feeding, MomStage, Need, PlanLine, RegionCode, Stage, Variant } from './types';

export const NOMINAL = 5000;

export interface PlanInput {
  region: RegionCode;
  stage: Stage;
  feeding: Feeding;
  variant: Variant;
  /** педиатр уже ввёл прикорм в 4–5 месяцев */
  startedEarly: boolean;
  diapersPerDay?: number;
  /** своя цена одного подгузника, ₽ */
  diaperPrice?: number;
  nominal: number;
  /** что уже есть дома: id строк */
  excluded: string[];
}

export const DEFAULT_INPUT: PlanInput = {
  region: 'CHE',
  stage: { kind: 'baby', age: 3 },
  feeding: 'breast',
  variant: 'jars',
  startedEarly: false,
  nominal: NOMINAL,
  excluded: [],
};

export interface Plan {
  input: PlanInput;
  stage: Stage;
  monthIndex: number;
  momStage: MomStage | null;
  cf: CfColumn | null;
  lines: PlanLine[];
  /** стоимость всего списка без вычеркнутого */
  need: number;
  /** сколько уходит на сертификат */
  spent: number;
  remainder: number;
  /** сколько не помещается в сертификат */
  overflow: number;
  /** набор мамы целиком и то, что из него помещается в сертификат */
  coverage: Record<Key, Cover> | null;
  coverageIn: Record<Key, Cover> | null;
  /** насколько дешевле прикорм из обычных продуктов против баночек в этом месяце */
  savings: number | null;
}

function saltNeed(input: PlanInput): Need {
  const prices = priceList(input.region);
  return {
    id: 'salt', group: 'mom', title: 'Соль йодированная', qty: 1, unit: 'кг', unitPrice: unitPrice(prices, 'salt'),
    cost: unitPrice(prices, 'salt'), divisible: false, sources: ['rosstat', 'who-salt'],
    note: 'Вместо обычной соли, пачки хватит надолго. Цена указана как у обычной соли: йодированную Росстат сейчас не наблюдает.',
  };
}

/** Что нужно в месяце программы, по порядку: смесь, подгузники, прикорм, маме */
export function monthNeeds(input: PlanInput, stage: Stage, first: boolean): Need[] {
  const prices = priceList(input.region);
  const out: Need[] = [];
  if (stage.kind === 'baby') {
    out.push(...babyNeeds(stage.age, input.feeding, {
      startedEarly: input.startedEarly, variant: input.variant, diapersPerDay: input.diapersPerDay, diaperPrice: input.diaperPrice,
    }, prices));
  }
  const ms = momStage(stage, input.feeding);
  if (ms) {
    out.push(...momNeeds(ms, prices));
    if (first) out.push(saltNeed(input));
  }
  return out;
}

/** Раскладывает номинал по списку строго по порядку: что не влезло целиком, берётся частью (штуками или по 100 г), дальше ничего. */
export function allocate(needs: Need[], nominal: number, excluded: string[]): { lines: PlanLine[]; spent: number } {
  let left = nominal;
  let stopped = false;
  const lines = needs.map((n): PlanLine => {
    if (excluded.includes(n.id)) return { ...n, inQty: 0, inCost: 0, excluded: true };
    if (!stopped && n.cost <= left + 1e-9) {
      left -= n.cost;
      return { ...n, inQty: n.qty, inCost: n.cost, excluded: false };
    }
    if (!stopped && left > 0) {
      stopped = true;
      const step = n.unit === 'шт' ? 1 : 0.1;
      const inQty = Math.floor(left / n.unitPrice / step + 1e-9) * step;
      const inCost = inQty * n.unitPrice;
      left -= inCost;
      return { ...n, inQty, inCost, excluded: false };
    }
    stopped = true;
    return { ...n, inQty: 0, inCost: 0, excluded: false };
  });
  return { lines, spent: lines.reduce((s, l) => s + l.inCost, 0) };
}

/** до копеек, чтобы не тащить хвосты плавающей точки в интерфейс */
const kop = (x: number): number => Math.round(x * 100) / 100;

export function buildPlan(input: PlanInput, monthIndex = 0): Plan {
  const stage = calendar(input.stage)[monthIndex];
  const needs = monthNeeds(input, stage, monthIndex === 0);
  const { lines, spent } = allocate(needs, input.nominal, input.excluded);
  const live = lines.filter((l) => !l.excluded);
  const need = kop(live.reduce((s, l) => s + l.cost, 0));
  const spentK = kop(spent);
  const ms = momStage(stage, input.feeding);
  const momLines = live.filter((l) => l.group === 'mom' && l.good);
  const col = stage.kind === 'baby' ? cfColumn(stage.age, input.startedEarly) : null;
  return {
    input, stage, monthIndex, momStage: ms, cf: col, lines, need, spent: spentK,
    remainder: kop(input.nominal - spentK),
    overflow: Math.max(0, kop(need - spentK)),
    coverage: ms ? coverage(ms, basketItems(ms)) : null,
    coverageIn: ms ? coverage(ms, momLines.map((l) => ({ good: l.good!, qty: l.inQty }))) : null,
    savings: col ? homeSavings(CF_TABLE[col], priceList(input.region)) : null,
  };
}

/** Полгода сертификата: план на каждый месяц */
export const buildCalendar = (input: PlanInput): Plan[] => calendar(input.stage).map((_, i) => buildPlan(input, i));
