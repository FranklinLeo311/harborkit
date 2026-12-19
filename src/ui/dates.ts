// Day arithmetic on local dates, shared by the date field and the calendar.
export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const day = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return iso(d) === s ? d : null; };
export const shift = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const months = (d: Date, n: number) => { const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)); };
/** First day of the week for a locale: 0 is Sunday. */
export function firstDay(locale?: string, given?: number) { if (given !== undefined) return given; try { const l: any = new Intl.Locale(locale ?? navigator.language); return (l.getWeekInfo?.() ?? l.weekInfo).firstDay % 7; } catch { return 1; } }
