import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import { renderSVG } from 'uqr';
import { rub, pct } from '../core/format';
import type { Plan } from '../core/plan';
import { sourceById } from '../core/sources';
import { PRICE_PERIOD } from '../core/prices';
import { ym } from '../core/format';
import type { Group } from '../core/types';
import { href } from '../router';

/** Подпись-источник у цифры: ведёт на строку в «Источниках» */
export function Src({ id, label }: { id: string; label?: string }) {
  const s = sourceById(id);
  const text = label ?? (id === 'rosstat' ? s.short + ', ' + ym(PRICE_PERIOD) : s.short);
  return <a class="src" href={href('/istochniki', 's=' + id)} title={s.title}>{text}</a>;
}

export function Srcs({ ids }: { ids: string[] }) {
  return <>{ids.map((id, i) => <span key={id}>{i ? ', ' : ''}<Src id={id} /></span>)}</>;
}

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="6" fill="#fff" stroke="#4b2a8a" stroke-width="3" />
      <path d="M9 3v26" stroke="#e7a3a3" stroke-width="2" />
      <path d="M12.5 16.5l4 4 8-9" fill="none" stroke="#4b2a8a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export const GROUP_LABEL: Record<Group, string> = {
  formula: 'Смесь',
  diapers: 'Подгузники',
  complementary: 'Прикорм',
  mom: 'Маме',
};
const ORDER: Group[] = ['formula', 'diapers', 'complementary', 'mom'];

/** Полоса номинала: что из списка помещается в сертификат и сколько не помещается */
export function BudgetBar({ plan, grow = false }: { plan: Plan; grow?: boolean }) {
  const sums = ORDER.map((g) => ({ g, v: plan.lines.filter((l) => l.group === g).reduce((s, l) => s + l.inCost, 0) }))
    .filter((x) => x.v > 0.5);
  const nominal = plan.input.nominal;
  const scale = Math.max(nominal, plan.need);
  const w = (v: number) => (100 * v) / scale + '%';
  const said = sums.map((x) => GROUP_LABEL[x.g].toLowerCase() + ' ' + rub(x.v)).join(', ');
  const label = 'Сертификат ' + rub(nominal) + ': ' + (said || 'ничего не выбрано') +
    (plan.overflow > 0 ? '. Не помещается ' + rub(plan.overflow) : '. Остаётся ' + rub(plan.remainder));
  return (
    <div class="budget">
      <div class={'budget-bar' + (grow ? ' grow' : '')} role="img" aria-label={label}>
        {sums.map((x) => <span key={x.g} class={'seg-' + x.g} style={{ width: w(x.v) }} />)}
        {plan.overflow <= 0.5 && plan.remainder > 0.5 && <span class="seg-left" style={{ width: w(plan.remainder) }} />}
        {plan.overflow > 0.5 && <span class="seg-over" style={{ width: w(plan.overflow) }} />}
        {plan.overflow > 0.5 && <i class="budget-mark" style={{ left: 'calc(' + w(nominal) + ' - 1px)' }} aria-hidden="true" />}
      </div>
      <div class="budget-scale" aria-hidden="true">
        {plan.overflow > 0.5
          ? <><span class="start">0</span><span class="at" style={{ left: 'min(max(' + w(nominal) + ', 70px), calc(100% - 150px))' }}>{rub(nominal)}</span><span class="end">нужно {rub(plan.need)}</span></>
          : <><span class="start">0</span><span class="end">{rub(nominal)}</span></>}
      </div>
      <ul class="legend">
        {sums.map((x) => <li key={x.g}><i class={'seg-' + x.g} />{GROUP_LABEL[x.g]} <span class="num">{rub(x.v)}</span></li>)}
        {plan.overflow <= 0.5 && plan.remainder > 0.5 && <li><i class="seg-left" style={{ outline: '1px solid #b9d9c4' }} />Остаётся <span class="num">{rub(plan.remainder)}</span></li>}
        {plan.overflow > 0.5 && <li><i class="seg-over" />Не помещается <span class="num">{rub(plan.overflow)}</span></li>}
      </ul>
    </div>
  );
}

/** Короткий итог месяца словами */
export function Verdict({ plan }: { plan: Plan }) {
  if (plan.need <= 0.5) return <p class="big">Список пуст: всё уже есть дома.</p>;
  if (plan.overflow > 0.5) {
    return (
      <div class="verdict">
        <p class="big">Нужно {rub(plan.need)}, <span class="bad">не помещается {rub(plan.overflow)}</span></p>
        <p class="muted">Сертификат закрывает {pct(plan.spent / plan.need)} списка. Сначала в нём то, что нельзя заменить: смесь и подгузники.</p>
      </div>
    );
  }
  const pregnant = plan.stage.kind === 'pregnant';
  return (
    <div class="verdict">
      <p class="big">Всё помещается, <span class="ok">остаётся {rub(plan.remainder)}</span></p>
      <p class="muted">{pregnant
        ? 'Остаток можно потратить на подгузники для новорождённого заранее: в первый месяц их нужно около 250 штук. Или на обычные продукты для семьи.'
        : 'Остаток можно потратить на обычные продукты для семьи.'}</p>
    </div>
  );
}

export function Qr({ text, label }: { text: string; label: string }) {
  const svg = useMemo(() => renderSVG(text, { border: 1, pixelSize: 6, blackColor: '#1e1b2e', whiteColor: '#ffffff' }), [text]);
  return <div class="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function NoteBox({ tone, children }: { tone?: 'green' | 'red'; children: ComponentChildren }) {
  return <div class={'note-box' + (tone ? ' ' + tone : '')}>{children}</div>;
}

export function PriceFoot({ region }: { region: string }) {
  return (
    <>
      <p class="small muted">
        Цены: средние по региону «{region}» за {ym(PRICE_PERIOD)}, <Src id="rosstat" label="Росстат" />. В магазине цена
        будет другой: это ориентир, а не чек.
      </p>
      <p class="small muted">
        Количества: подгузники <Src id="nhs-nappies" />, <Src id="aap-diapers" />; смесь и прикорм <Src id="pediatr-program" />;
        продукты маме <Src id="mr-norms" />. <a href={href('/istochniki')}>Методика</a>
      </p>
    </>
  );
}

/** Таблица с горизонтальной прокруткой: доступна с клавиатуры */
export function TableWrap({ label, children }: { label: string; children: ComponentChildren }) {
  return <div class="table-wrap" tabIndex={0} role="region" aria-label={label}>{children}</div>;
}
