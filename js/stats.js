// Metrics derived from each task's per-day log.

import { dayKey, addDays, fromKey, daysBetween, lastNDays } from './dates.js';
import { countOn, totalCount } from './store.js';

const metOn = (task, key) => countOn(task, key) >= task.goal;

/** Earliest day with data, or the creation day. */
function firstDay(task) {
  const keys = Object.keys(task.log).sort();
  return keys.length && keys[0] < task.createdAt ? keys[0] : task.createdAt;
}

/** Consecutive days the daily goal was met, counting back from today (or yesterday if today isn't done yet). */
export function currentStreak(task) {
  let day = new Date();
  if (!metOn(task, dayKey(day))) day = addDays(day, -1);
  let streak = 0;
  while (metOn(task, dayKey(day))) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function bestStreak(task) {
  let best = 0;
  let run = 0;
  const today = dayKey();
  for (let day = fromKey(firstDay(task)); dayKey(day) <= today; day = addDays(day, 1)) {
    run = metOn(task, dayKey(day)) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function daysTracked(task) {
  return daysBetween(firstDay(task), dayKey()) + 1;
}

export function activeDays(task) {
  return Object.keys(task.log).length;
}

/** Share of tracked days on which a daily goal was met (0–100). */
export function completionRate(task) {
  const days = daysTracked(task);
  const met = Object.keys(task.log).filter((k) => metOn(task, k)).length;
  return days ? Math.round((met / days) * 100) : 0;
}

export function averagePerDay(task) {
  return Math.round(totalCount(task) / daysTracked(task));
}

export function sumOver(task, keys) {
  return keys.reduce((sum, k) => sum + countOn(task, k), 0);
}

/** For overall goals: the projected finish date at the current pace, as a Date, or null. */
export function projectedFinish(task) {
  const total = totalCount(task);
  if (total >= task.goal || !total) return null;
  const pace = total / daysTracked(task);
  return addDays(new Date(), Math.ceil((task.goal - total) / pace));
}

export function series(task, days) {
  return lastNDays(days).map((key) => ({ key, value: countOn(task, key) }));
}
