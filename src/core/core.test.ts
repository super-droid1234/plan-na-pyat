import { describe, expect, it } from 'vitest';
import {
  CF_TABLE, cfColumn, cfVolume, complementaryNeeds, diaperNeed, diapersDefault, formulaMl, formulaNeed, homeSavings, sumCost,
} from './baby';
import { int, plural, rub } from './format';
import { ceilTo, monthCost, pathCoverage, regionRow, womenFor, womenForMix } from './fund';
import { babySeries, costSeries, SERIES_MONTHS } from './series';
import { basketItems, coverage, EXTRA, KEYS, nutrient } from './mom';
import { allocate, buildCalendar, buildPlan, DEFAULT_INPUT, type PlanInput } from './plan';
import { ALL_PLACES, priceList, REGIONS, unitPrice } from './prices';
import { calendar, entryStages, momStage, stageLabel } from './stage';
import { decodeInput, encodeInput } from './url';
import type { Need, MomStage } from './types';

const che = priceList('CHE');

describe('стадии и календарь', () => {
  it('после 9-го месяца беременности идёт малыш до месяца', () => {
    const c = calendar({ kind: 'pregnant', month: 8 });
    expect(c.map((s) => (s.kind === 'pregnant' ? 'p' + s.month : 'b' + s.age))).toEqual(['p8', 'p9', 'b0', 'b1', 'b2', 'b3']);
  });
  it('17 точек входа: беременность 5–9 и малыш 0–11', () => {
    expect(entryStages()).toHaveLength(17);
  });
  it('период норм мамы по МР', () => {
    expect(momStage({ kind: 'pregnant', month: 6 }, 'breast')).toBe('P2');
    expect(momStage({ kind: 'pregnant', month: 7 }, 'formula')).toBe('P3');
    expect(momStage({ kind: 'baby', age: 5 }, 'mixed')).toBe('L1');
    expect(momStage({ kind: 'baby', age: 6 }, 'breast')).toBe('L2');
    expect(momStage({ kind: 'baby', age: 2 }, 'formula')).toBeNull();
  });
  it('подписи по-русски', () => {
    expect(stageLabel({ kind: 'baby', age: 0 })).toBe('малышу меньше месяца');
    expect(stageLabel({ kind: 'baby', age: 2 })).toBe('малышу 2 месяца');
    expect(stageLabel({ kind: 'baby', age: 11 })).toBe('малышу 11 месяцев');
  });
});

describe('малыш', () => {
  it('подгузники: нижняя граница NHS/AAP', () => {
    expect(diapersDefault(0)).toBe(8);
    expect(diapersDefault(3)).toBe(8);
    expect(diapersDefault(4)).toBe(6);
    const d = diaperNeed(0, che);
    expect(d.qty).toBe(Math.ceil(8 * 30.4));
    expect(d.unitPrice).toBeCloseTo(che.diapers10 / 10);
  });
  it('своя цена и своё число подгузников', () => {
    const d = diaperNeed(5, che, 5, 12);
    expect(d.qty).toBe(152);
    expect(d.cost).toBeCloseTo(152 * 12);
  });
  it('смесь по табл. 7.5, потолок 1 л и пол 500 мл', () => {
    expect(formulaMl(0, 'formula', null)).toBe(650);
    expect(formulaMl(3, 'formula', null)).toBe(900);
    expect(formulaMl(4, 'formula', null)).toBe(1000);
    expect(formulaMl(0, 'mixed', null)).toBe(325);
    expect(formulaMl(0, 'breast', null)).toBe(0);
    expect(formulaMl(6, 'formula', CF_TABLE['6'])).toBe(1000 - cfVolume(CF_TABLE['6']));
    expect(formulaMl(10, 'formula', CF_TABLE['9-12'])).toBe(500);
  });
  it('порошок 13,2 г на 100 мл', () => {
    const f = formulaNeed(4, 'formula', null, che)!;
    expect(f.qty).toBeCloseTo((1000 * 0.132 * 30.4) / 1000, 5);
    expect(f.divisible).toBe(true);
  });
  it('колонка прикорма: с 6 месяцев, раньше только если педиатр уже ввёл', () => {
    expect(cfColumn(3, true)).toBeNull();
    expect(cfColumn(5, false)).toBeNull();
    expect(cfColumn(5, true)).toBe('4-5');
    expect(cfColumn(6, false)).toBe('6');
    expect(cfColumn(11, false)).toBe('9-12');
  });
  it('домашний прикорм дешевле баночек во всех регионах и во все месяцы', () => {
    for (const r of ALL_PLACES) {
      for (const col of ['6', '7', '8', '9-12'] as const) {
        expect(homeSavings(CF_TABLE[col], priceList(r))).toBeGreaterThan(0);
      }
    }
  });
  it('мясо: в баночке берём объём пюре, дома объём отварного мяса', () => {
    const jars = complementaryNeeds(CF_TABLE['9-12'], 'jars', che).find((n) => n.id === 'cf-meat')!;
    const home = complementaryNeeds(CF_TABLE['9-12'], 'home', che).find((n) => n.id === 'cf-meat')!;
    expect(jars.qty).toBeCloseTo((90 * 30.4) / 1000);
    expect(home.qty).toBeCloseTo((45 * 30.4) / 1000 / 0.65);
  });
});

