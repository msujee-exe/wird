import { getTasks, currentCount, isMet } from './store.js';
import { currentStreak, series } from './stats.js';
import { formatLong, formatHijri } from './dates.js';
import { icons } from './icons.js';
import { esc, fmt } from './html.js';

const RING_R = 42;
const RING_C = 2 * Math.PI * RING_R;

function ring(count, goal) {
  const pct = Math.min(1, count / goal);
  return `
    <svg class="ring-svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle class="ring-track" cx="50" cy="50" r="${RING_R}"/>
      <circle class="ring-fill" cx="50" cy="50" r="${RING_R}"
        stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${(RING_C * (1 - pct)).toFixed(1)}"/>
    </svg>`;
}

function weekDots(task) {
  return series(task, 7)
    .map(({ key, value }) => {
      const cls = value >= task.goal ? 'met' : value > 0 ? 'some' : '';
      return `<span class="dot ${cls}" title="${key}"></span>`;
    })
    .join('');
}

function footer(task, count) {
  if (task.type === 'daily') {
    const streak = currentStreak(task);
    return `
      <span class="streak ${streak ? 'on' : ''}">${icons.flame}${streak} day${streak === 1 ? '' : 's'}</span>
      <span class="dots" aria-label="Last 7 days">${weekDots(task)}</span>`;
  }
  const pct = Math.min(100, Math.round((count / task.goal) * 100));
  const left = Math.max(0, task.goal - count);
  return `
    <span class="bar"><span style="width:${pct}%"></span></span>
    <span class="bar-label">${left ? `${fmt(left)} to go` : `${icons.check} Complete`}</span>`;
}

function card(task) {
  const count = currentCount(task);
  const met = isMet(task);
  const meta = task.type === 'daily' ? `Daily · ${fmt(task.goal)} a day` : `Overall goal · ${fmt(task.goal)}`;
  return `
    <article class="card ${met ? 'met' : ''}" data-id="${task.id}">
      <button class="card-head" data-action="detail">
        <span>
          <h3>${esc(task.title)}</h3>
          <span class="meta">${meta}</span>
        </span>
        ${icons.chevron}
      </button>
      <div class="counter">
        <button class="round minus" data-action="dec" aria-label="Remove one" ${count ? '' : 'disabled'}>${icons.minus}</button>
        <button class="ring" data-action="amount" aria-label="Log an amount">
          ${ring(count, task.goal)}
          <span class="ring-text"><strong>${fmt(count)}</strong><small>of ${fmt(task.goal)}</small></span>
        </button>
        <button class="round plus" data-action="inc" aria-label="Add one">${icons.plus}</button>
      </div>
      <div class="card-foot">${footer(task, count)}</div>
    </article>`;
}

function section(title, tasks) {
  if (!tasks.length) return '';
  return `<h2 class="section-title">${title}</h2><div class="cards">${tasks.map(card).join('')}</div>`;
}

export function renderHero() {
  const daily = getTasks().filter((t) => t.type === 'daily');
  const done = daily.filter(isMet).length;
  const hijri = formatHijri();
  const summary = daily.length
    ? `<div class="hero-summary">
         <strong>${done}/${daily.length}</strong>
         <span>daily goal${daily.length === 1 ? '' : 's'} met today${done === daily.length ? ' · MashaAllah' : ''}</span>
       </div>`
    : '';
  return `
    <p class="greeting" lang="ar" dir="rtl">السلام عليكم</p>
    <p class="date">${formatLong()}</p>
    ${hijri ? `<p class="hijri">${hijri}</p>` : ''}
    ${summary}`;
}

export function renderToday() {
  const tasks = getTasks();
  if (!tasks.length) {
    return `
      <div class="empty">
        <div class="empty-star"></div>
        <h2>Begin your wird</h2>
        <p>Add something you want to keep up: Surah Yaseen, durood, istighfar, pages of Quran.
        Give it a daily target or an overall goal, then tap + each time you complete one.</p>
        <button class="btn primary" data-action="new">${icons.plus} Add your first task</button>
      </div>`;
  }
  return (
    section('Daily', tasks.filter((t) => t.type === 'daily')) +
    section('Goals', tasks.filter((t) => t.type === 'goal'))
  );
}
