import { useEffect, useState } from 'preact/hooks';

export interface Route {
  path: string;
  query: URLSearchParams;
  /** строка запроса без «?» */
  raw: string;
}

export function parseHash(hash: string = location.hash): Route {
  const s = hash.replace(/^#/, '') || '/';
  const i = s.indexOf('?');
  const path = (i < 0 ? s : s.slice(0, i)) || '/';
  const raw = i < 0 ? '' : s.slice(i + 1);
  return { path, query: new URLSearchParams(raw), raw };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(parseHash());
  useEffect(() => {
    const on = () => setRoute(parseHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const href = (path: string, query?: string): string => '#' + path + (query ? '?' + query : '');

export function go(path: string, query?: string): void {
  location.hash = href(path, query).slice(1);
}

/** Поменять адрес без новой записи в истории (настройки плана) */
export function replace(path: string, query?: string): void {
  history.replaceState(history.state, '', href(path, query));
  dispatchEvent(new HashChangeEvent('hashchange'));
}
