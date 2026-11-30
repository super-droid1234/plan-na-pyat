import { useState } from 'preact/hooks';
import { dec, int, qty, rub } from '../core/format';
import type { Plan } from '../core/plan';
import type { PlanLine } from '../core/types';

/** Часть строки: что берём на сертификат или что не поместилось */
interface Row { key: string; l: PlanLine; qty: number; cost: number; part: 'in' | 'rest' }

const GROUPS: Array<[string, (l: PlanLine) => boolean]> = [
  ['Малышу', (l) => l.group === 'formula' || l.group === 'diapers'],
  ['Прикорм', (l) => l.group === 'complementary'],
  ['Себе', (l) => l.group === 'mom'],
];

const unitPriceText = (l: PlanLine) =>
  (l.unitPrice >= 100 ? int(l.unitPrice) : dec(Math.round(l.unitPrice * 10) / 10)) + String.fromCharCode(160) + '₽ за ' + (l.unit === 'шт' ? 'шт.' : l.unit);

function rows(plan: Plan, part: 'in' | 'rest'): Row[] {
  const out: Row[] = [];
  for (const l of plan.lines) {
    if (l.excluded) continue;
    const q = part === 'in' ? l.inQty : l.qty - l.inQty;
    const c = part === 'in' ? l.inCost : l.cost - l.inCost;
    if (q > 1e-6 && c > 0.5) out.push({ key: l.id + (part === 'rest' ? ':rest' : ''), l, qty: q, cost: c, part });
  }
  return out;
}

function Item({ r, done, onToggle, onExclude }: { r: Row; done: boolean; onToggle?: () => void; onExclude?: () => void }) {
  const { l } = r;
  const id = 'chk-' + r.key.replace(':', '-');
  const partial = r.qty < l.qty - 1e-6;
  return (
    <li class={'item' + (done ? ' done' : '') + (r.part === 'rest' ? ' out' : '')}>
      <input type="checkbox" id={id} checked={done} onChange={onToggle} disabled={!onToggle} />
      <label class="what" for={id}>
        <b>{l.title}</b> <span class="q num">{qty(r.qty, l.unit)}</span>
        {partial && <span class={'tag ' + (r.part === 'in' ? 'part' : 'out')}>{r.part === 'in' ? 'часть' : 'остаток'} из {qty(l.qty, l.unit)}</span>}
        {l.note && r.part === 'in' && <span class="note">{l.note}</span>}
      </label>
      <span class="cost num">{rub(r.cost)}<small>{unitPriceText(l)}</small></span>
      {onExclude && (
        <div class="actions">
          <button type="button" class="linkbtn" onClick={onExclude} aria-label={'Уже есть дома: убрать «' + l.title + '» из плана'}>Уже есть дома</button>
        </div>
      )}
    </li>
  );
}

function Groups({ list, checked, onToggle, onExclude, limit, level }: { list: Row[]; checked: string[]; onToggle?: (k: string) => void; onExclude?: (id: string) => void; limit?: number; level: number }) {
  const H = ('h' + Math.min(6, level)) as 'h3';
  let shown = 0;
  return (
    <>
      {GROUPS.map(([title, test]) => {
        const all = list.filter((r) => test(r.l));
        if (!all.length || (limit !== undefined && shown >= limit)) return null;
        const part = limit !== undefined ? all.slice(0, limit - shown) : all;
        shown += part.length;
        return (
          <section class="group" key={title} aria-label={title}>
            <H class="group-title"><span>{title}</span><span class="num">{rub(all.reduce((s, r) => s + r.cost, 0))}</span></H>
            <ul class="items">
              {part.map((r) => (
                <Item key={r.key} r={r} done={checked.includes(r.key)}
                  onToggle={onToggle ? () => onToggle(r.key) : undefined}
                  onExclude={onExclude && r.part === 'in' ? () => onExclude(r.l.id) : undefined} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export function PlanList({ plan, checked = [], onToggle, onExclude, onRestore, limit, editable = false, level = 3 }: {
  plan: Plan;
  checked?: string[];
  onToggle?: (key: string) => void;
  onExclude?: (id: string) => void;
  onRestore?: (id: string) => void;
  /** превью на главной: первые N строк того, что берём на сертификат */
  limit?: number;
  /** можно отмечать «уже есть дома» */
  editable?: boolean;
  /** уровень заголовков частей списка (группы на уровень ниже) */
  level?: number;
}) {
  const T = ('h' + level) as 'h3';
  const [edit, setEdit] = useState(false);
  const inRows = rows(plan, 'in');
  const restRows = rows(plan, 'rest');
  const excluded = plan.lines.filter((l) => l.excluded);
  const restSum = restRows.reduce((s, r) => s + r.cost, 0);
  if (limit !== undefined) {
    return (
      <div>
        <Groups list={inRows} checked={[]} limit={limit} level={level} />
        {inRows.length + restRows.length > limit && (
          <p class="small muted" style={{ marginTop: '12px' }}>В полном списке ещё {inRows.length + restRows.length - Math.min(limit, inRows.length)} строк.</p>
        )}
      </div>
    );
  }
  return (
    <div>
      <div class="part-head">
        <T class="part-title">На сертификат {rub(plan.input.nominal)}</T>
        {editable && (
          <button type="button" class="linkbtn no-print small" aria-pressed={edit} onClick={() => setEdit(!edit)}>
            {edit ? 'Готово' : 'Что-то уже есть дома?'}
          </button>
        )}
      </div>
      {inRows.length ? <Groups list={inRows} checked={checked} onToggle={onToggle} onExclude={edit ? onExclude : undefined} level={level + 1} />
        : <p class="muted">Ничего не выбрано.</p>}
      {restRows.length > 0 && (
        <div class="rest">
          <T class="part-title bad">Не помещается: ещё {rub(restSum)}</T>
          <p class="small muted">Это нужно малышу или вам в этом месяце, но на сертификат уже не хватает. Обсудите с куратором.</p>
          <Groups list={restRows} checked={checked} onToggle={onToggle} level={level + 1} />
        </div>
      )}
      {excluded.length > 0 && (
        <section class="group" aria-label="Уже есть дома">
          <T class="part-title">Уже есть дома</T>
          <ul class="items">
            {excluded.map((l) => (
              <li class="item" key={l.id}>
                <span aria-hidden="true" />
                <span class="what"><b>{l.title}</b></span>
                <span class="cost">
                  {onRestore && <button type="button" class="linkbtn" onClick={() => onRestore(l.id)} aria-label={'Вернуть «' + l.title + '» в план'}>Вернуть</button>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
