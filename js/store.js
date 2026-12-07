// All data lives in this browser's localStorage. Every task keeps a per-day
// log ({ "yyyy-MM-dd": count }), so history and insights come for free.

import { dayKey } from './dates.js';

const STORAGE_KEY = 'wird:v1';
const listeners = new Set();
let state = load();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.tasks)) return { qadha: [], ...parsed };
  } catch { /* fall through to a fresh state */ }
  return { version: 1, tasks: [], qadha: [] };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export const subscribe = (fn) => listeners.add(fn);
export const getState = () => state;
/** Saves after another module (e.g. qadha.js) has changed the state in place. */
export const commit = () => save();

export function clearAll() {
  state = { version: 1, tasks: [], qadha: [] };
  save();
}
export const getTasks = () => state.tasks;
export const getTask = (id) => state.tasks.find((t) => t.id === id);

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const cleanGoal = (goal) => Math.max(1, Math.floor(Number(goal) || 1));

export function addTask({ title, type, goal }) {
  state.tasks.push({
    id: newId(),
    title: title.trim(),
    type: type === 'goal' ? 'goal' : 'daily',
    goal: cleanGoal(goal),
    log: {},
    createdAt: dayKey(),
    completedAt: null,
  });
  save();
}

export function updateTask(id, { title, type, goal }) {
  const task = getTask(id);
  if (!task) return;
  task.title = title.trim();
  task.type = type === 'goal' ? 'goal' : 'daily';
  task.goal = cleanGoal(goal);
  syncCompletion(task);
  save();
}

export function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  save();
}

export function moveTask(id, direction) {
  const i = state.tasks.findIndex((t) => t.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= state.tasks.length) return;
  [state.tasks[i], state.tasks[j]] = [state.tasks[j], state.tasks[i]];
  save();
}

export const countOn = (task, key) => task.log[key] || 0;
export const todayCount = (task) => countOn(task, dayKey());
export const totalCount = (task) => Object.values(task.log).reduce((a, b) => a + b, 0);

/** The number shown on a card: today's count for daily tasks, the running total for goals. */
export const currentCount = (task) => (task.type === 'daily' ? todayCount(task) : totalCount(task));
export const isMet = (task) => currentCount(task) >= task.goal;

function syncCompletion(task) {
  if (task.type !== 'goal') return;
  if (totalCount(task) >= task.goal) task.completedAt ||= dayKey();
  else task.completedAt = null;
}

function setDay(task, key, value) {
  if (value > 0) task.log[key] = value;
  else delete task.log[key];
}

/** Adds (or with a negative amount, removes) from today's count. Returns true if this tipped the task over its goal. */
export function adjust(id, amount) {
  const task = getTask(id);
  if (!task || !amount) return false;
  const wasMet = isMet(task);
  const today = dayKey();

  if (amount > 0) {
    setDay(task, today, countOn(task, today) + amount);
  } else if (task.type === 'daily') {
    setDay(task, today, Math.max(0, countOn(task, today) + amount));
  } else {
    // Overall goals: take the amount off today first, then off the most recent earlier days.
    let remaining = -amount;
    const keys = Object.keys(task.log).sort().reverse();
    for (const key of keys) {
      const take = Math.min(remaining, task.log[key]);
      setDay(task, key, task.log[key] - take);
      remaining -= take;
      if (!remaining) break;
    }
  }
  syncCompletion(task);
  save();
  return !wasMet && isMet(task);
}

/** Sets the count for any day directly (used to correct history). */
export function setCount(id, key, value) {
  const task = getTask(id);
  if (!task) return;
  setDay(task, key, Math.max(0, Math.floor(Number(value) || 0)));
  syncCompletion(task);
  save();
}

export function resetProgress(id) {
  const task = getTask(id);
  if (!task) return;
  if (task.type === 'daily') delete task.log[dayKey()];
  else task.log = {};
  syncCompletion(task);
  save();
}

export function exportJSON() {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
}

export function exportCSV() {
  const rows = [['Task', 'Type', 'Goal', 'Date (dd/MM/yyyy)', 'Count']];
  for (const task of state.tasks) {
    for (const key of Object.keys(task.log).sort()) {
      const [y, m, d] = key.split('-');
      rows.push([task.title, task.type === 'daily' ? 'Daily' : 'Overall', task.goal, `${d}/${m}/${y}`, task.log[key]]);
    }
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

const isKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);

function cleanQadha(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((q) => q && isKey(q.date) && 'FZAME'.includes(q.prayer) && q.prayer.length === 1)
    .map((q) => ({
      id: typeof q.id === 'string' ? q.id : newId(),
      date: q.date,
      prayer: q.prayer,
      done: Boolean(q.done),
      doneOn: isKey(q.doneOn) ? q.doneOn : null,
      ...(q.prayer === 'E' ? { witr: Boolean(q.witr), witrOn: isKey(q.witrOn) ? q.witrOn : null } : {}),
    }));
}

/** Replaces all data with a backup. Throws if the file isn't a Wird backup. */
export function importJSON(text) {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.tasks)) throw new Error('Not a Wird backup file');
  const tasks = data.tasks
    .filter((t) => t && typeof t.title === 'string')
    .map((t) => ({
      id: typeof t.id === 'string' ? t.id : newId(),
      title: t.title,
      type: t.type === 'goal' ? 'goal' : 'daily',
      goal: cleanGoal(t.goal),
      log: Object.fromEntries(
        Object.entries(t.log || {}).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Number(v) > 0).map(([k, v]) => [k, Math.floor(Number(v))])
      ),
      createdAt: /^\d{4}-\d{2}-\d{2}$/.test(t.createdAt) ? t.createdAt : dayKey(),
      completedAt: t.completedAt || null,
    }));
  state = { version: 1, tasks, qadha: cleanQadha(data.qadha) };
  state.tasks.forEach(syncCompletion);
  save();
  return tasks.length;
}
