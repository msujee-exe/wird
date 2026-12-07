// Qadha (missed) salah tracking. Each entry is one missed fardh on one date;
// Esha entries also carry the witr, so Esha counts as two prayers to make up.

import { getState, commit, newId } from './store.js';
import { dayKey, fromKey, addDays, lastNDays } from './dates.js';

export const PRAYERS = [
  { key: 'F', name: 'Fajr' },
  { key: 'Z', name: 'Zuhr' },
  { key: 'A', name: 'Asr' },
  { key: 'M', name: 'Maghrib' },
  { key: 'E', name: 'Esha' },
];
const ORDER = 'FZAME';
const byDateThenPrayer = (a, b) => a.date.localeCompare(b.date) || ORDER.indexOf(a.prayer) - ORDER.indexOf(b.prayer);

const list = () => getState().qadha;
export const hasQadha = () => list().length > 0;

export const unitsOwed = (e) => (e.prayer === 'E' ? 2 : 1);
export const unitsDone = (e) => (e.done ? 1 : 0) + (e.prayer === 'E' && e.witr ? 1 : 0);
export const isComplete = (e) => unitsDone(e) === unitsOwed(e);

/** Adds entries, skipping any date + prayer already in the list. Returns how many were added. */
export function addEntries(items) {
  const existing = new Set(list().map((e) => `${e.date}|${e.prayer}`));
  let added = 0;
  for (const { date, prayer } of items) {
    const key = `${date}|${prayer}`;
    if (existing.has(key)) continue;
    existing.add(key);
    list().push({
      id: newId(), date, prayer, done: false, doneOn: null,
      ...(prayer === 'E' ? { witr: false, witrOn: null } : {}),
    });
    added += 1;
  }
  list().sort(byDateThenPrayer);
  if (added) commit();
  return added;
}

/** Ticks or unticks the fardh (part = 'fardh') or, for Esha, the witr (part = 'witr'). */
export function toggle(id, part = 'fardh') {
  const entry = list().find((e) => e.id === id);
  if (!entry) return;
  const today = dayKey();
  if (part === 'witr' && entry.prayer === 'E') {
    entry.witr = !entry.witr;
    entry.witrOn = entry.witr ? today : null;
  } else {
    entry.done = !entry.done;
    entry.doneOn = entry.done ? today : null;
  }
  commit();
}

export function setDayDone(date, done) {
  const today = dayKey();
  for (const e of list().filter((x) => x.date === date)) {
    if (e.done !== done) { e.done = done; e.doneOn = done ? today : null; }
    if (e.prayer === 'E' && e.witr !== done) { e.witr = done; e.witrOn = done ? today : null; }
  }
  commit();
}

export function deleteDay(date) {
  getState().qadha = list().filter((e) => e.date !== date);
  commit();
}

export function deleteEntry(id) {
  getState().qadha = list().filter((e) => e.id !== id);
  commit();
}

export function clearQadha() {
  getState().qadha = [];
  commit();
}

/** Entries grouped by date, oldest first: [{ date, entries: { F: entry, ... } }]. */
export function days() {
  const map = new Map();
  for (const e of [...list()].sort(byDateThenPrayer)) {
    if (!map.has(e.date)) map.set(e.date, { date: e.date, entries: {} });
    map.get(e.date).entries[e.prayer] = e;
  }
  return [...map.values()];
}

export const dayComplete = (day) => Object.values(day.entries).every(isComplete);

export function summary() {
  const all = list();
  const total = all.reduce((s, e) => s + unitsOwed(e), 0);
  const done = all.reduce((s, e) => s + unitsDone(e), 0);
  const remainingBy = { F: 0, Z: 0, A: 0, M: 0, E: 0, W: 0 };
  for (const e of all) {
    if (!e.done) remainingBy[e.prayer] += 1;
    if (e.prayer === 'E' && !e.witr) remainingBy.W += 1;
  }
  const week = new Set(lastNDays(7));
  const month = new Set(lastNDays(30));
  const doneDates = all.flatMap((e) => [e.doneOn, e.witrOn]).filter(Boolean);
  const last7 = doneDates.filter((d) => week.has(d)).length;
  const last30 = doneDates.filter((d) => month.has(d)).length;
  const remaining = total - done;
  // Projection uses the last 30 days' pace.
  const pace = last30 / 30;
  const finish = remaining && pace ? addDays(new Date(), Math.ceil(remaining / pace)) : null;
  return { total, done, remaining, remainingBy, last7, last30, finish };
}

