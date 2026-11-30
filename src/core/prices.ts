import data from '../data/prices.json';
import type { GoodId, PriceList, RegionCode } from './types';

export const PRICE_PERIOD: string = data.period;
export const PRICE_SOURCE: string = data.source;
export const PLACE_NAMES = data.places as Record<RegionCode, string>;
const TABLE = data.prices as Record<RegionCode, PriceList>;

/** 13 регионов программы по алфавиту и «Россия в среднем» в конце */
export const REGIONS: RegionCode[] = (Object.keys(PLACE_NAMES) as RegionCode[])
  .filter((c) => c !== 'RU')
  .sort((a, b) => PLACE_NAMES[a].localeCompare(PLACE_NAMES[b], 'ru'));
export const ALL_PLACES: RegionCode[] = [...REGIONS, 'RU'];

export const priceList = (region: RegionCode): PriceList => TABLE[region];

/** Во что пересчитать цену Росстата: за сколько единиц покупки она дана */
const PER: Partial<Record<GoodId, number>> = { diapers10: 10, eggs10: 10, wipes20: 20 };

/** Рубли за единицу покупки: за 1 шт., 1 кг или 1 л */
export function unitPrice(prices: PriceList, good: GoodId): number {
  const p = prices[good];
  if (p === undefined) throw new Error('нет цены ' + good);
  return p / (PER[good] ?? 1);
}
