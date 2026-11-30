import { useEffect, useMemo, useState } from 'preact/hooks';
import { diaperRange, diapersDefault } from '../core/baby';
import { pct, plural, rub, dec } from '../core/format';
import { KEYS, KEY_LABEL, KEY_UNIT, STAGE_LABEL, NORM } from '../core/mom';
import { buildCalendar, buildPlan, type PlanInput } from '../core/plan';
import { PLACE_NAMES, priceList, unitPrice } from '../core/prices';
import { stageCode } from '../core/url';
import { stageLabel, stageShort } from '../core/stage';
import { decodeInput, encodeInput } from '../core/url';
import { buildIcs } from '../ics';
import { AFTER_BIRTH, EMERGENCY, NEWBORN, PREGNANT, type HelpBlock } from '../content/help';
import { href, replace } from '../router';
import { getChecked, setChecked, setLastPlan } from '../store';
import { BudgetBar, NoteBox, PriceFoot, Qr, Src, Verdict } from '../ui/common';
import { FeedingChoice, RegionSelect, VariantChoice } from '../ui/form';
import { PlanList } from '../ui/PlanSheet';

export function Help({ block }: { block: HelpBlock }) {
  return (
    <div>
      <p>{block.lead}</p>
      <ul>{block.items.map((t) => <li key={t}>{t}</li>)}</ul>
      {block.tail && <p>{block.tail} {block.tailSource && <Src id={block.tailSource} />}</p>}
      <p class="small"><Src id={block.source} /></p>
    </div>
  );
}

function Meters({ plan }: { plan: ReturnType<typeof buildPlan> }) {
  if (!plan.momStage || !plan.coverage) return null;
  const c = plan.coverage;
  const s = plan.momStage;
  const pregnant = s === 'P2' || s === 'P3';
  return (
    <section aria-labelledby="mom-h" class="no-print">
      <h2 id="mom-h">Что дают продукты из списка «Себе»</h2>
      <p class="muted">Сравниваем с прибавкой к норме: {STAGE_LABEL[s]}. <Src id="mr-norms" />, состав: <Src id="ion" />, <Src id="usda" /></p>
      <div class="meters">
        {KEYS.filter((k) => c[k].extra > 0).map((k) => {
          const share = c[k].got / c[k].extra;
          return (
            <div class="meter" key={k}>
              <span>{KEY_LABEL[k]}</span>
              <span class="track" role="img" aria-label={KEY_LABEL[k] + ': ' + pct(share) + ' прибавки'}><i class={share < 1 ? 'low' : ''} style={{ width: Math.min(100, share * 100) + '%' }} /></span>
              <span class="num small">{pct(share)}</span>
            </div>
          );
        })}
      </div>
      {plan.coverageIn && plan.coverageIn.protein.got < c.protein.got - 1 && (
        plan.coverageIn.protein.got < 1
          ? <p class="small">В этом месяце продукты для вас на сертификат не помещаются: он уходит на малыша.</p>
          : <p class="small">На сертификат помещается часть набора: белка {pct(plan.coverageIn.protein.got / c.protein.extra)}, кальция {pct(plan.coverageIn.calcium.got / c.calcium.extra)} прибавки.</p>
      )}
      <p class="small muted">Прибавка в день: {KEYS.filter((k) => c[k].extra > 0).map((k) => KEY_LABEL[k].toLowerCase() + ' ' + dec(c[k].extra / 30.4) + ' ' + KEY_UNIT[k]).join(', ')}. Йода нужно {NORM(s).iodine} мкг в день.</p>
      {pregnant && <NoteBox><p>Железо в беременность одной едой не закрыть: продукты из списка дают около {pct(c.iron.got / c.iron.extra)} прибавки. Препараты железа, фолиевой кислоты и йода назначает врач. <Src id="who-iron" /></p></NoteBox>}
      <p class="small muted">Соль берите йодированную: в 1 г такой соли 20–40 мкг йода. <Src id="who-salt" /></p>
    </section>
  );
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shareUrl(query: string): string {
  return location.origin + location.pathname + '#/plan?' + query;
}

/** Прочитать список вслух: синтез речи браузера, если он есть на телефоне */
function SpeakList({ plan }: { plan: ReturnType<typeof buildPlan> }) {
  const [speaking, setSpeaking] = useState(false);
  const can = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(() => () => { if (can) speechSynthesis.cancel(); }, [can]);
  if (!can) return null;
  const say = () => {
    if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return; }
    const items = plan.lines.filter((l) => !l.excluded && l.inQty > 0)
      .map((l) => l.title + ', ' + speakQty(l.inQty, l.unit));
    const text = 'Список на сертификат. ' + (items.length ? items.join('. ') + '.' : 'Пусто.') +
      (plan.overflow > 0.5 ? ' Не помещается ещё ' + Math.round(plan.overflow) + ' рублей.' : '');
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setSpeaking(true);
  };
  return (
    <p class="no-print" style={{ margin: '8px 0 0' }}>
      <button type="button" class="btn small quiet" aria-pressed={speaking} onClick={say}>{speaking ? 'Остановить чтение' : 'Прочитать список вслух'}</button>
    </p>
  );
}

