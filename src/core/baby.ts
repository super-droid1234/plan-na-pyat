import { unitPrice } from './prices';
import type { Feeding, Need, PriceList, Variant } from './types';

/** Средняя длина месяца: 365 / 12 */
export const DAYS = 30.4;

// ---------- Подгузники ----------
// NHS: маленьким до 10–12 смен в сутки, детям постарше 6–8; AAP: 8–12. Граница 4 месяца: с этого возраста
// стул реже (Программа-2019, с. 96). По умолчанию нижняя граница диапазона, мама может поставить своё число.
export const diaperRange = (age: number): [number, number] => (age < 4 ? [8, 12] : [6, 8]);
export const diapersDefault = (age: number): number => diaperRange(age)[0];

// ---------- Смесь (Программа-2019) ----------
/** табл. 7.5: среднесуточный объём в 1-й, 2-й, 3-й, 4-й месяц жизни, мл (середина диапазона) */
const FORMULA_FIRST_MONTHS = [650, 750, 850, 900];
/** с. 44: после 5 месяцев суточный объём не больше 1000 мл */
export const FORMULA_CAP_ML = 1000;
/** с. 49: во втором полугодии смеси не меньше 500 мл */
export const FORMULA_FLOOR_ML = 500;
/** табл. 7.6: 13,2 г сухой смеси на 100 мл готовой */
export const POWDER_G_PER_100ML = 13.2;
/** при смешанном вскармливании считаем половину объёма смеси (допущение) */
export const MIXED_SHARE = 0.5;

// ---------- Прикорм: табл. 5.1, середина диапазонов, г или мл в сутки ----------
export type CfColumn = '4-5' | '6' | '7' | '8' | '9-12';
export interface CfDaily {
  veg: number;
  porridge: number;
  /** мясное пюре промышленного производства */
  meatJar: number;
  /** отварное мясо (меньше по весу: в баночке есть вода и гарнир) */
  meatBoiled: number;
  fruit: number;
  /** желток, штук в сутки */
  yolk: number;
  curd: number;
  fish: number;
  kefir: number;
  bread: number;
  vegOil: number;
  butter: number;
}
export const CF_TABLE: Record<CfColumn, CfDaily> = {
  '4-5': { veg: 80, porridge: 80, meatJar: 0, meatBoiled: 0, fruit: 27.5, yolk: 0, curd: 0, fish: 0, kefir: 0, bread: 0, vegOil: 2, butter: 2 },
  '6': { veg: 150, porridge: 150, meatJar: 17.5, meatBoiled: 9, fruit: 60, yolk: 0, curd: 0, fish: 0, kefir: 0, bread: 0, vegOil: 5, butter: 4 },
  '7': { veg: 150, porridge: 150, meatJar: 45, meatBoiled: 25, fruit: 70, yolk: 0.25, curd: 0, fish: 0, kefir: 0, bread: 0, vegOil: 5, butter: 4 },
  '8': { veg: 150, porridge: 180, meatJar: 65, meatBoiled: 32.5, fruit: 80, yolk: 0.5, curd: 25, fish: 17.5, kefir: 200, bread: 5, vegOil: 6, butter: 5 },
  '9-12': { veg: 150, porridge: 200, meatJar: 90, meatBoiled: 45, fruit: 95, yolk: 0.5, curd: 50, fish: 45, kefir: 200, bread: 10, vegOil: 6, butter: 5 },
};

/** Какая колонка схемы прикорма: с 6 мес по ВОЗ; в 4–5 мес, только если мама отметила, что педиатр уже ввёл прикорм */
export function cfColumn(age: number, startedEarly: boolean): CfColumn | null {
  if (age < 4) return null;
  if (age < 6) return startedEarly ? '4-5' : null;
  if (age === 6) return '6';
  if (age === 7) return '7';
  if (age === 8) return '8';
  return '9-12';
}

/** Сколько прикорма в сутки по объёму (г ≈ мл), чтобы уменьшить смесь во 2-м полугодии */
export function cfVolume(c: CfDaily): number {
  return c.veg + c.porridge + c.meatJar + c.fruit + c.curd + c.fish + c.kefir;
}

