import { href } from '../router';

export const TOUR: Array<{ title: string; text: string; path: string; query: string }> = [
  { title: 'Мама отвечает на три вопроса', text: 'Срок или возраст малыша, кормление, регион. Без регистрации, с телефона.', path: '/mama', query: 'r=CHE&s=b6&f=b&v=j' },
  { title: 'План на месяц по ценам региона', text: 'Подгузники, прикорм и продукты маме. Что помещается в 5 000 ₽ и сколько не хватает. Совет: прикорм своими руками дешевле.', path: '/plan', query: 'r=CHE&s=b6&f=b&v=j' },
  { title: 'Полгода вперёд', text: 'Календарь сертификата: как меняются нужды после родов, с прикормом. Напоминания в календарь телефона.', path: '/plan', query: 'r=CHE&s=p8&f=b&v=j&m=2' },
  { title: 'Куратор печатает лист A4', text: 'Крупный шрифт, галочки, QR-код со списком и памятка «когда к врачу» дословно из ВОЗ и Минздрава.', path: '/kurator/list', query: 'r=CHE&s=b6&f=b&v=h' },
  { title: 'Фонд видит, на что хватает номинала', text: 'Стоимость корзины в 13 регионах, нужный номинал, бюджет и число женщин, CSV.', path: '/fond', query: '' },
  { title: 'Каждая цифра с источником', text: 'Росстат, нормы Роспотребнадзора, Союз педиатров, ВОЗ. Допущения подписаны.', path: '/istochniki', query: '' },
];

export const tourHref = (i: number): string => {
  const s = TOUR[i];
  return href(s.path, (s.query ? s.query + '&' : '') + 't=' + (i + 1));
};

export function Tour() {
  return (
    <div class="narrow">
      <h1>Тур за 2 минуты</h1>
      <p class="lead">Шесть экранов на примере мамы из Челябинской области. Внизу будет панель «Дальше».</p>
      <p><a class="btn" href={tourHref(0)}>Начать тур</a></p>
      <ol class="steps">
        {TOUR.map((s, i) => (
          <li key={i}>
            <h2>{s.title}</h2>
            <p class="muted" style={{ margin: 0 }}>{s.text}</p>
            <p style={{ margin: '6px 0 0' }}><a href={tourHref(i)}>Открыть этот экран</a></p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function TourBar({ step }: { step: number }) {
  const i = step - 1;
  if (i < 0 || i >= TOUR.length) return null;
  return (
    <div class="tourbar no-print" role="region" aria-label="Тур по сайту">
      <p><b>Шаг {step} из {TOUR.length}.</b> {TOUR[i].text}</p>
      <span style={{ display: 'flex', gap: '8px' }}>
        {i > 0 && <a class="btn ghost" href={tourHref(i - 1)}>Назад</a>}
        {i < TOUR.length - 1 ? <a class="btn" href={tourHref(i + 1)}>Дальше</a> : <a class="btn" href={href('/o-proekte')}>Готово</a>}
        <a class="btn ghost" href={href('/')}>Выйти</a>
      </span>
    </div>
  );
}