function speakQty(q: number, unit: string): string {
  if (unit === 'шт') return Math.round(q) + ' ' + plural(Math.round(q), ['штука', 'штуки', 'штук']);
  if (unit === 'кг' && q < 1) { const g = Math.round(q * 100) * 10; return g + ' ' + plural(g, ['грамм', 'грамма', 'граммов']); }
  const v = Math.round(q * 10) / 10;
  const words: [string, string, string] = unit === 'л' ? ['литр', 'литра', 'литров'] : ['килограмм', 'килограмма', 'килограммов'];
  return String(v).replace('.', ',') + ' ' + (Number.isInteger(v) ? plural(v, words) : words[1]);
}

export function PlanPage({ raw }: { raw: string }) {
  const decoded = decodeInput(raw);
  if (!decoded) {
    return (
      <div class="narrow">
        <h1>План не найден</h1>
        <p>В ссылке нет данных плана или они повреждены.</p>
        <p><a class="btn" href={href('/mama')}>Ответить на три вопроса</a></p>
      </div>
    );
  }
  return <PlanView input={decoded.input} month={decoded.month} />;
}

function PlanView({ input, month }: { input: PlanInput; month: number }) {
  const plan = useMemo(() => buildPlan(input, month), [input, month]);
  const cal = useMemo(() => buildCalendar(input), [input]);
  const key = input.region + ':' + stageCode(plan.stage);
  const [checked, setCh] = useState<string[]>(() => getChecked(key));
  const [toast, setToast] = useState('');
  const query = encodeInput(input, month);
  useEffect(() => setCh(getChecked(key)), [key]);
  useEffect(() => setLastPlan(encodeInput(input, 0)), [query]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2500); return () => clearTimeout(t); }, [toast]);

  const update = (p: Partial<PlanInput>, m = month) => replace('/plan', encodeInput({ ...input, ...p }, m));
  const toggle = (id: string) => {
    const next = checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id];
    setCh(next);
    setChecked(key, next);
  };
  const baby = plan.stage.kind === 'baby';
  const anyBaby = cal.some((p) => p.stage.kind === 'baby');
  const anyCf = cal.some((p) => p.cf);
  const ageNow = plan.stage.kind === 'baby' ? plan.stage.age : 0;
  const [lo, hi] = diaperRange(ageNow);
  const prices = priceList(input.region);
  const url = shareUrl(query);
  const [packN, setPackN] = useState('');
  const [packP, setPackP] = useState('');

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'План на пять', url }); return; }
      await navigator.clipboard.writeText(url);
      setToast('Ссылка скопирована');
    } catch {
      setToast('Не получилось. Скопируйте адрес из строки браузера.');
    }
  };

  return (
    <div class="planlayout">
      <div class="p-head stack">
        <div class="print-only">
          <p><b>План на пять</b>: список покупок на сертификат {rub(input.nominal)}</p>
        </div>
        <h1>{month === 0 ? 'План на этот месяц' : 'План на месяц ' + (month + 1) + ' из 6'}</h1>
        <p class="lead" style={{ maxWidth: 'none' }}>{stageLabel(plan.stage)}, {PLACE_NAMES[input.region]}</p>
        <Verdict plan={plan} />
        <BudgetBar plan={plan} grow />
        {plan.overflow > 0.5 && (
          <div class="no-print">
            <p style={{ margin: '8px 0 4px', fontWeight: 650 }}>Что поможет</p>
            <ul class="small" style={{ margin: 0 }}>
              {plan.cf && input.variant === 'jars' && plan.savings! > 1 && <li>Прикорм из обычных продуктов: на {rub(plan.savings!)} дешевле в этом месяце.</li>}
              {plan.stage.kind === 'baby' && !input.diaperPrice && <li>Своя цена пачки подгузников в настройках: план пересчитается по вашей цене.</li>}
              <li>Отметить, что уже есть дома: строка уйдёт из плана.</li>
              <li>Показать план куратору: он подскажет, где взять остальное.</li>
            </ul>
          </div>
        )}
        <SpeakList plan={plan} />
      </div>
      <div class="p-side stack">
        <div class="btns no-print" style={{ marginTop: 0 }}>
          <button class="btn" type="button" onClick={() => print()}>Распечатать список</button>
          <button class="btn quiet" type="button" onClick={share}>Поделиться ссылкой</button>
          <button class="btn quiet" type="button" onClick={() => download('plan-na-pyat.ics', buildIcs(input, location.origin + location.pathname), 'text/calendar')}>Напоминания в календарь</button>
        </div>

        {plan.cf && plan.savings! > 1 && (input.variant === 'jars' ? (
          <div class="no-print"><NoteBox tone="green">
            <p><b>Прикорм из обычных продуктов в этом месяце дешевле на {rub(plan.savings!)}.</b> Овощи, яблоки и мясо без соли и сахара, сваренные и протёртые дома.</p>
            <p class="small">Союз педиатров советует баночки: в них гарантирован состав и безопасность. Решайте вместе с педиатром. <Src id="pediatr-program" /></p>
            <button class="btn small" type="button" onClick={() => update({ variant: 'home' })}>Посчитать с домашним прикормом</button>
          </NoteBox></div>
        ) : (
          <div class="no-print"><NoteBox>
            <p>Прикорм посчитан из обычных продуктов: на {rub(plan.savings!)} дешевле баночек в этом месяце. Союз педиатров советует баночки, обсудите с педиатром. <Src id="pediatr-program" /></p>
            <button class="btn small quiet" type="button" onClick={() => update({ variant: 'jars' })}>Посчитать с баночками</button>
          </NoteBox></div>
        ))}

        <details class="no-print">
          <summary>Настроить план</summary>
          <div>
            {anyBaby && (
              <label class="field" for="dpd">
                <span>Подгузников в день</span>
                <input id="dpd" type="number" min={1} max={14} inputMode="numeric" value={input.diapersPerDay ?? diapersDefault(ageNow)}
                  onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); update({ diapersPerDay: v >= 1 && v <= 14 ? v : undefined }); }} />
                <small class="hint">Обычно {lo}–{hi} в сутки в этом возрасте. <Src id="nhs-nappies" />, <Src id="aap-diapers" /></small>
              </label>
            )}
            {anyBaby && (
              <fieldset>
                <legend>Цена вашей пачки подгузников</legend>
                <div class="controls" style={{ margin: 0 }}>
                  <label class="field" for="pack-n"><span>Штук в пачке</span><input id="pack-n" type="number" min={1} inputMode="numeric" value={packN} onInput={(e) => setPackN((e.target as HTMLInputElement).value)} /></label>
                  <label class="field" for="pack-p"><span>Цена, ₽</span><input id="pack-p" type="number" min={1} inputMode="decimal" value={packP} onInput={(e) => setPackP((e.target as HTMLInputElement).value)} /></label>
                  <button class="btn small quiet" type="button" onClick={() => { const n = Number(packN), p = Number(packP); if (n > 0 && p > 0) update({ diaperPrice: Math.round((p / n) * 100) / 100 }); }}>Пересчитать</button>
                </div>
                <p class="hint">Сейчас в расчёте {dec(input.diaperPrice ?? unitPrice(prices, 'diapers10'))} ₽ за штуку{input.diaperPrice ? ' (ваша цена)' : ': средняя цена Росстата по региону'}.
                  {input.diaperPrice && <> <button type="button" class="linkbtn" onClick={() => update({ diaperPrice: undefined })}>Вернуть цену Росстата</button></>}</p>
              </fieldset>
            )}
            {anyCf && <VariantChoice variant={input.variant} onChange={(variant) => update({ variant })} savings={plan.savings ? '−' + rub(plan.savings) : 'дешевле'} />}
            {baby && (ageNow === 4 || ageNow === 5) && (
              <label class="choice" style={{ marginBottom: '20px' }}>
                <input type="checkbox" checked={input.startedEarly} onChange={() => update({ startedEarly: !input.startedEarly })} />
                <span><b>Педиатр уже ввёл прикорм</b><small>Обычно прикорм начинают в 4–6 месяцев, ВОЗ советует с 6. <Src id="pediatr-program" />, <Src id="who-feeding" /></small></span>
              </label>
            )}
            <FeedingChoice feeding={input.feeding} onChange={(feeding) => update({ feeding })} pregnant={plan.stage.kind === 'pregnant'} name="feed2" />
            <RegionSelect region={input.region} onChange={(region) => update({ region })} id="plan-region" />
            <label class="field" for="nominal">
              <span>Номинал сертификата, ₽</span>
              <input id="nominal" type="number" min={500} step={500} inputMode="numeric" value={input.nominal}
                onChange={(e) => { const v = Number((e.target as HTMLInputElement).value); if (v >= 500 && v <= 50000) update({ nominal: v }); }} />
            </label>
            <p><a href={href('/mama', encodeInput(input))}>Изменить срок или возраст малыша</a></p>
          </div>
        </details>
      </div>

      <div class="p-sheet">
        <div class="sheet">
          <div class="sheet-head">
            <h2 class="sheet-title">Список на месяц</h2>
            <span class="small muted num">нужно {rub(plan.need)}</span>
          </div>
          <PlanList plan={plan} checked={checked} onToggle={toggle} editable
            onExclude={(id) => update({ excluded: [...input.excluded, id] })}
            onRestore={(id) => update({ excluded: input.excluded.filter((x) => x !== id) })} />
          <PriceFoot region={PLACE_NAMES[input.region]} />
          <div class="print-only"><Qr text={url} label="QR-код плана" /><p class="small">Этот список в телефоне: наведите камеру на код.</p></div>
        </div>
      </div>

      <div class="p-rest stack">
        <section aria-labelledby="cal-h" class="no-print">
          <h2 id="cal-h">Полгода сертификата</h2>
          <p class="muted">Нужды меняются каждый месяц. Нажмите на месяц, чтобы открыть его список.</p>
          <ol class="months">
            {cal.map((p, i) => {
              const share = p.need > 0 ? Math.min(1, input.nominal / p.need) : 1;
              return (
                <li class="month" key={i}>
                  <a href={href('/plan', encodeInput(input, i))} aria-current={i === month ? 'true' : undefined}>
                    <span class="m">Месяц {i + 1}</span>
                    <span class="s">{stageShort(p.stage)}</span>
                    <span class="minibar" aria-hidden="true"><i class={share >= 1 ? 'full' : ''} style={{ width: share * 100 + '%' }} /></span>
                    <span class="s num">нужно {rub(p.need)}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>

        <Meters plan={plan} />

        <section aria-labelledby="info-h" class="no-print">
          <h2 id="info-h">Важно знать</h2>
          <details>
            <summary>Где сертификат не примут</summary>
            <div>
              <p>Сертификат принимают не во всех «Пятёрочках». X5 публикует список магазинов, где его временно не принимают. Проверьте свой магазин перед походом.</p>
              <p><a href="https://5d.5ka.ru/discovery-core/documents/ts5/certificate_restrictions.pdf" target="_blank" rel="noopener">Список магазинов X5 (PDF)</a></p>
            </div>
          </details>
          <details>
            <summary>Когда срочно к врачу</summary>
            <div>
              {plan.stage.kind === 'pregnant' ? <Help block={PREGNANT} /> : <><h3>{NEWBORN.title}</h3><Help block={NEWBORN} /><h3>{AFTER_BIRTH.title}</h3><Help block={AFTER_BIRTH} /></>}
              <p><b>{EMERGENCY}</b></p>
            </div>
          </details>
          {plan.stage.kind === 'pregnant' && (
            <details>
              <summary>Школа питания для беременных</summary>
              <div><p>Бесплатная онлайн-школа «Пятёрочки» и Приволжского медицинского университета: шесть модулей о питании в беременность. <Src id="school" /></p></div>
            </details>
          )}
          <details>
            <summary>QR-код этого плана</summary>
            <div><Qr text={url} label="QR-код со ссылкой на этот план" /><p class="small muted">Наведите камеру телефона, чтобы открыть план.</p></div>
          </details>
        </section>
      </div>
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}
