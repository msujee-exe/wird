import * as store from './store.js';
import { dayKey } from './dates.js';
import { renderHero, renderToday } from './view-today.js';
import { renderInsights, setRange } from './view-insights.js';
import { initSheets, taskForm, amountSheet, detailSheet, settingsSheet } from './sheets.js';

const main = document.getElementById('main');
const hero = document.getElementById('hero-content');
const toastEl = document.getElementById('toast');
let view = 'today';
let renderedDay = dayKey();

function render() {
  renderedDay = dayKey();
  hero.innerHTML = renderHero();
  main.innerHTML = view === 'today' ? renderToday() : renderInsights();
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.view === view));
  document.getElementById('fab').hidden = view !== 'today';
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
  const card = main.querySelector(`[data-id="${task.id}"]`);
  card?.classList.add('pulse');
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
  }
});

document.getElementById('fab').addEventListener('click', () => taskForm());
document.getElementById('settings').addEventListener('click', () => settingsSheet());
document.querySelectorAll('.tab').forEach((tab) =>
  tab.addEventListener('click', () => { view = tab.dataset.view; render(); window.scrollTo(0, 0); }));

// Re-render whenever data changes. Keep an open detail sheet in sync too.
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

// Ask the browser not to clear our storage, and enable offline use.
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');

initSheets(toast);
render();
