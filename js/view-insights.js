import { getTasks, totalCount, todayCount, isMet } from './store.js';
import * as stats from './stats.js';
import { lastNDays, formatShort, dayKey } from './dates.js';
import { esc, fmt } from './html.js';
import { icons } from './icons.js';
import { hasQadha, summary as qadhaSummary } from './qadha.js';

let range = 30;
export const setRange = (days) => { range = days; };

function tile(label, value, note = '', small = false) {
  return `<div class="tile"><span class="tile-label">${label}</span><strong class="${small ? 'small' : ''}">${value}</strong>${note ? `<span class="tile-note">${note}</span>` : ''}</div>`;
}

function chart(task) {
  const data = stats.series(task, range);
  const max = Math.max(task.type === 'daily' ? task.goal : 1, ...data.map((d) => d.value));
  const goalLine = task.type === 'daily'
    ? `<span class="goal-line" style="bottom:${(task.goal / max) * 100}%"><em>${fmt(task.goal)}</em></span>` : '';
  const bars = data.map(({ key, value }) => {
    const met = task.type === 'daily' && value >= task.goal;
    return `<span class="col ${met ? 'met' : ''} ${key === dayKey() ? 'today' : ''}" title="${formatShort(key)}: ${value}">
      <span class="fill" style="height:${value ? Math.max(3, (value / max) * 100) : 0}%"></span></span>`;
  }).join('');
  const first = data[0].key;
  return `
    <div class="chart">${goalLine}<div class="cols">${bars}</div></div>
    <div class="chart-axis"><span>${formatShort(first)}</span><span>Today</span></div>`;
}

function taskBlock(task) {
  const total = totalCount(task);
  const periodTotal = stats.sumOver(task, lastNDays(range));
  let figures;
  if (task.type === 'daily') {
    figures = [
      tile('Current streak', `${stats.currentStreak(task)}`, 'days'),
      tile('Best streak', `${stats.bestStreak(task)}`, 'days'),
      tile('Goal met', `${stats.completionRate(task)}%`, 'of days'),
      tile(`Last ${range} days`, fmt(periodTotal)),
      tile('All time', fmt(total)),
      tile('Daily average', fmt(stats.averagePerDay(task))),
    ];
  } else {
    const pct = Math.min(100, Math.round((total / task.goal) * 100));
    const eta = stats.projectedFinish(task);
    figures = [
      tile('Progress', `${pct}%`, `${fmt(total)} of ${fmt(task.goal)}`),
      tile(task.completedAt ? 'Completed' : 'On pace to finish',
        task.completedAt ? formatShort(task.completedAt) : eta ? formatShort(dayKey(eta)) : '—', '', true),
      tile(`Last ${range} days`, fmt(periodTotal)),
      tile('Started', formatShort(task.createdAt), '', true),
      tile('Active days', fmt(stats.activeDays(task))),
      tile('Daily average', fmt(stats.averagePerDay(task))),
    ];
  }
  return `
    <section class="panel">
      <header class="panel-head">
        <h3>${esc(task.title)}</h3>
        <span class="pill ${task.type}">${task.type === 'daily' ? 'Daily' : 'Overall'}</span>
      </header>
      ${chart(task)}
      <div class="tiles">${figures.join('')}</div>
    </section>`;
}

function qadhaBlock() {
  if (!hasQadha()) return '';
  const q = qadhaSummary();
  return `
    <section class="panel">
      <header class="panel-head"><h3>Qadha salah</h3><span class="pill goal">${q.total ? Math.round((q.done / q.total) * 100) : 0}%</span></header>
      <div class="meter"><span style="width:${q.total ? (q.done / q.total) * 100 : 0}%"></span></div>
      <div class="tiles">
        ${tile('Left to pray', fmt(q.remaining))}
        ${tile('Prayed', fmt(q.done), `of ${fmt(q.total)}`)}
        ${tile('This week', fmt(q.last7))}
        ${tile('Last 30 days', fmt(q.last30))}
        ${tile('Daily pace', q.last30 ? (q.last30 / 30).toFixed(1) : '0', 'last 30 days')}
        ${tile('On pace to finish', q.finish ? formatShort(dayKey(q.finish)) : '—', '', true)}
      </div>
    </section>`;
}

export function renderInsights() {
  const tasks = getTasks();
  if (!tasks.length && !hasQadha()) {
    return `<div class="empty"><div class="empty-star"></div><h2>No insights yet</h2>
      <p>Add a task and start logging. Your streaks, totals and charts will appear here.</p></div>`;
  }
  const daily = tasks.filter((t) => t.type === 'daily');
  const week = lastNDays(7);
  const weekTotal = tasks.reduce((s, t) => s + stats.sumOver(t, week), 0);
  const todayTotal = tasks.reduce((s, t) => s + todayCount(t), 0);
  const activeThisMonth = new Set(tasks.flatMap((t) => Object.keys(t.log)).filter((k) => lastNDays(30).includes(k))).size;
  return `
    <div class="tiles overview">
      ${tile('Logged today', fmt(todayTotal))}
      ${tile('This week', fmt(weekTotal))}
      ${tile('Daily goals met', daily.length ? `${daily.filter(isMet).length}/${daily.length}` : '—', 'today')}
      ${tile('Active days', `${activeThisMonth}`, 'last 30 days')}
    </div>
    <div class="segmented range" role="tablist">
      ${[7, 30, 90].map((d) => `<button data-action="range" data-days="${d}" class="${d === range ? 'on' : ''}">${d} days</button>`).join('')}
    </div>
    ${qadhaBlock()}
    ${tasks.map(taskBlock).join('')}
    <p class="hint">${icons.download} Back up regularly from Settings so your history is safe.</p>`;
}