export function formulaMl(age: number, feeding: Feeding, cf: CfDaily | null): number {
  if (feeding === 'breast') return 0;
  let ml: number;
  if (age < FORMULA_FIRST_MONTHS.length) ml = FORMULA_FIRST_MONTHS[age];
  else ml = Math.max(age >= 6 ? FORMULA_FLOOR_ML : 0, FORMULA_CAP_ML - (cf ? cfVolume(cf) : 0));
  return feeding === 'mixed' ? ml * MIXED_SHARE : ml;
}

// ---------- Допущения для домашнего прикорма (подписаны на странице «Методика») ----------
/** 10 г сухой крупы на 100 г каши */
export const GROATS_PER_PORRIDGE = 0.1;
/** выход отварной говядины без кости от сырой */
export const MEAT_YIELD = 0.65;
/** выход отварного рыбного филе от сырого */
export const FISH_YIELD = 0.8;
/** съедобная часть яблока без кожуры и сердцевины */
export const APPLE_EDIBLE = 0.88;
/** масло подсолнечное: 1 л = 0,92 кг */
export const OIL_KG_PER_L = 0.92;

const PEDIATR = 'pediatr-program';

function need(id: string, group: Need['group'], title: string, qty: number, unit: Need['unit'], price: number,
  sources: string[], extra: Partial<Need> = {}): Need {
  return { id, group, title, qty, unit, unitPrice: price, cost: qty * price, divisible: false, sources, ...extra };
}

export interface BabyOptions {
  startedEarly: boolean;
  variant: Variant;
  diapersPerDay?: number;
  /** своя цена одного подгузника, ₽ */
  diaperPrice?: number;
}

export function formulaNeed(age: number, feeding: Feeding, cf: CfDaily | null, prices: PriceList): Need | null {
  const ml = formulaMl(age, feeding, cf);
  if (!ml) return null;
  const kg = (ml * POWDER_G_PER_100ML) / 100 * DAYS / 1000;
  return need('formula', 'formula', 'Сухая молочная смесь', kg, 'кг', unitPrice(prices, 'formula'), ['rosstat', PEDIATR], {
    divisible: true,
    note: 'Какую смесь и сколько, назначает педиатр. В расчёте около ' + Math.round(ml / 10) * 10 + ' мл готовой смеси в день.',
  });
}

export function diaperNeed(age: number, prices: PriceList, perDay?: number, ownPrice?: number): Need {
  const n = perDay ?? diapersDefault(age);
  const pcs = Math.ceil(n * DAYS);
  const price = ownPrice ?? unitPrice(prices, 'diapers10');
  return need('diapers', 'diapers', 'Подгузники', pcs, 'шт', price, ['rosstat', 'nhs-nappies', 'aap-diapers'], {
    divisible: true,
    note: n + ' в день. Размер выбирайте по весу малыша, по таблице на пачке.',
  });
}

const groatsPrice = (p: PriceList) => (unitPrice(p, 'buckwheat') + unitPrice(p, 'rice') + unitPrice(p, 'oat_flakes')) / 3;

