import compData from '../data/composition.json';
import { unitPrice } from './prices';
import type { GoodId, MomStage, Need, Nutrients, PriceList } from './types';

/** Состав по id записи в composition.json (ФИЦ + USDA) */
const COMP_BY_ID: Record<string, Nutrients> = Object.fromEntries(
  Object.entries(compData.items).map(([id, v]) => [id, v.per100g as Nutrients]),
);
/** Товар Росстата -> запись состава, если их id различаются */
const COMP_ALIAS: Partial<Record<GoodId, string>> = { eggs10: 'eggs', beef_boneless: 'beef' };
export const compositionOf = (good: GoodId): Nutrients | undefined => COMP_BY_ID[COMP_ALIAS[good] ?? good];

export type Key = 'protein' | 'calcium' | 'iron' | 'folate';
export const KEYS: Key[] = ['protein', 'calcium', 'iron', 'folate'];
export const KEY_LABEL: Record<Key, string> = { protein: 'Белок', calcium: 'Кальций', iron: 'Железо', folate: 'Фолаты' };
export const KEY_UNIT: Record<Key, string> = { protein: 'г', calcium: 'мг', iron: 'мг', folate: 'мкг' };

type Daily = Record<Key | 'iodine' | 'kcal', number>;

/** МР 2.3.1.0253-21, табл. 14 и 16–17: женщина 18–29 лет, 1-я группа активности */
export const WOMAN: Daily = { kcal: 1900, protein: 67, calcium: 1000, iron: 18, iodine: 150, folate: 400 };

/** Прибавка к норме: табл. 19 (энергия, белок), табл. 20 минус норма женщины (минералы, фолаты) */
export const EXTRA: Record<MomStage, Daily> = {
  P2: { kcal: 250, protein: 10, calcium: 300, iron: 15, iodine: 70, folate: 200 },
  P3: { kcal: 350, protein: 30, calcium: 300, iron: 15, iodine: 70, folate: 200 },
  L1: { kcal: 500, protein: 40, calcium: 400, iron: 0, iodine: 140, folate: 100 },
  L2: { kcal: 450, protein: 30, calcium: 400, iron: 0, iodine: 140, folate: 100 },
};

export const NORM = (s: MomStage): Daily => {
  const e = EXTRA[s];
  return { kcal: WOMAN.kcal + e.kcal, protein: WOMAN.protein + e.protein, calcium: WOMAN.calcium + e.calcium,
    iron: WOMAN.iron + e.iron, iodine: WOMAN.iodine + e.iodine, folate: WOMAN.folate + e.folate };
};

export const STAGE_LABEL: Record<MomStage, string> = {
  P2: '2-й триместр', P3: '3-й триместр', L1: 'кормление грудью, малышу до 6 месяцев', L2: 'кормление грудью, малышу 6–12 месяцев',
};

/** Съедобная часть (допущение: обычные отходы при чистке, кости, скорлупа) */
export const EDIBLE: Partial<Record<GoodId, number>> = {
  eggs10: 0.88, cabbage: 0.8, carrot: 0.8, orange: 0.7, greens: 0.85, chicken: 0.7, apple: 0.88,
};
/** Масса единицы покупки, кг: яйцо категории С1 от 55 г (ГОСТ 31654-2012), литр молока 1,03 кг */
const KG_PER_UNIT: Partial<Record<GoodId, number>> = { eggs10: 0.055, milk: 1.03 };

