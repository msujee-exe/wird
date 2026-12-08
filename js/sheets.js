// Bottom-sheet dialogs: add/edit task, log an amount, task history, settings.

import * as store from './store.js';
import * as stats from './stats.js';
import { lastNDays, formatDayMonth, formatShort, dayKey } from './dates.js';
import { icons } from './icons.js';
import { esc, fmt } from './html.js';
import { exportQadhaCSV, clearQadha, hasQadha } from './qadha.js';
import { getThemePref, setThemePref } from './theme.js';

const dialog = document.getElementById('sheet');
const body = dialog.querySelector('.sheet-body');
let handlers = {};
let toast = () => {};
export const showToast = (...args) => toast(...args);

export function initSheets(onToast) {
  toast = onToast;
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) return close(); // tap on the backdrop
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.action === 'close') return close();
    handlers[el.dataset.action]?.(el, e);
  });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    handlers.submit?.(new FormData(e.target));
  });
}

export function open(title, html, actions = {}) {
  handlers = actions;
  body.innerHTML = `
    <div class="sheet-grip"></div>
    <header class="sheet-head"><h2>${title}</h2><button class="icon-btn" data-action="close" aria-label="Close">${icons.close}</button></header>
    ${html}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

export function close() {
  if (dialog.open) dialog.close();
}

/* ---------- Add / edit ---------- */

export function taskForm(task) {
  const type = task?.type || 'daily';
  const typeHelp = {
    daily: 'Resets every day. Log through the day and see whether you reached the day\'s target.',
    goal: 'A total to reach over any length of time, e.g. 40 Yaseens. Counts keep adding up until you get there.',
  };
  open(task ? 'Edit task' : 'New task', `
    <form class="form" autocomplete="off">
      <label class="field">
        <span>Title</span>
        <input name="title" required maxlength="60" placeholder="e.g. Surah Yaseen, Durood, Istighfar" value="${esc(task?.title || '')}">
      </label>
      <div class="field">
        <span>Type</span>
        <div class="segmented" role="radiogroup">
          <label><input type="radio" name="type" value="daily" ${type === 'daily' ? 'checked' : ''}><span>Daily target</span></label>
          <label><input type="radio" name="type" value="goal" ${type === 'goal' ? 'checked' : ''}><span>Overall goal</span></label>
        </div>
        <p class="help" id="type-help">${typeHelp[type]}</p>
      </div>
      <label class="field">
        <span id="goal-label">${type === 'daily' ? 'Target per day' : 'Goal'}</span>
        <input name="goal" type="number" inputmode="numeric" min="1" step="1" required value="${task?.goal || ''}" placeholder="${type === 'daily' ? '100' : '40'}">
      </label>
      <button class="btn primary block" type="submit">${task ? 'Save changes' : 'Add task'}</button>
    </form>`, {
    submit: (data) => {
      const values = { title: data.get('title'), type: data.get('type'), goal: data.get('goal') };
      if (!values.title.trim()) return;
      if (task) store.updateTask(task.id, values);
      else store.addTask(values);
      close();
      toast(task ? 'Saved' : 'Task added');
    },
  });
  body.querySelectorAll('input[name="type"]').forEach((radio) =>
    radio.addEventListener('change', () => {
      body.querySelector('#type-help').textContent = typeHelp[radio.value];
      body.querySelector('#goal-label').textContent = radio.value === 'daily' ? 'Target per day' : 'Goal';
      body.querySelector('input[name="goal"]').placeholder = radio.value === 'daily' ? '100' : '40';
    }));
  if (!task) setTimeout(() => body.querySelector('input[name="title"]').focus(), 250);
}

/* ---------- Log an amount ---------- */

export function amountSheet(task, onCelebrate) {
  const chips = [10, 33, 100, 1000].filter((n) => n <= Math.max(task.goal, 100));
  open(esc(task.title), `
    <p class="sheet-sub">Log several at once, e.g. after a full tasbih.</p>
    <div class="chips">${chips.map((n) => `<button class="chip" data-action="quick" data-n="${n}">+${fmt(n)}</button>`).join('')}</div>
    <form class="form inline" autocomplete="off">
      <input name="amount" type="number" inputmode="numeric" min="1" step="1" placeholder="Other amount" required>
      <button class="btn primary" type="submit">Add</button>
    </form>`, {
    quick: (el) => log(Number(el.dataset.n)),
    submit: (data) => log(Math.floor(Number(data.get('amount')))),
  });
  function log(n) {
    if (!(n > 0)) return;
    const reached = store.adjust(task.id, n);
    close();
    reached ? onCelebrate(task) : toast(`+${fmt(n)} logged`);
  }
}

/* ---------- Task detail & history ---------- */

export function detailSheet(task) {
  const days = lastNDays(14).reverse();
  const isDaily = task.type === 'daily';
  const summary = isDaily
    ? `<span>${icons.flame} ${stats.currentStreak(task)}-day streak</span><span>Best ${stats.bestStreak(task)}</span><span>${fmt(store.totalCount(task))} all time</span>`
    : `<span>${fmt(store.totalCount(task))} of ${fmt(task.goal)}</span><span>Since ${formatShort(task.createdAt)}</span>`;
  open(esc(task.title), `
    <div class="detail-summary">${summary}</div>
    <h3 class="sheet-section">Last 14 days <small>Tap a day to correct it</small></h3>
    <ul class="history">
      ${days.map((key) => {
        const n = store.countOn(task, key);
        const met = isDaily && n >= task.goal;
        return `<li><button data-action="day" data-key="${key}">
          <span>${key === dayKey() ? 'Today' : formatDayMonth(key)} <small>${formatShort(key)}</small></span>
          <span class="history-count ${met ? 'met' : ''}">${met ? icons.check : ''}${fmt(n)}${isDaily ? ` / ${fmt(task.goal)}` : ''}</span>
        </button></li>`;
      }).join('')}
    </ul>
    <div class="action-grid">
      <button class="btn" data-action="edit">${icons.edit} Edit</button>
      <button class="btn" data-action="reset">${icons.restart} ${isDaily ? 'Reset today' : 'Reset progress'}</button>
      <button class="btn" data-action="up">${icons.up} Move up</button>
      <button class="btn" data-action="down">${icons.down} Move down</button>
      <button class="btn danger block" data-action="delete">${icons.delete} Delete task</button>
    </div>`, {
    day: (el) => editDaySheet(task, el.dataset.key),
    edit: () => taskForm(task),
    up: () => { store.moveTask(task.id, -1); toast('Moved up'); },
    down: () => { store.moveTask(task.id, 1); toast('Moved down'); },
    reset: () => confirmSheet(
      isDaily ? 'Reset today\'s count?' : 'Reset all progress?',
      isDaily ? `Today's count for ${esc(task.title)} goes back to 0.` : `All logged history for ${esc(task.title)} will be cleared.`,
      'Reset', () => { store.resetProgress(task.id); toast('Reset'); }),
    delete: () => confirmSheet('Delete this task?', `${esc(task.title)} and all its history will be removed. This can't be undone.`,
      'Delete', () => { store.deleteTask(task.id); toast('Task deleted'); }),
  });
}

