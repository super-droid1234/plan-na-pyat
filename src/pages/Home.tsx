import { useState } from 'preact/hooks';
import { CF_TABLE, DAYS, diapersDefault, homeSavings } from '../core/baby';
import { pct, plural, rub } from '../core/format';
import { avg, regionRow } from '../core/fund';
import { buildPlan, DEFAULT_INPUT } from '../core/plan';
import { PLACE_NAMES, priceList, REGIONS, unitPrice } from '../core/prices';
import { stageLabel } from '../core/stage';
import type { RegionCode, Stage } from '../core/types';
import { encodeInput } from '../core/url';
import { go, href } from '../router';
import { getLastPlan } from '../store';
import { BudgetBar, Src } from '../ui/common';
import { RegionSelect, StagePicker } from '../ui/form';
import { PlanList } from '../ui/PlanSheet';

function facts() {
  const pcs = Math.ceil(diapersDefault(0) * DAYS);
  const diapers = REGIONS.map((r) => ({ r, v: pcs * unitPrice(priceList(r), 'diapers10') })).sort((a, b) => a.v - b.v);
  const savings = homeSavings(CF_TABLE['9-12'], priceList('RU'));
  const cover = avg(REGIONS.map((r) => { const x = regionRow(r, 'home', 5000); return (x.coverBreast + x.coverFormula) / 2; }));
  return { pcs, low: diapers[0], high: diapers[diapers.length - 1], savings, cover };
}

export function Home() {
  const [stage, setStage] = useState<Stage>({ kind: 'baby', age: 6 });
  const [region, setRegion] = useState<RegionCode>('CHE');
  const input = { ...DEFAULT_INPUT, stage, region };
  const plan = buildPlan(input);
  const f = facts();
  const last = getLastPlan();
  return (
    <>
      <div class="hero">
        <div>
          <h1>На что потратить сертификат 5&nbsp;000&nbsp;₽ в этом месяце</h1>
          <p class="lead">Список покупок маме и малышу по возрасту и по ценам вашего региона. Для программы фонда «Выручаем» и «Пятёрочки».</p>
          <form onSubmit={(e) => { e.preventDefault(); go('/plan', encodeInput(input)); }}>
            <StagePicker stage={stage} onChange={setStage} idPrefix="home" />
            <RegionSelect region={region} onChange={setRegion} id="home-region" />
            <div class="btns">
              <button class="btn" type="submit">Открыть мой план</button>
              {last && <a class="btn ghost" href={href('/plan', last)}>Мой прошлый план</a>}
            </div>
          </form>
          <p class="small muted">Без регистрации и без личных данных. После первого открытия работает без интернета.</p>
        </div>
        <div class="sheet" aria-label="Пример плана">
          <div class="sheet-head">
            <h2 class="sheet-title">План на месяц</h2>
            <span class="small muted">{stageLabel(stage)}, {PLACE_NAMES[region]}</span>
          </div>
          <BudgetBar plan={plan} />
          <PlanList plan={plan} limit={6} level={3} />
          <p class="small" style={{ marginTop: '12px' }}><a href={href('/plan', encodeInput(input))}>Весь список и календарь на полгода</a></p>
        </div>
      </div>

      <div class="roles">
        <section class="role">
          <h2><a href={href('/mama')}>Маме</a></h2>
          <p>Три вопроса, и готов список на месяц: подгузники, смесь, прикорм и продукты для вас. С галочками и календарём на полгода.</p>
        </section>
        <section class="role">
          <h2><a href={href('/kurator')}>Куратору</a></h2>
          <p>План за подопечную на листе A4 крупным шрифтом, памятка на месяц и QR-код, чтобы список был у мамы в телефоне.</p>
        </section>
        <section class="role">
          <h2><a href={href('/fond')}>Фонду и жюри</a></h2>
          <p>Сколько стоит базовая корзина в каждом из 13 регионов, где 5&nbsp;000&nbsp;₽ не хватает и какой номинал нужен. <a href={href('/tur')}>Тур за 2 минуты</a>.</p>
        </section>
      </div>

      <div class="facts">
        <div class="fact">
          <b class="num">{rub(f.low.v)} – {rub(f.high.v)}</b>
          <p>стоят подгузники на месяц для малыша до 4 месяцев: {f.pcs} {plural(f.pcs, ['штука', 'штуки', 'штук'])}. Дешевле всего в регионе «{PLACE_NAMES[f.low.r]}», дороже всего в регионе «{PLACE_NAMES[f.high.r]}». <Src id="rosstat" />, <Src id="nhs-nappies" /></p>
        </div>
        <div class="fact">
          <b class="num">−{rub(f.savings)}</b>
          <p>в месяц, если готовить прикорм из обычных продуктов, а не покупать баночки (малышу 9–12 месяцев, средние цены по России). <Src id="rosstat" />, <Src id="pediatr-program" /></p>
        </div>
        <div class="fact">
          <b class="num">{pct(f.cover)}</b>
          <p>базовой корзины за полгода закрывает сертификат 5&nbsp;000&nbsp;₽ мамам малышей до года. Беременным хватает. <a href={href('/fond')}>Расчёт для фонда</a></p>
        </div>
      </div>
    </>
  );
}
