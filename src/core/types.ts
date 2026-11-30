import type pricesJson from '../data/prices.json';

export type GoodId = keyof typeof pricesJson.goods;
export type RegionCode = 'BRY' | 'VLA' | 'VGG' | 'VLG' | 'MOS' | 'NIZ' | 'NGR' | 'NVS' | 'OMS' | 'PSK' | 'SVE' | 'TUL' | 'CHE' | 'RU';
export type Feeding = 'breast' | 'mixed' | 'formula';
export type Variant = 'jars' | 'home';
export type Stage = { kind: 'pregnant'; month: number } | { kind: 'baby'; age: number };
export type MomStage = 'P2' | 'P3' | 'L1' | 'L2';

/** Цены одного места: id товара -> рубли за единицу Росстата (кг, л, 10 шт. и т. п.) */
export type PriceList = Record<GoodId, number>;

export interface Nutrients {
  kcal: number;
  protein: number;
  calcium: number;
  iron: number;
  folate: number;
  vitC: number;
}
export type Composition = Partial<Record<GoodId, Nutrients>>;

export type Group = 'formula' | 'diapers' | 'complementary' | 'mom';

export interface Need {
  id: string;
  group: Group;
  title: string;
  /** количество в единицах покупки */
  qty: number;
  unit: 'шт' | 'кг' | 'л';
  /** рубли за единицу покупки */
  unitPrice: number;
  cost: number;
  /** можно купить часть (подгузники, смесь) */
  divisible: boolean;
  note?: string;
  sources: string[];
  /** товар Росстата (для подсчёта веществ в наборе мамы) */
  good?: GoodId;
}

export interface PlanLine extends Need {
  /** сколько из этого покупается на сертификат */
  inQty: number;
  inCost: number;
  excluded: boolean;
}
