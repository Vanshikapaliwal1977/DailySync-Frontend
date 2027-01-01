import { addDays, daysBetween, isSameDay, startOfDay, startOfMonth, startOfWeek } from './dates';
import { dueAsLocal } from './dates';
import { idOf, sameId } from './people';

export const authorId = (task) => String(idOf(task.createdBy) || '');

export const since = (tasks, from) => tasks.filter((t) => new Date(t.createdAt) >= from);
export const thisWeek = (tasks, now = new Date()) => since(tasks, startOfWeek(now));
export const byAuthor = (tasks, id) => tasks.filter((t) => sameId(t.createdBy, id));

/** How many of the given tasks each member has: "you" first, then most to least. */
function countByMember(members = [], tasks = [], userId) {
  const counts = new Map();
  tasks.forEach((t) => counts.set(authorId(t), (counts.get(authorId(t)) || 0) + 1));
  return members
    .map((m) => ({ member: m, count: counts.get(String(m._id)) || 0, you: sameId(m, userId) }))
    .sort((a, b) => (b.you - a.you) || b.count - a.count || a.member.name.localeCompare(b.member.name));
}

/** Updates each member posted this week. */
export const memberCounts = (members, tasks, userId) => countByMember(members, thisWeek(tasks), userId);

/** Tasks each member still has pending. */
export const pendingCounts = (members, tasks, userId) =>
  countByMember(members, tasks.filter((t) => t.status === 'Pending'), userId);

export const lastPosted = (tasks, id) =>
  byAuthor(tasks, id).reduce((acc, t) => (!acc || new Date(t.createdAt) > acc ? new Date(t.createdAt) : acc), null);

/** Consecutive weekdays (ending today or yesterday) with at least one update. */
export function dayStreak(tasks, now = new Date()) {
  const days = new Set(tasks.map((t) => startOfDay(t.createdAt).getTime()));
  let d = startOfDay(now);
  if (!days.has(d.getTime())) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 400; i += 1) {
    const wd = d.getDay();
    if (wd === 0 || wd === 6) {
      d = addDays(d, -1);
      continue;
    }
    if (!days.has(d.getTime())) break;
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

/** Share of finished updates completed on or before their due day. */
export function onTimeRate(tasks) {
  const done = tasks.filter((t) => t.status === 'Done' && t.dueDate);
  if (!done.length) return null;
  const ok = done.filter((t) => daysBetween(dueAsLocal(t.dueDate), t.updatedAt) <= 0).length;
  return Math.round((ok / done.length) * 100);
}

export const monthCount = (tasks, now = new Date()) => since(tasks, startOfMonth(now)).length;

/** Updates this month posted before 10 AM, out of all this month. */
export function earlyBird(tasks, now = new Date()) {
  const month = since(tasks, startOfMonth(now));
  return { early: month.filter((t) => new Date(t.createdAt).getHours() < 10).length, total: month.length };
}

export const postedToday = (tasks, id) => byAuthor(tasks, id).some((t) => isSameDay(t.createdAt, new Date()));