interface Item { good: GoodId; title: string; why: string; unit: Need['unit'] }
const ITEMS: Record<string, Item> = {
  kefir: { good: 'kefir', title: 'Кефир', why: 'кальций, белок', unit: 'кг' },
  milk: { good: 'milk', title: 'Молоко', why: 'кальций', unit: 'л' },
  curd: { good: 'curd', title: 'Творог', why: 'белок, кальций', unit: 'кг' },
  eggs: { good: 'eggs10', title: 'Яйца', why: 'белок, фолаты', unit: 'шт' },
  fish: { good: 'fish_fillet', title: 'Рыбное филе', why: 'белок', unit: 'кг' },
  beef: { good: 'beef_boneless', title: 'Говядина без кости', why: 'железо, белок', unit: 'кг' },
  chicken: { good: 'chicken', title: 'Курица', why: 'белок', unit: 'кг' },
  beans: { good: 'beans', title: 'Фасоль или горох', why: 'фолаты, железо, белок', unit: 'кг' },
  buckwheat: { good: 'buckwheat', title: 'Гречка', why: 'железо', unit: 'кг' },
  vegFrozen: { good: 'veg_frozen', title: 'Замороженные овощи', why: 'фолаты, витамин C', unit: 'кг' },
  cabbage: { good: 'cabbage', title: 'Капуста', why: 'фолаты, витамин C', unit: 'кг' },
  carrot: { good: 'carrot', title: 'Морковь', why: 'клетчатка', unit: 'кг' },
  orange: { good: 'orange', title: 'Апельсины', why: 'витамин C, фолаты', unit: 'кг' },
};

/**
 * Набор на месяц под прибавку к норме: самый короткий список обычных продуктов, который закрывает прибавку
 * по белку, кальцию и фолатам (проверяется тестом). Железо в беременность продуктами закрыть нельзя (см. «Методика»).
 * Количество в единицах покупки.
 */
export const BASKET: Record<MomStage, Array<[keyof typeof ITEMS, number]>> = {
  P2: [['kefir', 4], ['curd', 0.5], ['eggs', 20], ['fish', 0.5], ['beans', 1], ['buckwheat', 1],
    ['vegFrozen', 1], ['cabbage', 2], ['carrot', 1], ['orange', 1]],
  P3: [['kefir', 4], ['curd', 1], ['eggs', 30], ['fish', 1], ['beef', 0.5], ['beans', 1], ['buckwheat', 1],
    ['vegFrozen', 1], ['cabbage', 2], ['carrot', 1], ['orange', 1]],
  L1: [['kefir', 5], ['milk', 2], ['curd', 1.5], ['eggs', 30], ['fish', 1], ['chicken', 1], ['beans', 0.5],
    ['buckwheat', 1], ['vegFrozen', 1], ['cabbage', 2], ['carrot', 1], ['orange', 1]],
  L2: [['kefir', 5], ['milk', 2], ['curd', 1.5], ['eggs', 20], ['fish', 1], ['chicken', 1], ['beans', 0.5],
    ['buckwheat', 1], ['vegFrozen', 1], ['cabbage', 2], ['carrot', 1], ['orange', 1]],
};

export function momNeeds(stage: MomStage, prices: PriceList): Need[] {
  return BASKET[stage].map(([key, q]): Need => {
    const it = ITEMS[key];
    const price = unitPrice(prices, it.good);
    return { id: 'mom-' + key, group: 'mom', title: it.title, qty: q, unit: it.unit, unitPrice: price, cost: q * price,
      divisible: false, note: it.why, sources: ['rosstat', 'ion', 'usda', 'mr-norms'], good: it.good };
  });
}

/** Сколько вещества даёт количество продукта (в единицах покупки) */
export function nutrient(good: GoodId, qty: number, key: Key): number {
  const c = compositionOf(good);
  if (!c) return 0;
  const kg = qty * (KG_PER_UNIT[good] ?? 1) * (EDIBLE[good] ?? 1);
  return (kg * 1000 * c[key]) / 100;
}

export interface Cover { got: number; extra: number; norm: number }

/** Покрытие на месяц: сколько вещества в наборе против прибавки и полной нормы (×30,4 дня) */
export function coverage(stage: MomStage, items: Array<{ good: GoodId; qty: number }>, days = 30.4): Record<Key, Cover> {
  const out = {} as Record<Key, Cover>;
  for (const k of KEYS) {
    out[k] = {
      got: items.reduce((s, it) => s + nutrient(it.good, it.qty, k), 0),
      extra: EXTRA[stage][k] * days,
      norm: NORM(stage)[k] * days,
    };
  }
  return out;
}

export function basketItems(stage: MomStage): Array<{ good: GoodId; qty: number }> {
  return BASKET[stage].map(([key, q]) => ({ good: ITEMS[key].good, qty: q }));
}
