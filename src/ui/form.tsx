import { PLACE_NAMES, REGIONS } from '../core/prices';
import type { Feeding, RegionCode, Stage, Variant } from '../core/types';

/** Сейчас: беременность или малыш, и месяц на «сантиметровой ленте» */
export function StagePicker({ stage, onChange, idPrefix = 'st' }: { stage: Stage; onChange: (s: Stage) => void; idPrefix?: string }) {
  const pregnant = stage.kind === 'pregnant';
  const months = pregnant ? [5, 6, 7, 8, 9] : Array.from({ length: 12 }, (_, i) => i);
  const value = pregnant ? stage.month : stage.age;
  return (
    <>
      <fieldset>
        <legend>Сейчас</legend>
        <div class="choices row">
          <label class="choice">
            <input type="radio" name={idPrefix + '-kind'} checked={pregnant}
              onChange={() => onChange({ kind: 'pregnant', month: 5 })} />
            <span><b>Жду малыша</b><small>с 5-го месяца</small></span>
          </label>
          <label class="choice">
            <input type="radio" name={idPrefix + '-kind'} checked={!pregnant}
              onChange={() => onChange({ kind: 'baby', age: 0 })} />
            <span><b>Малыш родился</b><small>до года</small></span>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>{pregnant ? 'Месяц беременности' : 'Сколько полных месяцев малышу'}</legend>
        <div class="tape">
          {months.map((m) => (
            <label key={m}>
              <input type="radio" name={idPrefix + '-m'} value={m} checked={value === m}
                aria-label={pregnant ? m + '-й месяц беременности' : m === 0 ? 'меньше месяца' : m + ' мес.'}
                onChange={() => onChange(pregnant ? { kind: 'pregnant', month: m } : { kind: 'baby', age: m })} />
              <span aria-hidden="true">{m}</span>
            </label>
          ))}
        </div>
        <div class="tape-caption" aria-hidden="true">
          <span>{pregnant ? '5-й месяц' : 'до месяца'}</span>
          <span>{pregnant ? '9-й месяц' : '11 месяцев'}</span>
        </div>
      </fieldset>
    </>
  );
}

export function RegionSelect({ region, onChange, id = 'region' }: { region: RegionCode; onChange: (r: RegionCode) => void; id?: string }) {
  return (
    <label class="field" for={id}>
      <span>Регион</span>
      <select id={id} value={region} onChange={(e) => onChange((e.target as HTMLSelectElement).value as RegionCode)}>
        {REGIONS.map((r) => <option key={r} value={r}>{PLACE_NAMES[r]}</option>)}
        <option value="RU">Другой регион: средние цены по России</option>
      </select>
    </label>
  );
}

export function FeedingChoice({ feeding, onChange, pregnant, name = 'feed' }: { feeding: Feeding; onChange: (f: Feeding) => void; pregnant: boolean; name?: string }) {
  const opts: Array<[Feeding, string, string]> = [
    ['breast', 'Грудью', ''],
    ['mixed', 'Грудью и смесью', 'смесь назначил педиатр'],
    ['formula', 'Только смесью', 'смесь назначил педиатр'],
  ];
  return (
    <fieldset>
      <legend>{pregnant ? 'Как планируете кормить после родов' : 'Как кормите'}</legend>
      <div class="choices row">
        {opts.map(([v, t, s]) => (
          <label class="choice" key={v}>
            <input type="radio" name={name} checked={feeding === v} onChange={() => onChange(v)} />
            <span><b>{t}</b>{s && <small>{s}</small>}</span>
          </label>
        ))}
      </div>
      {pregnant && <p class="hint">Нужно для плана на месяцы после родов. Поменять можно в любой момент.</p>}
    </fieldset>
  );
}

export function VariantChoice({ variant, onChange, savings }: { variant: Variant; onChange: (v: Variant) => void; savings: string }) {
  return (
    <fieldset>
      <legend>Прикорм</legend>
      <div class="choices row">
        <label class="choice">
          <input type="radio" name="variant" checked={variant === 'jars'} onChange={() => onChange('jars')} />
          <span><b>Баночки</b><small>готовое детское пюре</small></span>
        </label>
        <label class="choice">
          <input type="radio" name="variant" checked={variant === 'home'} onChange={() => onChange('home')} />
          <span><b>Готовлю сама</b><small>из обычных продуктов, {savings} в месяц</small></span>
        </label>
      </div>
    </fieldset>
  );
}
