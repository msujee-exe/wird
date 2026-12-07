// Sheets for the Qadha tab: add one day, paste a list, and per-day actions.

import { open, close, confirmSheet, showToast } from './sheets.js';
import * as qadha from './qadha.js';
import { formatShort, formatDayMonth } from './dates.js';
import { icons } from './icons.js';
import { esc, fmt } from './html.js';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');

function dateSelects() {
  const now = new Date();
  const years = Array.from({ length: now.getFullYear() - 1979 }, (_, i) => now.getFullYear() - i);
  const opts = (values, selected, label = (v) => v) =>
    values.map((v) => `<option value="${v}" ${v === selected ? 'selected' : ''}>${label(v)}</option>`).join('');
  return `
    <div class="date-row">
      <select name="day" aria-label="Day">${opts(Array.from({ length: 31 }, (_, i) => i + 1), now.getDate())}</select>
      <select name="month" aria-label="Month">${opts(Array.from({ length: 12 }, (_, i) => i + 1), now.getMonth() + 1, (m) => MONTH_NAMES[m - 1])}</select>
      <select name="year" aria-label="Year">${opts(years, now.getFullYear())}</select>
    </div>`;
}

export function addQadhaSheet(mode = 'day') {
  const tabs = `
    <div class="segmented" role="tablist">
      <button data-action="mode" data-mode="day" class="${mode === 'day' ? 'on' : ''}">One day</button>
      <button data-action="mode" data-mode="paste" class="${mode === 'paste' ? 'on' : ''}">Paste a list</button>
    </div>`;

  if (mode === 'paste') {
    open('Add qadha', `${tabs}
      <form class="form" autocomplete="off">
        <p class="help">One date per line, then the salahs missed that day (F, Z, A, M, E or the full names). A year on its own line applies to the dates under it. Witr is added with every Esha.</p>
        <textarea name="list" rows="9" placeholder="2019&#10;22 Feb, Friday&#10;E&#10;&#10;23 Feb&#10;A&#10;M&#10;E"></textarea>
        <p class="preview" id="preview"></p>
        <button class="btn primary block" type="submit" disabled>Add to list</button>
      </form>`, {
      mode: (el) => addQadhaSheet(el.dataset.mode),
      submit: (data) => {
        const { items } = qadha.parseList(data.get('list'));
        const added = qadha.addEntries(items);
        close();
        showToast(added ? `Added ${fmt(added)} salah${added === 1 ? '' : 's'} (plus witr with each Esha)` : 'Nothing new to add');
      },
    });
    const area = document.querySelector('#sheet textarea');
    const preview = document.querySelector('#preview');
    const submit = document.querySelector('#sheet button[type="submit"]');
    area.addEventListener('input', () => {
      const { items, days, issues } = qadha.parseList(area.value);
      const witr = items.filter((i) => i.prayer === 'E').length;
      submit.disabled = !items.length;
      preview.innerHTML = !area.value.trim() ? '' : `
        <strong>${fmt(items.length)} fardh${witr ? ` + ${fmt(witr)} witr` : ''}</strong> across ${fmt(days)} day${days === 1 ? '' : 's'}
        ${issues.length ? `<span class="issues">${issues.slice(0, 6).map((i) => `<span>${esc(i)}</span>`).join('')}${issues.length > 6 ? `<span>…and ${issues.length - 6} more</span>` : ''}</span>` : ''}`;
    });
    return;
  }

  open('Add qadha', `${tabs}
    <form class="form" autocomplete="off">
      <div class="field"><span>Date</span>${dateSelects()}</div>
      <div class="field">
        <span>Salahs missed</span>
        <div class="prayer-picks">
          ${qadha.PRAYERS.map((p) => `<label><input type="checkbox" name="prayer" value="${p.key}" checked><span>${p.name}${p.key === 'E' ? ' + Witr' : ''}</span></label>`).join('')}
        </div>
      </div>
      <button class="btn primary block" type="submit">Add</button>
    </form>`, {
    mode: (el) => addQadhaSheet(el.dataset.mode),
    submit: (data) => {
      const y = Number(data.get('year'));
      const m = Number(data.get('month'));
      const d = Number(data.get('day'));
      const dt = new Date(y, m - 1, d);
      if (dt.getMonth() !== m - 1) return showToast(`${MONTH_NAMES[m - 1]} ${y} doesn't have ${d} days`);
      const prayers = data.getAll('prayer');
      if (!prayers.length) return showToast('Pick at least one salah');
      const date = `${y}-${pad(m)}-${pad(d)}`;
      const added = qadha.addEntries(prayers.map((prayer) => ({ date, prayer })));
      close();
      showToast(added ? `Added ${added} for ${formatShort(date)}` : 'Those are already on the list');
    },
  });
}

export function qadhaDaySheet(date) {
  const day = qadha.days().find((d) => d.date === date);
  if (!day) return false;
  const complete = qadha.dayComplete(day);
  open(`${formatDayMonth(date)} ${date.slice(0, 4)}`, `
    <p class="sheet-sub">${formatShort(date)}</p>
    <ul class="history">
      ${qadha.PRAYERS.filter((p) => day.entries[p.key]).map((p) => {
        const e = day.entries[p.key];
        return `<li><div class="history-row"><span>${p.name}${p.key === 'E' ? ' + Witr' : ''}
          <small>${qadha.isComplete(e) ? 'Prayed' : `${qadha.unitsOwed(e) - qadha.unitsDone(e)} to pray`}</small></span>
          <button class="icon-btn" data-action="remove" data-id="${e.id}" aria-label="Remove ${p.name}">${icons.delete}</button></div></li>`;
      }).join('')}
    </ul>
    <div class="action-grid">
      <button class="btn block" data-action="all">${icons.check} ${complete ? 'Mark day as not prayed' : 'Mark whole day as prayed'}</button>
      <button class="btn danger block" data-action="delete">${icons.delete} Remove this day</button>
    </div>`, {
    all: () => { qadha.setDayDone(date, !complete); close(); showToast(complete ? 'Unmarked' : 'MashaAllah, day complete'); },
    remove: (el) => { qadha.deleteEntry(el.dataset.id); if (!qadhaDaySheet(date)) close(); },
    delete: () => confirmSheet('Remove this day?', `All qadha for ${formatShort(date)} will be taken off the list.`, 'Remove',
      () => { qadha.deleteDay(date); showToast('Day removed'); }),
  });
  return true;
}