function editDaySheet(task, key) {
  open(esc(task.title), `
    <p class="sheet-sub">Count for ${key === dayKey() ? 'today' : formatDayMonth(key)} (${formatShort(key)})</p>
    <form class="form inline" autocomplete="off">
      <input name="count" type="number" inputmode="numeric" min="0" step="1" value="${store.countOn(task, key)}" required>
      <button class="btn primary" type="submit">Save</button>
    </form>
    <button class="btn block ghost" data-action="back">Back to history</button>`, {
    submit: (data) => { store.setCount(task.id, key, data.get('count')); detailSheet(store.getTask(task.id)); toast('Updated'); },
    back: () => detailSheet(task),
  });
}

export function confirmSheet(title, message, label, onConfirm) {
  open(title, `
    <p class="sheet-sub">${message}</p>
    <div class="action-grid">
      <button class="btn" data-action="close">Cancel</button>
      <button class="btn danger" data-action="yes">${label}</button>
    </div>`, {
    yes: () => { onConfirm(); close(); },
  });
}

/* ---------- Settings & backup ---------- */

async function shareOrDownload(filename, text, type) {
  const file = new File([text], filename, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function settingsSheet() {
  const stamp = formatShort(dayKey()).replace(/\//g, '-');
  const pref = getThemePref();
  const themeBtn = (value, label) =>
    `<button type="button" class="${pref === value ? 'on' : ''}" data-action="theme" data-theme="${value}" aria-pressed="${pref === value}">${label}</button>`;
  open('Settings', `
    <h3 class="sheet-section">Appearance</h3>
    <div class="segmented" role="group" aria-label="Appearance">
      ${themeBtn('system', 'System')}${themeBtn('light', 'Light')}${themeBtn('dark', 'Dark')}
    </div>
    <h3 class="sheet-section">Backup</h3>
    <p class="sheet-sub">Your data is stored privately on this phone only. Save a backup now and then (e.g. to Files, iCloud Drive or Google Drive) so you can restore it on a new phone.</p>
    <div class="action-grid">
      <button class="btn" data-action="backup">${icons.download} Back up</button>
      <button class="btn" data-action="restore">${icons.upload} Restore</button>
      <button class="btn block" data-action="csv">${icons.download} Export goals history (CSV)</button>
      ${hasQadha() ? `<button class="btn block" data-action="qcsv">${icons.download} Export qadha list (CSV)</button>` : ''}
    </div>
    <input type="file" id="restore-file" accept="application/json,.json" hidden>
    <h3 class="sheet-section">Install on your phone</h3>
    <p class="sheet-sub"><strong>iPhone:</strong> open this page in Safari, tap Share, then <em>Add to Home Screen</em>.<br>
    <strong>Android:</strong> in Chrome, tap ⋮ then <em>Add to Home screen</em> / <em>Install app</em>.</p>
    <h3 class="sheet-section">Clear data</h3>
    <div class="action-grid">
      ${hasQadha() ? `<button class="btn danger block" data-action="clearQadha">${icons.delete} Clear qadha list</button>` : ''}
      <button class="btn danger block" data-action="clearAll">${icons.delete} Delete everything</button>
    </div>
    <p class="sheet-sub small">To delete a single task, tap its name on the Today tab and choose <em>Delete task</em>.</p>
    <p class="about"><span lang="ar">وِرد</span> Wird v1.2.0</p>`, {
    theme: (el) => {
      setThemePref(el.dataset.theme);
      body.querySelectorAll('[data-action="theme"]').forEach((b) => {
        b.classList.toggle('on', b === el);
        b.setAttribute('aria-pressed', String(b === el));
      });
    },
    backup: () => shareOrDownload(`wird-backup-${stamp}.json`, store.exportJSON(), 'application/json'),
    csv: () => shareOrDownload(`wird-history-${stamp}.csv`, store.exportCSV(), 'text/csv'),
    qcsv: () => shareOrDownload(`wird-qadha-${stamp}.csv`, exportQadhaCSV(), 'text/csv'),
    clearQadha: () => confirmSheet('Clear the qadha list?', 'Every qadha salah, prayed or not, will be removed. Save a backup first if you might want it back.',
      'Clear list', () => { clearQadha(); toast('Qadha list cleared'); }),
    clearAll: () => confirmSheet('Delete everything?', 'All tasks, their history and the qadha list will be removed from this phone. This can\'t be undone.',
      'Delete everything', () => { store.clearAll(); toast('All data deleted'); }),
    restore: () => body.querySelector('#restore-file').click(),
  });
  body.querySelector('#restore-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    confirmSheet('Restore this backup?', 'Everything currently in the app will be replaced with the backup.', 'Restore', () => {
      try { toast(`Restored ${store.importJSON(text)} tasks`); }
      catch { toast('That file isn\'t a Wird backup'); }
    });
  });
}