describe('мама', () => {
  const stages: MomStage[] = ['P2', 'P3', 'L1', 'L2'];
  it('набор закрывает прибавку по белку, кальцию и фолатам', () => {
    for (const s of stages) {
      const c = coverage(s, basketItems(s));
      for (const k of ['protein', 'calcium', 'folate'] as const) expect(c[k].got).toBeGreaterThanOrEqual(c[k].extra);
    }
  });
  it('железо в беременность продуктами не закрыть: честно меньше прибавки', () => {
    for (const s of ['P2', 'P3'] as const) {
      const c = coverage(s, basketItems(s));
      expect(c.iron.got).toBeLessThan(c.iron.extra);
      expect(c.iron.got).toBeGreaterThan(0);
    }
  });
  it('яйцо: 55 г, съедобно 88 %', () => {
    expect(nutrient('eggs10', 10, 'protein')).toBeCloseTo(10 * 0.055 * 0.88 * 1000 * 0.127, 3);
  });
  it('прибавка по табл. 19–20 МР', () => {
    expect(EXTRA.P3.protein).toBe(30);
    expect(EXTRA.L1.protein).toBe(40);
    expect(EXTRA.P2.iron).toBe(15);
    expect(KEYS).toContain('folate');
  });
});

describe('раскладка по номиналу', () => {
  const n = (id: string, cost: number, group: Need['group'] = 'mom', unit: Need['unit'] = 'шт', unitPriceV = cost): Need =>
    ({ id, group, title: id, qty: cost / unitPriceV, unit, unitPrice: unitPriceV, cost, divisible: true, sources: [] });
  it('по порядку групп: что не влезло, берётся частью, дальше ничего', () => {
    const { lines, spent } = allocate([n('f', 3000, 'formula'), n('d', 3000, 'diapers', 'шт', 10), n('m', 100, 'mom')], 5000, []);
    expect(lines[0].inCost).toBe(3000);
    expect(lines[1].inQty).toBe(200);
    expect(lines[2].inQty).toBe(0);
    expect(spent).toBe(5000);
  });
  it('группа, которая не влезает, урезается в одной пропорции', () => {
    const { lines } = allocate([n('d', 3000, 'diapers'), n('veg', 2000, 'complementary', 'кг', 500), n('meat', 2000, 'complementary', 'кг', 1000)], 5000, []);
    expect(lines[1].inQty).toBeCloseTo(2);
    expect(lines[2].inQty).toBeCloseTo(1);
  });
  it('килограммы берутся частью по 100 г', () => {
    const { lines } = allocate([n('a', 4000, 'diapers'), n('kg', 1500, 'mom', 'кг', 500)], 5000, []);
    expect(lines[1].inQty).toBeCloseTo(2);
    expect(lines[1].inCost).toBeCloseTo(1000);
  });
  it('вычеркнутое не покупается и не занимает деньги', () => {
    const { lines, spent } = allocate([n('a', 3000), n('b', 1000)], 5000, ['a']);
    expect(lines[0].excluded).toBe(true);
    expect(lines[1].inCost).toBe(1000);
    expect(spent).toBe(1000);
  });
  it('план: потрачено не больше номинала, остаток и нехватка сходятся', () => {
    for (const r of REGIONS) {
      for (const s of entryStages()) {
        for (const feeding of ['breast', 'mixed', 'formula'] as const) {
          const p = buildPlan({ ...DEFAULT_INPUT, region: r, stage: s, feeding });
          expect(p.spent).toBeLessThanOrEqual(p.input.nominal + 1e-6);
          expect(p.remainder).toBeCloseTo(p.input.nominal - p.spent, 6);
          expect(p.overflow).toBeCloseTo(Math.max(0, p.need - p.spent), 6);
        }
      }
    }
  });
  it('смесь раньше подгузников, подгузники раньше прикорма и набора мамы', () => {
    const p = buildPlan({ ...DEFAULT_INPUT, stage: { kind: 'baby', age: 9 }, feeding: 'mixed' });
    const order = p.lines.map((l) => l.group);
    expect(order.indexOf('formula')).toBeLessThan(order.indexOf('diapers'));
    expect(order.indexOf('diapers')).toBeLessThan(order.indexOf('complementary'));
  });
  it('беременность: без подгузников, соль только в первом месяце', () => {
    const input: PlanInput = { ...DEFAULT_INPUT, stage: { kind: 'pregnant', month: 5 } };
    const cal = buildCalendar(input);
    expect(cal[0].lines.some((l) => l.group === 'diapers')).toBe(false);
    expect(cal[0].lines.some((l) => l.id === 'salt')).toBe(true);
    expect(cal[1].lines.some((l) => l.id === 'salt')).toBe(false);
    expect(cal[5].lines.some((l) => l.group === 'diapers')).toBe(true);
  });
  it('в беременность 5 000 ₽ закрывают весь набор мамы во всех регионах', () => {
    for (const r of ALL_PLACES) {
      for (const m of [5, 6, 7, 8, 9]) {
        const p = buildPlan({ ...DEFAULT_INPUT, region: r, stage: { kind: 'pregnant', month: m } });
        expect(p.overflow).toBe(0);
      }
    }
  });
});