/** Прикорм на месяц: баночки или из обычных продуктов */
export function complementaryNeeds(c: CfDaily, variant: Variant, prices: PriceList): Need[] {
  const kg = (gPerDay: number) => (gPerDay * DAYS) / 1000;
  const out: Need[] = [];
  const g = 'complementary' as const;
  if (variant === 'jars') {
    out.push(need('cf-veg', g, 'Овощное пюре в баночках', kg(c.veg), 'кг', unitPrice(prices, 'jar_veg'), ['rosstat', PEDIATR]));
    if (c.fruit) out.push(need('cf-fruit', g, 'Фруктовое пюре в баночках', kg(c.fruit), 'кг', unitPrice(prices, 'jar_fruit'), ['rosstat', PEDIATR]));
    if (c.meatJar) out.push(need('cf-meat', g, 'Мясное пюре в баночках', kg(c.meatJar), 'кг', unitPrice(prices, 'jar_meat'), ['rosstat', PEDIATR]));
  } else {
    out.push(need('cf-veg', g, 'Замороженные овощи для пюре', kg(c.veg), 'кг', unitPrice(prices, 'veg_frozen'), ['rosstat', PEDIATR],
      { note: 'Брокколи, цветная капуста, кабачок. Без соли и сахара.' }));
    if (c.fruit) out.push(need('cf-fruit', g, 'Яблоки для пюре', kg(c.fruit) / APPLE_EDIBLE, 'кг', unitPrice(prices, 'apple'), ['rosstat', PEDIATR]));
    if (c.meatBoiled) out.push(need('cf-meat', g, 'Говядина без кости для пюре', kg(c.meatBoiled) / MEAT_YIELD, 'кг', unitPrice(prices, 'beef_boneless'), ['rosstat', PEDIATR],
      { note: 'Отварить и протереть. По весу варёного мяса нужно вдвое меньше, чем мясного пюре из баночки.' }));
  }
  out.push(need('cf-porridge', g, 'Крупа для каши: гречка, рис, овсянка', kg(c.porridge) * GROATS_PER_PORRIDGE, 'кг', groatsPrice(prices), ['rosstat', PEDIATR],
    { note: 'Детские каши Росстат не наблюдает, поэтому в расчёте каша из обычной крупы.' }));
  if (c.curd) out.push(need('cf-curd', g, 'Творожок детский', kg(c.curd), 'кг', unitPrice(prices, 'kid_curd'), ['rosstat', PEDIATR]));
  if (c.kefir) out.push(need('cf-kefir', g, 'Кефир (лучше детский)', kg(c.kefir), 'кг', unitPrice(prices, 'kefir'), ['rosstat', PEDIATR],
    { note: 'Цена взрослого кефира: детский Росстат отдельно не наблюдает.' }));
  if (c.yolk) out.push(need('cf-yolk', g, 'Яйца для желтка', Math.ceil(c.yolk * DAYS), 'шт', unitPrice(prices, 'eggs10'), ['rosstat', PEDIATR]));
  if (c.fish) out.push(need('cf-fish', g, 'Рыбное филе', kg(c.fish) / FISH_YIELD, 'кг', unitPrice(prices, 'fish_fillet'), ['rosstat', PEDIATR],
    { note: 'В схеме рыба каждый день. Если давать её вместо мяса 1–2 раза в неделю, выйдет дешевле.' }));
  if (c.bread) out.push(need('cf-bread', g, 'Хлеб пшеничный', kg(c.bread), 'кг', unitPrice(prices, 'bread_wheat'), ['rosstat', PEDIATR]));
  if (c.vegOil) out.push(need('cf-oil', g, 'Масло растительное', kg(c.vegOil) / OIL_KG_PER_L, 'л', unitPrice(prices, 'oil'), ['rosstat', PEDIATR]));
  if (c.butter) out.push(need('cf-butter', g, 'Масло сливочное', kg(c.butter), 'кг', unitPrice(prices, 'butter'), ['rosstat', PEDIATR]));
  return out;
}

export const sumCost = (needs: Need[]): number => needs.reduce((s, n) => s + n.cost, 0);

/** Сколько экономит прикорм из обычных продуктов против баночек в этом месяце */
export function homeSavings(c: CfDaily, prices: PriceList): number {
  return sumCost(complementaryNeeds(c, 'jars', prices)) - sumCost(complementaryNeeds(c, 'home', prices));
}

export function babyNeeds(age: number, feeding: Feeding, o: BabyOptions, prices: PriceList): Need[] {
  const col = cfColumn(age, o.startedEarly);
  const cf = col ? CF_TABLE[col] : null;
  const out: Need[] = [];
  const f = formulaNeed(age, feeding, cf, prices);
  if (f) out.push(f);
  out.push(diaperNeed(age, prices, o.diapersPerDay, o.diaperPrice));
  if (cf) out.push(...complementaryNeeds(cf, o.variant, prices));
  return out;
}
