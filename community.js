import { COMMUNITY_URL, COMMUNITY_KEY } from './community-config.js';
import { getProgressSummary } from './study-progress.js';

const SESSION_KEY = 'chess-coach-community-session-v1';
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(COMMUNITY_URL.replace(/\/$/, '')) && Boolean(COMMUNITY_KEY);
const $ = selector => document.querySelector(selector);
let session, refreshPromise, syncTimer, profile;
// A training score based on published study statistics, independent of chess playing ratings.
export function trainingRating({ attempts = 0, accuracy = 0 } = {}) {
  const count = Math.max(0, Number(attempts) || 0);
  const percent = Math.max(0, Math.min(100, Number(accuracy) || 0));
  return Math.round(1000 + 400 * (1 - Math.exp(-count / 50)) * (2 * percent / 100 - 1));
}
function saveSession(value) {
  session = value;
  if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
  else localStorage.removeItem(SESSION_KEY);
}
function acceptSession(data) {
  if (!data?.access_token || !data?.refresh_token) throw new Error('Не удалось создать профиль.');
  saveSession({ access_token: data.access_token, refresh_token: data.refresh_token,
    expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600), user: data.user });
}
async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
  const response = await fetch(COMMUNITY_URL.replace(/\/$/, '') + path, {
    method, headers: { apikey: COMMUNITY_KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const text = await response.text();
  let data; try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || 'Ошибка подключения к базе.');
  return data;
}
async function token() {
  if (!session) throw new Error('Сначала присоединись.');
  if (session.expires_at > Date.now() / 1000 + 60) return session.access_token;
  if (!refreshPromise) refreshPromise = request('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', body: { refresh_token: session.refresh_token }
  }).then(data => { acceptSession(data); return session.access_token; })
    .catch(error => { saveSession(null); throw error; }).finally(() => { refreshPromise = null; });
  return refreshPromise;
}
function status(message) { $('#members-status').textContent = message; }
function nameValue(value) {
  const name = value.trim();
  if (name.length < 2 || name.length > 24) throw new Error('Ник должен содержать от 2 до 24 символов.');
  return name;
}
async function ownProfile() {
  const jwt = await token();
  const rows = await request('/rest/v1/chess_profiles?select=display_name,visible&id=eq.' + encodeURIComponent(session.user.id), { token: jwt });
  return rows?.[0];
}
async function saveProfile(name, visible) {
  const jwt = await token();
  const summary = getProgressSummary();
  await request('/rest/v1/chess_profiles?on_conflict=id', {
    method: 'POST', token: jwt, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: { id: session.user.id, display_name: nameValue(name), visible,
      positions: summary.positions, attempts: summary.attempts, accuracy: summary.accuracy, updated_at: new Date().toISOString() }
  });
  profile = { display_name: name, visible };
}
async function refreshList() {
  const list = $('#members-list'); list.replaceChildren();
  if (!session) { list.textContent = 'Присоединись по нику, чтобы увидеть участников.'; return; }
  try {
    const rows = await request('/rest/v1/chess_profiles?select=display_name,positions,attempts,accuracy&visible=eq.true', { token: await token() });
    if (!rows.length) { list.textContent = 'Пока нет участников.'; return; }
    rows.sort((a, b) => trainingRating(b) - trainingRating(a) || b.attempts - a.attempts || a.display_name.localeCompare(b.display_name, 'ru'));
    for (const [index, row] of rows.entries()) {
      const card = document.createElement('div'); card.className = 'study-queue__item';
      const body = document.createElement('div'); const name = document.createElement('strong'); const stats = document.createElement('span');
      name.textContent = `#${index + 1} · ${row.display_name} · ${trainingRating(row)}`;
      stats.textContent = `Позиций: ${row.positions} · попыток: ${row.attempts} · точность: ${row.accuracy}%`;
      body.append(name, stats); card.append(body); list.append(card);
    }
  } catch (error) { list.textContent = error.message; }
}
async function renderProfile() {
  $('#members-login').hidden = Boolean(session);
  $('#members-profile').hidden = !session;
  if (session) {
    profile = await ownProfile();
    $('#profile-name').value = profile?.display_name || '';
    $('#profile-visible').checked = profile?.visible || false;
    status(profile ? 'Твой профиль сохранён в этом браузере.' : 'Укажи ник для своего профиля.');
  }
  await refreshList();
}
export function initCommunity() {
  if (!configured) { status('Список участников пока недоступен.'); return; }
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { session = null; }
  renderProfile().catch(error => status(error.message));
  $('#members-login').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.submitter; if (button) button.disabled = true;
    try {
      const name = nameValue($('#members-name').value);
      const data = await request('/auth/v1/signup', { method: 'POST', body: { data: { display_name: name } } });
      acceptSession(data);
      await saveProfile(name, true);
      await renderProfile();
    } catch (error) { status(error.message); }
    finally { if (button) button.disabled = false; }
  });
  $('#members-profile').addEventListener('submit', async event => {
    event.preventDefault();
    try { await saveProfile(nameValue($('#profile-name').value), $('#profile-visible').checked); status('Профиль сохранён.'); await refreshList(); }
    catch (error) { status(error.message); }
  });
  $('#members-logout').addEventListener('click', () => {
    clearTimeout(syncTimer); saveSession(null); profile = null;
    renderProfile().catch(error => status(error.message));
  });
  $('#members-refresh').addEventListener('click', refreshList);
  document.addEventListener('trainer:study-progress', () => {
    if (!session || !profile?.visible) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => saveProfile(profile.display_name, true).catch(error => status(error.message)), 1500);
  });
}
