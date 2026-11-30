import { useState } from 'preact/hooks';
import { pct, rub } from '../core/format';
import { buildCalendar, buildPlan, type PlanInput, type Plan } from '../core/plan';
import { PLACE_NAMES } from '../core/prices';
import { stageLabel } from '../core/stage';
import { decodeInput, encodeInput } from '../core/url';
import { AFTER_BIRTH, CURATOR_QUESTIONS, EMERGENCY, NEWBORN, PREGNANT } from '../content/help';
import { go, href } from '../router';
import { BudgetBar, PriceFoot, Qr, Src } from '../ui/common';
import { FeedingChoice, RegionSelect, StagePicker, VariantChoice } from '../ui/form';
import { PlanList } from '../ui/PlanSheet';
import { initialInput } from './Mama';
import { Help, shareUrl } from './PlanPage';

export function Curator({ raw }: { raw: string }) {
  const [input, setInput] = useState<PlanInput>(() => initialInput(raw));
  const set = (p: Partial<PlanInput>) => setInput({ ...input, ...p });
  return (
    <div class="two">
      <div>
        <h1>План за подопечную</h1>
        <p class="lead">Заполните за маму, распечатайте лист A4 крупным шрифтом и дайте QR-код, чтобы список был у неё в телефоне.</p>
        <h2>Что спросить у мамы</h2>
        <ol>{CURATOR_QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ol>
        <p class="small muted">Имя, адрес и телефон сайт не спрашивает и не хранит.</p>
      </div>
      <form class="sheet" onSubmit={(e) => { e.preventDefault(); go('/kurator/list', encodeInput(input)); }}>
        <StagePicker stage={input.stage} onChange={(stage) => set({ stage })} idPrefix="cur" />
        <FeedingChoice feeding={input.feeding} onChange={(feeding) => set({ feeding })} pregnant={input.stage.kind === 'pregnant'} name="cur-feed" />
        {input.stage.kind === 'baby' && input.stage.age >= 1 && <VariantChoice variant={input.variant} onChange={(variant) => set({ variant })} savings="дешевле" />}
        <RegionSelect region={input.region} onChange={(region) => set({ region })} id="cur-region" />
        <label class="field" for="cur-dpd">
          <span>Подгузников в день (если знаете)</span>
          <input id="cur-dpd" type="number" min={1} max={14} inputMode="numeric" value={input.diapersPerDay ?? ''}
            onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); set({ diapersPerDay: v >= 1 && v <= 14 ? v : undefined }); }} />
        </label>
        <label class="field" for="cur-nominal">
          <span>Номинал сертификата, ₽</span>
          <input id="cur-nominal" type="number" min={500} step={500} inputMode="numeric" value={input.nominal}
            onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 500 && v <= 50000) set({ nominal: v }); }} />
        </label>
        <div class="btns"><button class="btn" type="submit">Подготовить лист A4</button></div>
      </form>
    </div>
  );
}

/** Что изменится в следующем месяце: подсказка куратору на памятке */
function nextChanges(now: Plan, next: Plan | undefined): string[] {
  if (!next) return [];
  const out: string[] = [];
  if (now.stage.kind === 'pregnant' && next.stage.kind === 'baby') out.push('Ожидаются роды: в плане появятся подгузники для новорождённых.');
  if (!now.cf && next.cf) out.push('В плане появится прикорм: вводят по согласованию с педиатром.');
  const d0 = now.lines.find((l) => l.group === 'diapers');
  const d1 = next.lines.find((l) => l.group === 'diapers');
  if (d0 && d1 && d1.qty < d0.qty) out.push('Подгузников нужно меньше: с 4 месяцев обычно 6–8 в сутки.');
  if (next.need > now.need * 1.15) out.push('Список дорожает на ' + rub(next.need - now.need) + ' в месяц.');
  return out;
}

export function CuratorList({ raw }: { raw: string }) {
  const d = decodeInput(raw);
  if (!d) {
    return <div class="narrow"><h1>Лист не найден</h1><p><a class="btn" href={href('/kurator')}>Заполнить заново</a></p></div>;
  }
  const { input } = d;
  const plan = buildPlan(input, d.month);
  const cal = buildCalendar(input);
  const next = cal[d.month + 1];
  const url = shareUrl(encodeInput(input, d.month));
  const changes = nextChanges(plan, next);
  return (
    <div class="a4-page">
      <div class="btns no-print">
        <button class="btn" type="button" onClick={() => print()}>Распечатать</button>
        <a class="btn quiet" href={href('/plan', encodeInput(input, d.month))}>Открыть план мамы</a>
        <a class="btn quiet" href={href('/kurator', encodeInput(input))}>Изменить</a>
      </div>
      <div class="sheet a4">
        <div class="a4-head">
          <div>
            <h1 style={{ fontSize: 'var(--step-2)' }}>Список покупок на сертификат {rub(input.nominal)}</h1>
            <p><b>{stageLabel(plan.stage)}</b>, {PLACE_NAMES[input.region]}. Месяц: ______________</p>
          </div>
          <figure class="a4-qr">
            <Qr text={url} label="QR-код: список в телефоне" />
            <figcaption class="small">Список в телефоне: наведите камеру</figcaption>
          </figure>
        </div>
        <BudgetBar plan={plan} />
        <p>{plan.overflow > 0.5
          ? 'Нужно ' + rub(plan.need) + '. Сертификат закрывает ' + pct(plan.spent / plan.need) + '. Не помещается ' + rub(plan.overflow) + '.'
          : 'Всё помещается в сертификат. Остаётся ' + rub(plan.remainder) + '.'}</p>
        <PlanList plan={plan} level={2} />
        <PriceFoot region={PLACE_NAMES[input.region]} />
      </div>

      <div class="sheet a4 page-break" style={{ marginTop: '32px' }}>
        <h2 style={{ marginTop: 0 }}>Памятка на месяц</h2>
        <h3>Перед покупкой</h3>
        <ul>
          <li>Проверьте магазин по списку X5, где сертификат временно не принимают.</li>
          <li>Сначала покупайте то, что нельзя заменить: смесь по назначению педиатра и подгузники.</li>
          <li>Смесь, прикорм, витамины и йод назначает врач. Список помогает спланировать покупки, но не заменяет врача.</li>
        </ul>
        {changes.length > 0 && <><h3>Что изменится в следующем месяце</h3><ul>{changes.map((c) => <li key={c}>{c}</li>)}</ul></>}
        <h3>Когда направить к врачу</h3>
        {plan.stage.kind === 'pregnant'
          ? <Help block={PREGNANT} />
          : <><p><b>{NEWBORN.title}</b></p><Help block={NEWBORN} /><p><b>{AFTER_BIRTH.title}</b></p><Help block={AFTER_BIRTH} /></>}
        <p><b>{EMERGENCY}</b></p>
        <p class="small muted">Формулировки дословно из рекомендаций ВОЗ и Минздрава России. <Src id="who-postnatal" />, <Src id="kr-pregnancy" /></p>
      </div>
    </div>
  );
}
