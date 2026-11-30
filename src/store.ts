/** Всё, что сайт помнит, лежит только в этом браузере (localStorage). На сервер ничего не уходит. */
const PREFIX = 'pnp:';

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* приватный режим или нет места: просто не запоминаем */
  }
}

export const getChecked = (planKey: string): string[] => read<string[]>('checked:' + planKey, []);
export const setChecked = (planKey: string, ids: string[]): void => save('checked:' + planKey, ids);
export const getLastPlan = (): string | null => read<string | null>('last', null);
export const setLastPlan = (query: string): void => save('last', query);
export function forgetAll(): void {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ничего */
  }
}
