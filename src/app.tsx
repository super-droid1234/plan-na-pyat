import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { Logo } from './ui/common';
import { href, useRoute } from './router';
import { Home } from './pages/Home';
import { Mama } from './pages/Mama';
import { PlanPage } from './pages/PlanPage';
import { Curator, CuratorList } from './pages/Curator';
import { Sources } from './pages/Sources';
import { About } from './pages/About';
import { Tour, TourBar } from './pages/Tour';
import { PRICE_PERIOD } from './core/prices';
import { ym } from './core/format';

const NAV: Array<[string, string]> = [
  ['/mama', 'Маме'],
  ['/kurator', 'Куратору'],
  ['/fond', 'Фонду'],
  ['/istochniki', 'Источники'],
  ['/o-proekte', 'О проекте'],
];

const TITLES: Record<string, string> = {
  '/': 'План на пять: сертификат 5 000 ₽ маме и малышу',
  '/mama': 'Ваш план на месяц',
  '/plan': 'План на месяц',
  '/kurator': 'Куратору: план за подопечную',
  '/kurator/list': 'Лист A4 и памятка',
  '/fond': 'Расчёт для фонда',
  '/istochniki': 'Источники и методика',
  '/o-proekte': 'Для фонда и жюри',
  '/tur': 'Тур за 2 минуты',
};

function LazyFund() {
  const [C, setC] = useState<ComponentType | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    import('./pages/Fund').then((m) => setC(() => m.default)).catch(() => setErr(true));
  }, []);
  if (err) return <p>Не удалось загрузить расчёт. Проверьте интернет и обновите страницу.</p>;
  return C ? <C /> : <p class="loading" aria-live="polite">Загружаем расчёт…</p>;
}

function NotFound() {
  return (
    <div class="narrow">
      <h1>Такой страницы нет</h1>
      <p>Возможно, ссылка неполная. Начните с главной.</p>
      <p><a class="btn" href={href('/')}>На главную</a></p>
    </div>
  );
}

/** Крупный текст для тех, кому трудно читать с телефона: запоминаем в браузере */
function TextSize() {
  const [big, setBig] = useState(() => { try { return localStorage.getItem('pnp:big') === '1'; } catch { return false; } });
  useEffect(() => {
    document.documentElement.classList.toggle('big', big);
    try { localStorage.setItem('pnp:big', big ? '1' : '0'); } catch { /* приватный режим */ }
  }, [big]);
  return <button type="button" class="textsize no-print" aria-pressed={big} onClick={() => setBig(!big)}><span class="ts-long">Крупный текст</span><span class="ts-short">Крупнее</span></button>;
}

export function App() {
  const route = useRoute();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const section = route.path.startsWith('/kurator') ? '/kurator' : route.path === '/plan' ? '/mama' : route.path;
  useEffect(() => {
    const t = TITLES[route.path];
    document.title = t ? (route.path === '/' ? t : t + ' | План на пять') : 'Страница не найдена | План на пять';
    if (first.current) { first.current = false; return; }
    // страница могла сама поставить фокус (например, на строку источника): тогда не трогаем
    if (main.current?.contains(document.activeElement) && document.activeElement !== main.current) return;
    window.scrollTo(0, 0);
    const h1 = main.current?.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }, [route.path]);

  let page;
  switch (route.path) {
    case '/': page = <Home />; break;
    case '/mama': page = <Mama raw={route.raw} />; break;
    case '/plan': page = <PlanPage raw={route.raw} />; break;
    case '/kurator': page = <Curator raw={route.raw} />; break;
    case '/kurator/list': page = <CuratorList raw={route.raw} />; break;
    case '/fond': page = <LazyFund />; break;
    case '/istochniki': page = <Sources highlight={route.query.get('s')} />; break;
    case '/o-proekte': page = <About />; break;
    case '/tur': page = <Tour />; break;
    default: page = <NotFound />;
  }
  const step = Number(route.query.get('t') ?? 0);

  return (
    <>
      <a class="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>К содержанию</a>
      <header class="top">
        <div class="wrap">
          <div class="top-tools">
            <a class="brand" href={href('/')} aria-label="План на пять: на главную"><Logo />План на пять</a>
          </div>
          <nav aria-label="Разделы">
            <ul class="nav">
              {NAV.map(([p, t]) => <li key={p} class={p === '/istochniki' ? 'wide' : undefined}><a href={href(p)} aria-current={section === p ? 'page' : undefined}>{t}</a></li>)}
            </ul>
          </nav>
          <TextSize />
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <div class="wrap">{page}</div>
      </main>
      <footer class="foot">
        <div class="wrap">
          <p style={{ margin: 0 }}>Неофициальный проект для конкурса X5 «Вайбкодинг добрых дел», сделан в помощь фонду «Выручаем». Не сайт фонда и не сайт X5. Цены: Росстат, {ym(PRICE_PERIOD)}.</p>
          <ul>
            <li><a href={href('/istochniki')}>Источники</a></li>
            <li><a href={href('/o-proekte')}>Для фонда и жюри</a></li>
            <li><a href={href('/tur')}>Тур за 2 минуты</a></li>
            <li><a href="https://github.com/super-droid1234/plan-na-pyat">Код, MIT</a></li>
          </ul>
        </div>
      </footer>
      {step > 0 && <TourBar step={step} />}
    </>
  );
}
