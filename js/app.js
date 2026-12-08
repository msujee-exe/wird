import * as store from './store.js';
import { toggle as toggleQadha } from './qadha.js';
import { dayKey } from './dates.js';
import { renderHero, renderToday } from './view-today.js';
import { renderInsights, setRange } from './view-insights.js';
import { renderQadha, setQadhaFilter, resetQadhaView, keepDay } from './view-qadha.js';
import { initSheets, taskForm, amountSheet, detailSheet, settingsSheet } from './sheets.js';
import { addQadhaSheet, qadhaDaySheet } from './sheets-qadha.js';
import { initTheme } from './theme.js';

const main = document.getElementById('main');
const hero = document.getElementById('hero-content');
const toastEl = document.getElementById('toast');
const VIEWS = {
  today: { title: 'Today', render: renderToday, add: () => taskForm() },
  qadha: { title: 'Qadha', render: renderQadha, add: () => addQadhaSheet() },
  insights: { title: 'Insights', render: renderInsights, add: null },
};
let view = 'today';
let renderedDay = dayKey();

function render() {
  renderedDay = dayKey();
  hero.innerHTML = renderHero();
  main.innerHTML = VIEWS[view].render();
  document.getElementById('title').textContent = VIEWS[view].title;
  document.getElementById('add').hidden = !VIEWS[view].add;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.view === view));
}

let toastTimer;
function toast(message, celebrate = false) {
  toastEl.textContent = message;
  toastEl.classList.toggle('celebrate', celebrate);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), celebrate ? 3200 : 1800);
}

function celebrate(task) {
  navigator.vibrate?.([30, 60, 30]);
  toast(task.type === 'daily' ? `MashaAllah! ${task.title}: today's target reached` : `MashaAllah! ${task.title}: goal complete`, true);
}

main.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const id = el.closest('[data-id]')?.dataset.id;
  const task = id && store.getTask(id);
  switch (el.dataset.action) {
    case 'inc':
      navigator.vibrate?.(8);
      if (store.adjust(id, 1)) celebrate(task);
      break;
    case 'dec':
      navigator.vibrate?.(8);
      store.adjust(id, -1);
      break;
    case 'amount': amountSheet(task, celebrate); break;
    case 'detail': detailSheet(task); break;
    case 'new': taskForm(); break;
    case 'range': setRange(Number(el.dataset.days)); render(); break;
    case 'qtoggle':
      navigator.vibrate?.(8);
      keepDay(el.dataset.date);
      toggleQadha(el.dataset.id, el.dataset.part);
      break;
    case 'qday': qadhaDaySheet(el.dataset.date); break;
    case 'qfilter': setQadhaFilter(el.dataset.filter); render(); break;
    case 'qadd': addQadhaSheet(el.dataset.mode); break;
  }
});

document.getElementById('add').addEventListener('click', () => VIEWS[view].add?.());
document.getElementById('settings').addEventListener('click', () => settingsSheet());
document.querySelectorAll('.tab').forEach((tab) =>
  tab.addEventListener('click', () => {
    view = tab.dataset.view;
    resetQadhaView();
    render();
    window.scrollTo(0, 0);
  }));

store.subscribe(() => render());

// Roll over to a new day if the app stays open past midnight.
const checkDay = () => { if (dayKey() !== renderedDay) render(); };
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkDay());
setInterval(checkDay, 60000);

// iPhone users browsing in Safari get a one-time hint to install.
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const banner = document.getElementById('install-banner');
if (isIOS && !standalone && !localStorage.getItem('wird:install-dismissed')) banner.hidden = false;
banner.querySelector('button').addEventListener('click', () => {
  banner.hidden = true;
  localStorage.setItem('wird:install-dismissed', '1');
});

navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');

// Sticky elements below the header need its real height (it varies with the notch / safe area).
const header = document.querySelector('.top');
new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', `${header.offsetHeight}px`)).observe(header);

initTheme();
initSheets(toast);
render();
