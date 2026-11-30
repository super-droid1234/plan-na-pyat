import { buildCalendar, type PlanInput } from './core/plan';
import { stageLabel } from './core/stage';
import { rub } from './core/format';
import { encodeInput } from './core/url';

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Шесть напоминаний в календарь телефона: в этот же день каждого следующего месяца, со ссылкой на план месяца */
export function buildIcs(input: PlanInput, base: string, start = new Date()): string {
  const plans = buildCalendar(input);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//plan-na-pyat//RU', 'CALSCALE:GREGORIAN'];
  plans.forEach((p, i) => {
    const day = new Date(start.getFullYear(), start.getMonth() + i, Math.min(start.getDate(), 28));
    const url = base + '#/plan?' + encodeInput(input, i);
    lines.push(
      'BEGIN:VEVENT',
      'UID:pnp-' + stamp(start) + '-' + i + '@plan-na-pyat',
      'DTSTAMP:' + stamp(start) + 'T090000',
      'DTSTART;VALUE=DATE:' + stamp(day),
      'SUMMARY:' + esc('План на пять: список на сертификат, ' + stageLabel(p.stage)),
      'DESCRIPTION:' + esc('Нужно на месяц: ' + rub(p.need) + '. Список: ' + url),
      'URL:' + url,
      'BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('Список покупок на сертификат'), 'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
