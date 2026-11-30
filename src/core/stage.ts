import { plural } from './format';
import type { Feeding, MomStage, Stage } from './types';

export const FIRST_PREGNANCY_MONTH = 5; // программа берёт беременных с 5-го месяца
export const PROGRAM_MONTHS = 6;

export function nextStage(s: Stage): Stage {
  if (s.kind === 'pregnant') return s.month >= 9 ? { kind: 'baby', age: 0 } : { kind: 'pregnant', month: s.month + 1 };
  return { kind: 'baby', age: s.age + 1 };
}

/** Полгода сертификата начиная с текущего месяца */
export function calendar(start: Stage, months = PROGRAM_MONTHS): Stage[] {
  const out: Stage[] = [start];
  while (out.length < months) out.push(nextStage(out[out.length - 1]));
  return out;
}

/** Все точки входа в программу: беременность 5–9 месяцев и малыш 0–11 месяцев */
export function entryStages(): Stage[] {
  const out: Stage[] = [];
  for (let m = FIRST_PREGNANCY_MONTH; m <= 9; m++) out.push({ kind: 'pregnant', month: m });
  for (let a = 0; a <= 11; a++) out.push({ kind: 'baby', age: a });
  return out;
}

/** Период для норм мамы по МР 2.3.1.0253-21: 2-й или 3-й триместр, кормление 1–6 или 7–12 месяцев */
export function momStage(s: Stage, feeding: Feeding): MomStage | null {
  if (s.kind === 'pregnant') return s.month <= 6 ? 'P2' : 'P3';
  if (feeding === 'formula') return null; // без грудного вскармливания прибавки к норме нет
  return s.age < 6 ? 'L1' : 'L2';
}

export function stageLabel(s: Stage): string {
  if (s.kind === 'pregnant') return s.month + '-й месяц беременности';
  if (s.age === 0) return 'малышу меньше месяца';
  return 'малышу ' + s.age + ' ' + plural(s.age, ['месяц', 'месяца', 'месяцев']);
}

export function stageShort(s: Stage): string {
  if (s.kind === 'pregnant') return s.month + '-й мес. беременности';
  if (s.age === 0) return 'до месяца';
  return s.age + ' ' + plural(s.age, ['месяц', 'месяца', 'месяцев']);
}

export const sameStage = (a: Stage, b: Stage): boolean =>
  a.kind === 'pregnant' ? b.kind === 'pregnant' && a.month === b.month : b.kind === 'baby' && a.age === b.age;
