/** Formatiranje i rad sa datumima. Datumi su lokalni stringovi, bez vremenske zone. */
const pad = (n: number) => String(n).padStart(2, '0');

export const DAYS = ['Ponedeljak', 'Utorak', 'Sreda', 'Četvrtak', 'Petak', 'Subota', 'Nedelja'];
export const DAYS_SHORT = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];
export const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
const MONTHS_GEN = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];

export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toISODateTime = (d: Date) => `${toISODate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const parse = (iso: string) => {
  const [date, time = '00:00'] = iso.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
};
export const today = () => toISODate(new Date());
export const now = () => toISODateTime(new Date());
export const addDays = (iso: string, n: number) => {
  const d = parse(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};
export const addMinutes = (iso: string, n: number) => {
  const d = parse(iso);
  d.setMinutes(d.getMinutes() + n);
  return toISODateTime(d);
};
export const daysBetween = (a: string, b: string) => Math.round((parse(b.slice(0, 10)).getTime() - parse(a.slice(0, 10)).getTime()) / 864e5);
/** 0 = ponedeljak */
export const weekday = (iso: string) => (parse(iso).getDay() + 6) % 7;
export const startOfWeek = (iso: string) => addDays(iso, -weekday(iso));

export const time = (iso: string) => iso.slice(11, 16);
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const fromMinutes = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

/** 29. 12. 2026. */
export const shortDate = (iso: string) => {
  const d = parse(iso);
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;
};
/** 29. decembra 2026. */
export const longDate = (iso: string) => {
  const d = parse(iso);
  return `${d.getDate()}. ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}.`;
};
/** Danas / Sutra / Utorak, 29. decembra */
export const friendlyDate = (iso: string) => {
  const diff = daysBetween(today(), iso);
  const d = parse(iso);
  const day = diff === 0 ? 'Danas' : diff === 1 ? 'Sutra' : diff === -1 ? 'Juče' : DAYS[weekday(iso)];
  return `${day}, ${d.getDate()}. ${MONTHS_GEN[d.getMonth()]}`;
};

export const age = (birthDate: string) => {
  const b = parse(birthDate);
  const t = new Date();
  const had = t.getMonth() > b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() >= b.getDate());
  return t.getFullYear() - b.getFullYear() - (had ? 0 : 1);
};

const numberFormat = new Intl.NumberFormat('de-DE');
export const num = (n: number) => numberFormat.format(Math.round(n));
export const money = (n: number) => `${num(n)} RSD`;

/** Srpska množina: plural(5, ['pregled', 'pregleda', 'pregleda']) -> "5 pregleda" */
export const plural = (n: number, [one, few, many]: [string, string, string]) => {
  const d = n % 10;
  const h = n % 100;
  const word = d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
  return `${n} ${word}`;
};

export const fullName = (p?: { firstName: string; lastName: string }) => (p ? `${p.firstName} ${p.lastName}` : 'Nepoznato');
export const initials = (p: { firstName: string; lastName: string }) => p.firstName[0] + p.lastName[0];
/** Pretraga koja ne razlikuje š/s, č/c, đ/dj */
export const normalize = (s: string) =>
  s.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

let counter = 0;
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`;
