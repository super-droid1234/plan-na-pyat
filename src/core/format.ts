/** Форматирование чисел и слов для русского интерфейса. */
const NBSP = String.fromCharCode(160);
const nf0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export const rub = (v: number): string => nf0.format(Math.round(v)) + NBSP + '₽';
export const int = (v: number): string => nf0.format(Math.round(v));
export const dec = (v: number): string => nf1.format(v);
export const pct = (v: number): string => nf0.format(Math.round(v * 100)) + NBSP + '%';

/** plural(5, ['месяц', 'месяца', 'месяцев']) */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(Math.trunc(n)) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export const MONTHS_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
export const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];

/** «2025-01» -> «январе 2025» (в январе 2025) */
export function ymPrep(s: string): string {
  const [y, m] = s.split('-').map(Number);
  return MONTHS_PREP[m - 1] + ' ' + y;
}

/** «2026-09» -> «сентябрь 2026» */
export function ym(s: string): string {
  const [y, m] = s.split('-').map(Number);
  return MONTHS_NOM[m - 1] + ' ' + y;
}

/** Количество для списка покупок: 1,5 кг, 300 шт., 2 л, 400 г */
export function qty(v: number, unit: string): string {
  if (unit === 'шт') return int(v) + NBSP + 'шт.';
  if (unit === 'кг' && v < 1) return int(Math.round((v * 1000) / 10) * 10) + NBSP + 'г';
  return dec(Math.round(v * 10) / 10) + NBSP + unit;
}