export function exportQadhaCSV() {
  const name = Object.fromEntries(PRAYERS.map((p) => [p.key, p.name]));
  const fmt = (k) => (k ? k.split('-').reverse().join('/') : '');
  const rows = [['Date (dd/MM/yyyy)', 'Salah', 'Prayed', 'Prayed on', 'Witr prayed', 'Witr prayed on']];
  for (const e of [...list()].sort(byDateThenPrayer)) {
    rows.push([fmt(e.date), name[e.prayer], e.done ? 'Yes' : 'No', fmt(e.doneOn),
      e.prayer === 'E' ? (e.witr ? 'Yes' : 'No') : '', e.prayer === 'E' ? fmt(e.witrOn) : '']);
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

/* ---------- Parsing a pasted list ---------- */

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const WEEKDAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const PRAYER_WORDS = {
  f: 'F', fajr: 'F', fajar: 'F', fajer: 'F', subh: 'F',
  z: 'Z', zuhr: 'Z', zohr: 'Z', dhuhr: 'Z', duhr: 'Z', zuhar: 'Z',
  a: 'A', asr: 'A', asar: 'A',
  m: 'M', maghrib: 'M', maghreb: 'M', magrib: 'M', maghrieb: 'M',
  e: 'E', esha: 'E', isha: 'E', ishaa: 'E', eshaa: 'E',
  w: null, witr: null, // witr is always included with Esha
};

const pad = (n) => String(n).padStart(2, '0');
function validDate(y, m, d) {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/**
 * Reads lists like:
 *   2019            <- a year on its own line applies to following dates without a year
 *   22 Feb, Friday  <- a date (day + month name, optional year/weekday) or dd/MM/yyyy
 *   F / Z / A / M / E (or full names), one per line or several on a line
 * Returns { items: [{date, prayer}], days, issues: [string] }.
 */
export function parseList(text) {
  const items = [];
  const issues = [];
  const seenDays = new Set();
  let year = null;
  let current = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    if (/^\d{4}$/.test(line)) { year = Number(line); current = null; continue; }

    let m = line.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/);
    if (m) {
      current = validDate(Number(m[3]), Number(m[2]), Number(m[1]));
      if (!current) issues.push(`Not a real date: "${line}"`);
      else seenDays.add(current);
      continue;
    }

    m = line.match(/^(\d{1,2})(?:st|nd|rd|th)?\s*([a-z]+)\.?,?\s*(\d{4})?[\s,]*([a-z]+)?/i);
    if (m && MONTHS[m[2].slice(0, 3).toLowerCase()]) {
      const y = m[3] ? Number(m[3]) : year;
      if (!y) { issues.push(`No year for "${line}". Add a year line (e.g. 2019) above it.`); current = null; continue; }
      current = validDate(y, MONTHS[m[2].slice(0, 3).toLowerCase()], Number(m[1]));
      if (!current) { issues.push(`Not a real date: "${line}"`); continue; }
      seenDays.add(current);
      const wd = m[4] && WEEKDAYS[m[4].slice(0, 3).toLowerCase()];
      if (wd !== undefined && wd !== null && fromKey(current).getDay() !== wd) {
        issues.push(`"${line}": ${current.split('-').reverse().join('/')} isn't a ${m[4]}. Check the year.`);
      }
      continue;
    }

    const tokens = line.toLowerCase().split(/[\s,;/&+]+/).filter(Boolean);
    const prayers = tokens.map((t) => PRAYER_WORDS[t]);
    if (tokens.length && prayers.every((p) => p !== undefined)) {
      if (!current) { issues.push(`Salah "${line}" has no date above it`); continue; }
      prayers.filter(Boolean).forEach((prayer) => items.push({ date: current, prayer }));
      continue;
    }
    issues.push(`Couldn't read "${line}"`);
  }
  return { items, days: seenDays.size, issues };
}
