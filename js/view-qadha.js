import * as qadha from './qadha.js';
import { formatDayMonth, formatShort, dayKey } from './dates.js';
import { icons } from './icons.js';
import { fmt } from './html.js';

let filter = 'todo';
// Days finished while the tab is open stay visible until the filter or tab changes, so they don't jump away mid-tap.
const keepVisible = new Set();

export function setQadhaFilter(value) { filter = value; keepVisible.clear(); }
export function resetQadhaView() { keepVisible.clear(); }
export function keepDay(date) { keepVisible.add(date); }

function slot(entry, part, letter) {
  if (!entry) return `<span class="slot none" aria-hidden="true"></span>`;
  const done = part === 'witr' ? entry.witr : entry.done;
  const label = part === 'witr' ? 'Witr' : qadha.PRAYERS.find((p) => p.key === entry.prayer).name;
  return `<button class="slot ${done ? 'done' : ''}" data-action="qtoggle" data-id="${entry.id}" data-part="${part}" data-date="${entry.date}"
    aria-pressed="${done}" aria-label="${label}${done ? ', prayed' : ''}">${done ? icons.check : letter}</button>`;
}

function dayRow(day) {
  const e = day.entries;
  const complete = qadha.dayComplete(day);
  return `
    <div class="q-day ${complete ? 'complete' : ''}">
      <button class="q-date" data-action="qday" data-date="${day.date}">
        <strong>${formatDayMonth(day.date)}</strong><small>${formatShort(day.date)}</small>${icons.chevron}
      </button>
      <div class="q-slots">
        ${slot(e.F, 'fardh', 'F')}${slot(e.Z, 'fardh', 'Z')}${slot(e.A, 'fardh', 'A')}${slot(e.M, 'fardh', 'M')}
        <span class="esha-pair">${slot(e.E, 'fardh', 'E')}${slot(e.E, 'witr', 'W')}</span>
      </div>
    </div>`;
}

export function renderQadha() {
  if (!qadha.hasQadha()) {
    return `
      <div class="empty">
        <h2>Qadha salah</h2>
        <p>List the salahs you need to make up, then tick each one off as you pray it. Esha comes with a second box for witr.</p>
        <div class="action-grid">
          <button class="btn primary" data-action="qadd" data-mode="day">${icons.plus} Add a day</button>
          <button class="btn" data-action="qadd" data-mode="paste">${icons.upload} Paste a list</button>
        </div>
      </div>`;
  }

  const s = qadha.summary();
  const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
  const names = { F: 'Fajr', Z: 'Zuhr', A: 'Asr', M: 'Maghrib', E: 'Esha', W: 'Witr' };

  const all = qadha.days();
  const visible = all.filter((d) => {
    const complete = qadha.dayComplete(d);
    if (filter === 'todo') return !complete || keepVisible.has(d.date);
    if (filter === 'done') return complete;
    return true;
  });

  // Group by year, oldest first.
  const years = new Map();
  for (const d of visible) {
    const y = d.date.slice(0, 4);
    if (!years.has(y)) years.set(y, []);
    years.get(y).push(d);
  }
  const yearLeft = (y) => all.filter((d) => d.date.startsWith(y))
    .reduce((n, d) => n + Object.values(d.entries).reduce((m, e) => m + qadha.unitsOwed(e) - qadha.unitsDone(e), 0), 0);

  const list = visible.length
    ? [...years].map(([y, ds]) => `
        <div class="q-year"><h3>${y}</h3><span>${fmt(yearLeft(y))} left</span></div>
        <div class="q-group">${ds.map(dayRow).join('')}</div>`).join('')
    : `<p class="q-none">${filter === 'done' ? 'Nothing fully prayed yet. Days appear here once every salah on them is ticked.' : 'MashaAllah, nothing left to pray.'}</p>`;

  return `
    <section class="q-summary">
      <div class="q-big"><strong>${fmt(s.remaining)}</strong><span>salah${s.remaining === 1 ? '' : 's'} left to pray</span></div>
      <div class="meter"><span style="width:${pct}%"></span></div>
      <p class="q-sub">${fmt(s.done)} of ${fmt(s.total)} prayed (${pct}%) · ${fmt(s.last7)} this week${s.finish ? ` · on pace to finish ${formatShort(dayKey(s.finish))}` : ''}</p>
      <dl class="q-by">${Object.entries(s.remainingBy).map(([k, n]) => `<div><dt>${names[k]}</dt><dd>${fmt(n)}</dd></div>`).join('')}</dl>
    </section>
    <div class="segmented q-filter">
      ${[['todo', 'To pray'], ['done', 'Prayed'], ['all', 'All']].map(([k, l]) => `<button data-action="qfilter" data-filter="${k}" class="${filter === k ? 'on' : ''}">${l}</button>`).join('')}
    </div>
    <div class="q-cols" aria-hidden="true"><span>F</span><span>Z</span><span>A</span><span>M</span><span class="pair"><span>E</span><span>W</span></span></div>
    ${list}`;
}
