const lima = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', ...options });
const STAMP = lima({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const CLOCK = lima({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const SHORT_DAY = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'short' });

export const stamp = (value?: string | null): string => (value ? STAMP.format(new Date(value)) : '');
export const clock = (value: string): string => CLOCK.format(new Date(value));
export const shortDay = (date: string): string => SHORT_DAY.format(new Date(date + 'T12:00:00Z'));
export const upper = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);
export const unique = <T>(list: T[]): T[] => [...new Set(list)];

// Solo enlaces web: cualquier otro protocolo se descarta.
export function safeUrl(value: unknown): string {
  try {
    const url = new URL(String(value));
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '#';
  } catch {
    return '#';
  }
}
