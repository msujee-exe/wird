// Date helpers. Days are stored as local "yyyy-MM-dd" keys; everything shown
// to the user is day-first (dd/MM/yyyy or "7 December 2026").

const pad = (n) => String(n).padStart(2, '0');

export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Whole days from key a to key b (b - a). */
export function daysBetween(a, b) {
  return Math.round((fromKey(b) - fromKey(a)) / 86400000);
}

/** The last `n` day keys, oldest first, ending today. */
export function lastNDays(n, end = new Date()) {
  return Array.from({ length: n }, (_, i) => dayKey(addDays(end, i - n + 1)));
}

export function formatShort(key) {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

export function formatLong(date = new Date()) {
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDayMonth(key) {
  return fromKey(key).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatHijri(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}
