import { DEFAULT_INPUT, NOMINAL, type PlanInput } from './plan';
import { ALL_PLACES } from './prices';
import type { Feeding, RegionCode, Stage, Variant } from './types';

const FEED: Record<string, Feeding> = { b: 'breast', m: 'mixed', f: 'formula' };
const FEED_BACK: Record<Feeding, string> = { breast: 'b', mixed: 'm', formula: 'f' };

export function stageCode(s: Stage): string {
  return s.kind === 'pregnant' ? 'p' + s.month : 'b' + s.age;
}

export function parseStage(code: string | null): Stage | null {
  const m = /^([pb])(\d{1,2})$/.exec(code ?? '');
  if (!m) return null;
  const n = Number(m[2]);
  if (m[1] === 'p') return n >= 5 && n <= 9 ? { kind: 'pregnant', month: n } : null;
  return n <= 11 ? { kind: 'baby', age: n } : null;
}

/** План в адресе страницы: им можно поделиться ссылкой или QR, на сервер ничего не уходит */
export function encodeInput(i: PlanInput, month = 0): string {
  const q = new URLSearchParams();
  q.set('r', i.region);
  q.set('s', stageCode(i.stage));
  q.set('f', FEED_BACK[i.feeding]);
  q.set('v', i.variant === 'home' ? 'h' : 'j');
  if (i.startedEarly) q.set('e', '1');
  if (i.diapersPerDay) q.set('d', String(i.diapersPerDay));
  if (i.diaperPrice) q.set('dp', String(Math.round(i.diaperPrice * 100) / 100));
  if (i.nominal !== NOMINAL) q.set('n', String(i.nominal));
  if (i.excluded.length) q.set('x', i.excluded.join(','));
  if (month) q.set('m', String(month));
  return q.toString();
}

export function decodeInput(query: string): { input: PlanInput; month: number } | null {
  const q = new URLSearchParams(query);
  const region = q.get('r') as RegionCode | null;
  const stage = parseStage(q.get('s'));
  if (!region || !ALL_PLACES.includes(region) || !stage) return null;
  const num = (k: string, lo: number, hi: number) => {
    const v = Number(q.get(k));
    return q.has(k) && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined;
  };
  const input: PlanInput = {
    ...DEFAULT_INPUT,
    region,
    stage,
    feeding: FEED[q.get('f') ?? 'b'] ?? 'breast',
    variant: (q.get('v') === 'h' ? 'home' : 'jars') as Variant,
    startedEarly: q.get('e') === '1',
    diapersPerDay: num('d', 1, 14),
    diaperPrice: num('dp', 1, 200),
    nominal: num('n', 500, 50000) ?? NOMINAL,
    excluded: (q.get('x') ?? '').split(',').filter((s) => /^[a-z-]+$/.test(s)),
  };
  return { input, month: num('m', 0, 5) ?? 0 };
}
