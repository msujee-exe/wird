import { getTasks, currentCount, isMet } from './store.js';
import { currentStreak } from './stats.js';
import { formatLong, formatHijri, formatShort } from './dates.js';
import { icons } from './icons.js';
import { esc, fmt } from './html.js';

function meta(task, count) {
  if (task.type === 'daily') {
    const streak = currentStreak(task);
    return `${fmt(count)} of ${fmt(task.goal)} today${streak ? ` · <span class="streak">${icons.flame}${streak} day${streak === 1 ? '' : 's'}</span>` : ''}`;
  }
  if (task.completedAt) return `${fmt(count)} of ${fmt(task.goal)} · completed ${formatShort(task.completedAt)}`;
  return `${fmt(count)} of ${fmt(task.goal)} · ${fmt(task.goal - count)} to go`;
}

function row(task) {
  const count = currentCount(task);
  const pct = Math.min(100, (count / task.goal) * 100);
  return `
    <li class="task ${isMet(task) ? 'met' : ''}" data-id="${task.id}">
      <button class="task-main" data-action="detail">
        <span class="task-title">${esc(task.title)}</span>
        <span class="task-meta">${meta(task, count)}</span>
      </button>
      <div class="stepper">
        <button class="step" data-action="dec" aria-label="Remove one" ${count ? '' : 'disabled'}>${icons.minus}</button>
        <button class="step-count" data-action="amount" aria-label="Type an amount to add">${fmt(count)}</button>
        <button class="step plus" data-action="inc" aria-label="Add one">${icons.plus}</button>
      </div>
      <span class="task-bar"><span style="width:${pct}%"></span></span>
    </li>`;
}

function group(title, tasks, note) {
  if (!tasks.length) return '';
  return `
    <section class="group">
      <header class="group-head"><h2>${title}</h2>${note ? `<span>${note}</span>` : ''}</header>
      <ul class="list">${tasks.map(row).join('')}</ul>
    </section>`;
}

export function renderHero() {
  const hijri = formatHijri();
  return `<p class="date">${formatLong()}</p>${hijri ? `<p class="hijri">${hijri}</p>` : ''}`;
}

export function renderToday() {
  const tasks = getTasks();
  if (!tasks.length) {
    return `
      <div class="empty">
        <h2>Begin your wird</h2>
        <p>Add something you want to keep up: Surah Yaseen, durood, istighfar, pages of Quran.
        Give it a daily target or an overall goal, then tap + each time you complete one.</p>
        <button class="btn primary" data-action="new">${icons.plus} Add a task</button>
      </div>`;
  }
  const daily = tasks.filter((t) => t.type === 'daily');
  const met = daily.filter(isMet).length;
  return (
    group('Daily', daily, `${met} of ${daily.length} done today`) +
    group('Goals', tasks.filter((t) => t.type === 'goal'))
  );
}
