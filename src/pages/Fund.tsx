import { useMemo, useState } from 'preact/hooks';
import { avg, BABY_ENTRIES, monthCost, pathCosts, pathCoverage, PREGNANT_ENTRIES, regionRow, womenFor, womenForMix, ceilTo, type MonthCost } from '../core/fund';
import { int, pct, rub, ym, ymPrep, MONTHS_NOM } from '../core/format';
import { ALL_PLACES, PLACE_NAMES, PRICE_PERIOD, priceList } from '../core/prices';
import { babySeries, priceChange, SERIES_MONTHS } from '../core/series';
import { calendar, entryStages } from '../core/stage';
import type { Feeding, GoodId, RegionCode, Stage, Variant } from '../core/types';
import { parseStage, stageCode } from '../core/url';
import { href } from '../router';
import { GROUP_LABEL, Src, TableWrap } from '../ui/common';
import { RegionSelect } from '../ui/form';

const PARTS: Array<keyof Omit<MonthCost, 'total'>> = ['formula', 'diapers', 'complementary', 'mom'];
const COLORS: Record<string, string> = { formula: 'var(--formula)', diapers: 'var(--diapers)', complementary: 'var(--complementary)', mom: 'var(--mom)' };
const BOM = String.fromCharCode(0xfeff);

function niceStep(max: number): number {
  const raw = max / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
}

function PathChart({ months, labels, nominal }: { months: MonthCost[]; labels: string[]; nominal: number }) {
  const W = 640, H = 280, L = 56, B = 40, T = 16;
  const max = Math.max(nominal, ...months.map((m) => m.total)) * 1.08;
  const step = niceStep(max);
  const y = (v: number) => H - B - ((H - B - T) * v) / max;
  const bw = (W - L - 16) / months.length;
  const summary = months.map((m, i) => labels[i] + ': ' + rub(m.total)).join('; ');
  return (
    <svg class="chart" viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label={'Корзина по месяцам и номинал ' + rub(nominal) + '. ' + summary}>
      {Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map((v) => (
        <g key={v}>
          <line class="axis" x1={L} x2={W - 8} y1={y(v)} y2={y(v)} />
          <text x={L - 8} y={y(v) + 4} text-anchor="end">{int(v / 1000)}{v ? ' тыс.' : ''}</text>
        </g>
      ))}
      {months.map((m, i) => {
        let acc = 0;
        const x = L + i * bw + bw * 0.18;
        return (
          <g key={i}>
            {PARTS.map((p) => {
              const v = m[p];
              if (v <= 0) return null;
              const y0 = y(acc), y1 = y(acc + v);
              acc += v;
              return <rect key={p} x={x} y={y1} width={bw * 0.64} height={y0 - y1} fill={COLORS[p]} />;
            })}
            <text x={x + bw * 0.32} y={H - B + 18} text-anchor="middle">{labels[i]}</text>
            <text x={x + bw * 0.32} y={y(m.total) - 6} text-anchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{(Math.round(m.total / 100) / 10).toLocaleString('ru-RU')}</text>
          </g>
        );
      })}
      <line class="nominal" x1={L} x2={W - 8} y1={y(nominal)} y2={y(nominal)} />
      <text x={W - 10} y={y(nominal) - 6} text-anchor="end" style={{ fill: 'var(--ink)', fontWeight: 600 }}>номинал {rub(nominal)}</text>
    </svg>
  );
}

function TrendChart({ points, nominal }: { points: Array<{ month: string; cost: number }>; nominal: number }) {
  const W = 640, H = 240, L = 56, B = 36, T = 16;
  const max = Math.max(nominal, ...points.map((p) => p.cost)) * 1.1;
  const step = niceStep(max);
  const x = (i: number) => L + ((W - L - 16) * i) / (points.length - 1);
  const y = (v: number) => H - B - ((H - B - T) * v) / max;
  const d = points.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.cost).toFixed(1)).join(' ');
  const first = points[0], last = points[points.length - 1];
  return (
    <svg class="chart" viewBox={'0 0 ' + W + ' ' + H} role="img"
      aria-label={'Стоимость корзины: ' + ym(first.month) + ' ' + rub(first.cost) + ', ' + ym(last.month) + ' ' + rub(last.cost) + '. Номинал ' + rub(nominal) + '.'}>
      {Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map((v) => (
        <g key={v}>
          <line class="axis" x1={L} x2={W - 8} y1={y(v)} y2={y(v)} />
          <text x={L - 8} y={y(v) + 4} text-anchor="end">{int(v / 1000)}{v ? ' тыс.' : ''}</text>
        </g>
      ))}
      {points.map((p, i) => {
        const [yy, mm] = p.month.split('-').map(Number);
        return (mm - 1) % 3 === 0 ? <text key={p.month} x={x(i)} y={H - B + 18} text-anchor="middle">{MONTHS_NOM[mm - 1].slice(0, 3)} {String(yy).slice(2)}</text> : null;
      })}
      <path d={d} fill="none" stroke="var(--violet)" stroke-width="3" stroke-linejoin="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.cost)} r="3" fill="var(--violet)" />)}
      <line class="nominal" x1={L} x2={W - 8} y1={y(nominal)} y2={y(nominal)} />
      <text x={W - 10} y={y(nominal) - 6} text-anchor="end" style={{ fill: 'var(--ink)', fontWeight: 600 }}>номинал {rub(nominal)}</text>
    </svg>
  );
}

