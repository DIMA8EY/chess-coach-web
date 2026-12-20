export const STUDY_PROGRESS_KEY = 'chess-trainer-study-progress-v1';
const intervals = [1, 3, 7, 14];

function read() {
  try { return JSON.parse(localStorage.getItem(STUDY_PROGRESS_KEY) || '{}'); } catch { return {}; }
}
function write(value) { localStorage.setItem(STUDY_PROGRESS_KEY, JSON.stringify(value)); }
function dueDate(days, now) { const date = new Date(now); date.setDate(date.getDate() + days); return date.toISOString(); }

export function recordStudyOutcome(item, correct, now = new Date()) {
  const all = read();
  const previous = all[item.id] || { id: item.id, attempts: 0, errors: 0, streak: 0, level: 0 };
  const streak = correct ? previous.streak + 1 : 0;
  const level = correct ? Math.min(streak, intervals.length) : 0;
  const entry = {
    ...previous, ...item, attempts: previous.attempts + 1, errors: previous.errors + (correct ? 0 : 1), streak, level,
    lastAttempt: new Date(now).toISOString(), nextReview: dueDate(correct ? intervals[Math.min(streak - 1, intervals.length - 1)] : 0, now)
  };
  all[item.id] = entry; write(all);
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('trainer:study-progress'));
  return entry;
}

export function getStudyProgress() { return Object.values(read()); }
export function getDueItems(now = new Date()) { return getStudyProgress().filter((item) => new Date(item.nextReview) <= now).sort((a, b) => a.nextReview.localeCompare(b.nextReview)); }
export function getProgressSummary() {
  const items = getStudyProgress();
  const attempts = items.reduce((sum, item) => sum + item.attempts, 0);
  const errors = items.reduce((sum, item) => sum + item.errors, 0);
  return { positions: items.length, attempts, errors, accuracy: attempts ? Math.round((attempts - errors) * 100 / attempts) : 0, due: getDueItems().length };
}