describe('фонд', () => {
  it('женщины на бюджет', () => {
    expect(womenFor(5_000_000, 5000)).toBe(166);
    expect(womenFor(5_000_000, 10_000)).toBe(83);
  });
  it('округление номинала вверх до 500 ₽', () => {
    expect(ceilTo(10_001)).toBe(10_500);
    expect(ceilTo(9_500)).toBe(9_500);
  });
  it('покрытие: остаток переходит вперёд, недобор назад не переносится', () => {
    expect(pathCoverage([2000, 8000], 5000)).toBe(1);
    expect(pathCoverage([8000, 2000], 5000)).toBeCloseTo(0.7);
    expect(pathCoverage([6000, 6000], 5000)).toBeCloseTo(10 / 12);
  });
  it('разный номинал беременным и мамам малышей', () => {
    expect(womenForMix(5_000_000, 5000, 5000, 0.5)).toBe(166);
    expect(womenForMix(6_000_000, 5000, 15000, 0.5)).toBe(100);
  });
  it('корзина месяца складывается из частей', () => {
    const c = monthCost(che, { kind: 'baby', age: 7 }, 'formula', 'home');
    expect(c.total).toBeCloseTo(c.formula + c.diapers + c.complementary + c.mom);
    expect(c.mom).toBe(0);
  });
  it('строка региона: беременным хватает, мамам малышей нет; номинал средней корзины округлён вверх', () => {
    for (const r of ALL_PLACES) {
      const row = regionRow(r, 'home', 5000);
      expect(row.pregnant).toBeLessThan(5000);
      expect(row.coverPregnant).toBeGreaterThan(row.coverBreast);
      expect(row.coverBreast).toBeLessThan(1);
      expect(row.needBreast).toBeGreaterThanOrEqual(row.breast);
      expect(row.needBreast - row.breast).toBeLessThan(500);
    }
  });
  it('ряд по месяцам с января 2025 по последний месяц', () => {
    const s = costSeries('RU', { kind: 'baby', age: 6 }, 'breast', 'home');
    expect(s).toHaveLength(SERIES_MONTHS.length);
    expect(s[0].month).toBe('2025-01');
    expect(s.every((x) => x.cost > 0)).toBe(true);
    const b = babySeries('CHE', 'formula', 'jars');
    expect(b[b.length - 1].cost).toBeGreaterThan(0);
  });
});

describe('адрес плана', () => {
  it('туда и обратно', () => {
    const input: PlanInput = { ...DEFAULT_INPUT, region: 'TUL', stage: { kind: 'pregnant', month: 7 }, feeding: 'mixed', variant: 'home',
      startedEarly: true, diapersPerDay: 7, diaperPrice: 14.5, nominal: 6000, excluded: ['diapers', 'mom-fish'] };
    const back = decodeInput(encodeInput(input, 3))!;
    expect(back.input).toEqual(input);
    expect(back.month).toBe(3);
  });
  it('мусор в адресе не ломает приложение', () => {
    expect(decodeInput('r=XXX&s=b3')).toBeNull();
    expect(decodeInput('r=CHE&s=p3')).toBeNull();
    expect(decodeInput('r=CHE&s=b12')).toBeNull();
    const d = decodeInput('r=CHE&s=b3&x=%3Cscript%3E,diapers&d=99')!;
    expect(d.input.excluded).toEqual(['diapers']);
    expect(d.input.diapersPerDay).toBeUndefined();
  });
});

describe('формат', () => {
  it('склонения и рубли', () => {
    expect(plural(1, ['месяц', 'месяца', 'месяцев'])).toBe('месяц');
    expect(plural(3, ['месяц', 'месяца', 'месяцев'])).toBe('месяца');
    expect(plural(11, ['месяц', 'месяца', 'месяцев'])).toBe('месяцев');
    expect(plural(21, ['месяц', 'месяца', 'месяцев'])).toBe('месяц');
    expect(rub(5000).replace(/\s/g, ' ')).toBe('5 000 ₽');
    expect(int(1234.6).replace(/\s/g, ' ')).toBe('1 235');
  });
  it('цена за штуку подгузника', () => {
    expect(unitPrice(che, 'diapers10')).toBeCloseTo(che.diapers10 / 10);
    expect(sumCost([])).toBe(0);
  });
});