function csvDownload(name: string, rows: Array<Array<string | number>>) {
  const cell = (c: string | number) => (typeof c === 'number' ? String(Math.round(c * 100) / 100).replace('.', ',') : '"' + c.replace(/"/g, '""') + '"');
  const text = BOM + rows.map((r) => r.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const WATCH: Array<[GoodId, string]> = [
  ['diapers10', 'Подгузники'], ['formula', 'Сухие смеси'], ['jar_veg', 'Овощные пюре'], ['jar_meat', 'Мясные пюре'],
  ['kid_curd', 'Творожок детский'], ['beef_boneless', 'Говядина без кости'], ['fish_fillet', 'Рыбное филе'], ['eggs10', 'Яйца'],
];

const ENTRIES: Array<[string, string]> = [['p5', 'беременность 5 мес.'], ['p8', 'беременность 8 мес.'], ['b0', 'малыш до месяца'], ['b3', 'малыш 3 мес.'], ['b6', 'малыш 6 мес.']];

export default function Fund() {
  const [variant, setVariant] = useState<Variant>('home');
  const [nominal, setNominal] = useState(5000);
  const [budget, setBudget] = useState(5_000_000);
  const [share, setShare] = useState(50);
  const [region, setRegion] = useState<RegionCode>('CHE');
  const [entry, setEntry] = useState('p5');
  const [feeding, setFeeding] = useState<Feeding>('breast');

  const rows = useMemo(() => ALL_PLACES.map((r) => regionRow(r, variant, nominal)), [variant, nominal]);
  const regs = rows.filter((r) => r.region !== 'RU').sort((a, b) => b.needBreast - a.needBreast);
  const ru = rows.find((r) => r.region === 'RU')!;
  const pregAvg = avg(regs.map((r) => r.pregnant));
  const babyMin = Math.min(...regs.map((r) => Math.min(r.breast, r.formula)));
  const babyMax = Math.max(...regs.map((r) => Math.max(r.breast, r.formula)));
  const coverPreg = avg(regs.map((r) => r.coverPregnant));
  const coverBaby = avg(regs.map((r) => (r.coverBreast + r.coverFormula) / 2));
  const needMin = Math.min(...regs.map((r) => Math.min(r.needBreast, r.needFormula)));
  const needMax = Math.max(...regs.map((r) => Math.max(r.needBreast, r.needFormula)));

  const prices = priceList(region);
  const start = parseStage(entry) as Stage;
  const path = calendar(start).map((s) => monthCost(prices, s, feeding, variant));
  const pathLabels = calendar(start).map((s) => (s.kind === 'pregnant' ? s.month + ' мес. бер.' : s.age + ' мес.'));
  const pathCover = pathCoverage(path.map((m) => m.total), nominal);
  const row = rows.find((r) => r.region === region)!;

  const babyNeed = feeding === 'breast' ? row.needBreast : row.needFormula;
  const sh = Math.min(100, Math.max(0, share)) / 100;
  const pregCosts = PREGNANT_ENTRIES.map((s) => pathCosts(prices, s, feeding, variant));
  const babyCosts = BABY_ENTRIES.map((s) => pathCosts(prices, s, feeding, variant));
  const coverAt = (nP: number, nB: number) => ({
    p: avg(pregCosts.map((c) => pathCoverage(c, nP))),
    b: avg(babyCosts.map((c) => pathCoverage(c, nB))),
  });
  const scen = [
    { name: 'Как сейчас: ' + rub(nominal) + ' всем', nP: nominal, nB: nominal },
    { name: rub(nominal) + ' беременным, ' + rub(babyNeed) + ' мамам малышей', nP: nominal, nB: babyNeed },
    { name: rub(ceilTo((nominal + babyNeed) / 2)) + ' всем', nP: ceilTo((nominal + babyNeed) / 2), nB: ceilTo((nominal + babyNeed) / 2) },
  ];
  const series = useMemo(() => babySeries(region, feeding, variant), [region, feeding, variant]);
  const s0 = series[0], s1 = series[series.length - 1];

  const exportTable = () => csvDownload('plan-na-pyat-regiony.csv', [
    ['Регион', 'Месяц беременности, ₽', 'Месяц с малышом, грудное, ₽', 'Месяц с малышом, смесь, ₽', 'Номинал закрывает за полгода: вошли беременными', 'Номинал закрывает: мамы малышей, грудное', 'Номинал закрывает: мамы малышей, смесь', 'Номинал средней корзины с малышом, грудное, ₽', 'Номинал средней корзины с малышом, смесь, ₽', 'Прикорм', 'Номинал, ₽', 'Цены за'],
    ...rows.map((r) => [PLACE_NAMES[r.region], r.pregnant, r.breast, r.formula, r.coverPregnant, r.coverBreast, r.coverFormula, r.needBreast, r.needFormula, variant === 'home' ? 'из обычных продуктов' : 'баночки', nominal, PRICE_PERIOD]),
  ]);
  const exportMonths = () => {
    const out: Array<Array<string | number>> = [['Регион', 'Месяц программы', 'Кормление', 'Прикорм', 'Смесь, ₽', 'Подгузники, ₽', 'Прикорм, ₽', 'Маме, ₽', 'Итого, ₽', 'Цены за']];
    for (const r of ALL_PLACES) for (const f of ['breast', 'formula'] as Feeding[]) for (const v of ['home', 'jars'] as Variant[]) for (const s of entryStages()) {
      const c = monthCost(priceList(r), s, f, v);
      out.push([PLACE_NAMES[r], stageCode(s), f === 'breast' ? 'грудное' : 'смесь', v === 'home' ? 'из обычных продуктов' : 'баночки', c.formula, c.diapers, c.complementary, c.mom, c.total, PRICE_PERIOD]);
    }
    csvDownload('plan-na-pyat-mesyacy.csv', out);
  };
  const feedWord = feeding === 'breast' ? 'грудное' : 'смесь';

  return (
    <div>
      <h1>Хватает ли 5&nbsp;000&nbsp;₽: расчёт для фонда</h1>
      <p class="lead" style={{ maxWidth: '52ch' }}>Базовая корзина мамы и малыша по ценам Росстата в 13 регионах программы, {ym(PRICE_PERIOD)}. <a href={href('/istochniki')}>Методика и источники</a></p>

      <div class="facts" style={{ marginTop: '24px' }}>
        <div class="fact"><b class="num">{pct(coverPreg)}</b><p>корзины за полгода закрывает {rub(nominal)} тем, кто вошёл в программу беременной. Месяц беременности стоит {rub(pregAvg)}, остаток уходит на подгузники после родов.</p></div>
        <div class="fact"><b class="num">{pct(coverBaby)}</b><p>корзины закрывает {rub(nominal)} мамам малышей до года: месяц с малышом стоит {int(babyMin / 1000)}–{int(babyMax / 1000)} тыс. ₽ в зависимости от региона и кормления.</p></div>
        <div class="fact"><b class="num">{int(needMin / 1000)}–{int(needMax / 1000)} тыс. ₽</b><p>номинал, который закрывает среднюю корзину мамы с малышом. Беременным хватает текущего.</p></div>
      </div>

      <div class="controls no-print" style={{ marginTop: '32px' }}>
        <fieldset style={{ margin: 0, minWidth: 'min(100%, 440px)' }}>
          <legend>Прикорм в расчёте</legend>
          <div class="choices row">
            <label class="choice"><input type="radio" name="fv" checked={variant === 'home'} onChange={() => setVariant('home')} /><span><b>Из обычных продуктов</b></span></label>
            <label class="choice"><input type="radio" name="fv" checked={variant === 'jars'} onChange={() => setVariant('jars')} /><span><b>Баночки</b></span></label>
          </div>
        </fieldset>
        <label class="field" for="f-nominal"><span>Номинал сейчас, ₽ в месяц</span>
          <input id="f-nominal" type="number" min={1000} step={500} value={nominal} inputMode="numeric"
            onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 1000 && v <= 50000) setNominal(v); }} />
        </label>
      </div>

      <h2>Регионы: где номинала не хватает</h2>
      <p class="scroll-hint">Таблицу можно листать вбок.</p>
      <TableWrap label="Регионы: стоимость корзины и номинал">
        <table>
          <caption>Средний месяц: беременность 5–9 мес., малыш 0–11 мес. «Закрывают» посчитано за полгода программы для каждой точки входа: остаток месяца переходит дальше, недобор нет. Прикорм с 6 месяцев.</caption>
          <thead>
            <tr>
              <th scope="col" rowSpan={2}>Регион</th>
              <th scope="col" rowSpan={2}>Месяц беремен&shy;ности</th>
              <th scope="colgroup" colSpan={2}>Месяц с малышом</th>
              <th scope="colgroup" colSpan={2}>{rub(nominal)} закрывают за полгода</th>
              <th scope="colgroup" colSpan={2}>Номинал средней корзины с малышом</th>
            </tr>
            <tr>
              <th scope="col">грудное</th>
              <th scope="col">смесь</th>
              <th scope="col">вошедшим беременными</th>
              <th scope="col">мамам малышей</th>
              <th scope="col">грудное</th>
              <th scope="col">смесь</th>
            </tr>
          </thead>
          <tbody>
            {[...regs, ru].map((r) => (
              <tr key={r.region} class={r.region === 'RU' ? 'total' : ''}>
                <th scope="row" style={{ textAlign: 'left', fontWeight: r.region === 'RU' ? 700 : 400 }}>{PLACE_NAMES[r.region]}</th>
                <td class={r.pregnant <= nominal ? 'ok' : 'bad'}>{rub(r.pregnant)}</td>
                <td class={r.breast <= nominal ? 'ok' : 'bad'}>{rub(r.breast)}</td>
                <td class={r.formula <= nominal ? 'ok' : 'bad'}>{rub(r.formula)}</td>
                <td class={r.coverPregnant >= 0.995 ? 'ok' : ''}>{pct(r.coverPregnant)}</td>
                <td class="bad">{pct((r.coverBreast + r.coverFormula) / 2)}</td>
                <td>{rub(r.needBreast)}</td>
                <td>{rub(r.needFormula)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <p class="small muted">Зелёным: номинала хватает, красным: не хватает. Регионы по убыванию нужного номинала. <Src id="rosstat" /></p>
      <div class="btns no-print">
        <button class="btn quiet" type="button" onClick={exportTable}>Скачать таблицу CSV</button>
        <button class="btn quiet" type="button" onClick={exportMonths}>Скачать все месяцы CSV</button>
      </div>

      <h2>Полгода одной семьи</h2>
      <div class="controls no-print">
        <RegionSelect region={region} onChange={setRegion} id="f-region" />
        <label class="field" for="f-entry"><span>Вошла в программу</span>
          <select id="f-entry" value={entry} onChange={(e) => setEntry((e.target as HTMLSelectElement).value)}>
            {ENTRIES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label class="field" for="f-feed"><span>Кормление</span>
          <select id="f-feed" value={feeding} onChange={(e) => setFeeding((e.target as HTMLSelectElement).value as Feeding)}>
            <option value="breast">грудное</option>
            <option value="formula">смесь</option>
          </select>
        </label>
      </div>
      <PathChart months={path} labels={pathLabels} nominal={nominal} />
      <ul class="legend">{PARTS.map((p) => <li key={p}><i style={{ background: COLORS[p] }} />{GROUP_LABEL[p]}</li>)}<li><i style={{ background: 'none', borderTop: '2px dashed var(--ink)', height: 0 }} />номинал</li></ul>
      <p>Подписи над столбиками: тысяч рублей в месяц. Эта семья за полгода получит {rub(nominal * 6)}, корзина стоит {rub(path.reduce((s, m) => s + m.total, 0))}: номинал закрывает <b>{pct(pathCover)}</b>.</p>

      <h2>Номинал по нужде</h2>
      <p>В беременность корзина дешевле номинала, после родов дороже в 2–3 раза. Можно оставить {rub(nominal)} беременным и поднять номинал мамам малышей. Посчитайте на своём бюджете.</p>
      <div class="controls no-print">
        <label class="field" for="f-budget"><span>Бюджет программы, ₽</span>
          <input id="f-budget" type="number" min={100000} step={100000} value={budget} inputMode="numeric"
            onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 100000) setBudget(v); }} />
        </label>
        <label class="field" for="f-share"><span>Беременных среди участниц, %</span>
          <input id="f-share" type="number" min={0} max={100} step={5} value={share} inputMode="numeric"
            onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 0 && v <= 100) setShare(v); }} />
        </label>
      </div>
      <TableWrap label="Варианты номинала">
        <table>
          <caption>{PLACE_NAMES[region]}, {feedWord}, полгода программы. Долю беременных фонд знает лучше: поставьте свою. В новости фонда: 5 млн ₽ и 170 женщин. <Src id="fund-news" /></caption>
          <thead><tr><th scope="col">Вариант</th><th scope="col">Женщин на бюджет</th><th scope="col">Закрывает корзины: беременным</th><th scope="col">мамам малышей</th></tr></thead>
          <tbody>
            {scen.map((s) => {
              const c = coverAt(s.nP, s.nB);
              return (
                <tr key={s.name}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 400 }}>{s.name}</th>
                  <td>{int(s.nP === s.nB ? womenFor(budget, s.nP) : womenForMix(budget, s.nP, s.nB, sh))}</td>
                  <td>{pct(c.p)}</td>
                  <td>{pct(c.b)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
      <p class="muted">Выбор для фонда: больше семей на часть нужд или меньше семей на все нужды. Номинал по нужде не тратит лишнего на беременных и закрывает корзину мамам малышей.</p>

      <h2>Как менялась стоимость</h2>
      <p class="muted">Средний месяц с малышом, {PLACE_NAMES[region]}, {feedWord}: в {ymPrep(s0.month)} корзина стоила {rub(s0.cost)}, в {ymPrep(s1.month)} {rub(s1.cost)}. Номинал {rub(nominal)} закрывал {pct(Math.min(1, nominal / s0.cost))} месяца, теперь {pct(Math.min(1, nominal / s1.cost))}.</p>
      <TrendChart points={series} nominal={nominal} />
      <TableWrap label="Как менялись цены">
        <table>
          <caption>{PLACE_NAMES[region]}: цена в {ymPrep(SERIES_MONTHS[0])} и в {ymPrep(SERIES_MONTHS[SERIES_MONTHS.length - 1])}. Подгузники за 10 шт., яйца за 10 шт., остальное за кг. <Src id="rosstat" /></caption>
          <thead><tr><th scope="col">Товар</th><th scope="col">Было</th><th scope="col">Стало</th><th scope="col">Изменение</th></tr></thead>
          <tbody>
            {WATCH.map(([g, t]) => {
              const c = priceChange(region, g);
              if (!c) return null;
              return (
                <tr key={g}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 400 }}>{t}</th>
                  <td>{rub(c.from)}</td>
                  <td>{rub(c.to)}</td>
                  <td class={c.change > 0.005 ? 'bad' : c.change < -0.005 ? 'ok' : ''}>{c.change > 0 ? '+' : c.change < 0 ? '−' : ''}{pct(Math.abs(c.change))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>

      <h2>Как считали</h2>
      <ul>
        <li>Цены: средние потребительские цены Росстата по региону за {ym(PRICE_PERIOD)}, ряд с января 2025 года. <Src id="rosstat" /></li>
        <li>Подгузники: нижняя граница NHS и AAP: 8 в сутки до 4 месяцев, 6 после. <Src id="nhs-nappies" />, <Src id="aap-diapers" /></li>
        <li>Смесь: объёмы табл. 7.5 Программы Союза педиатров, не больше 1 л в сутки, во втором полугодии не меньше 500 мл, 13,2 г сухой смеси на 100 мл. <Src id="pediatr-program" /></li>
        <li>Прикорм: с 6 месяцев по схеме табл. 5.1 той же Программы. <Src id="pediatr-program" />, <Src id="who-feeding" /></li>
        <li>Маме: короткий набор продуктов под прибавку к норме по белку, кальцию и фолатам. При кормлении только смесью прибавки нет. <Src id="mr-norms" /></li>
        <li>Полгода: остаток сертификата переходит на следующий месяц (на карте или подгузниками про запас), недобор следующими сертификатами не покрыть.</li>
        <li>Чего здесь нет: одежды, лекарств, гигиены кроме подгузников, детских каш (Росстат их не наблюдает). Корзина минимальная.</li>
      </ul>
      <p><a href={href('/istochniki')}>Все источники и допущения</a></p>
    </div>
  );
}
