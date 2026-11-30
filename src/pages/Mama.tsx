import { useState } from 'preact/hooks';
import { DEFAULT_INPUT, type PlanInput } from '../core/plan';
import { decodeInput, encodeInput } from '../core/url';
import { go } from '../router';
import { getLastPlan } from '../store';
import { FeedingChoice, RegionSelect, StagePicker } from '../ui/form';

export function initialInput(raw?: string): PlanInput {
  const fromUrl = raw ? decodeInput(raw) : null;
  if (fromUrl) return fromUrl.input;
  const last = getLastPlan();
  const fromLast = last ? decodeInput(last) : null;
  return fromLast ? fromLast.input : DEFAULT_INPUT;
}

export function Mama({ raw }: { raw: string }) {
  const [input, setInput] = useState<PlanInput>(() => initialInput(raw));
  const set = (p: Partial<PlanInput>) => setInput({ ...input, ...p });
  return (
    <div class="narrow">
      <h1>Ваш план на месяц</h1>
      <p class="lead">Ответьте на три вопроса. Список посчитается по ценам вашего региона.</p>
      <form onSubmit={(e) => { e.preventDefault(); go('/plan', encodeInput({ ...input, excluded: [] })); }}>
        <StagePicker stage={input.stage} onChange={(stage) => set({ stage })} />
        <FeedingChoice feeding={input.feeding} onChange={(feeding) => set({ feeding })} pregnant={input.stage.kind === 'pregnant'} />
        <RegionSelect region={input.region} onChange={(region) => set({ region })} />
        <div class="btns"><button class="btn" type="submit">Показать план</button></div>
      </form>
      <p class="small muted">Ответы остаются только в вашем телефоне. Смесь, прикорм и витамины назначает врач: сайт помогает спланировать покупки, но не лечит.</p>
    </div>
  );
}
