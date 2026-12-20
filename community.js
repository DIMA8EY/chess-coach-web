import { COMMUNITY_URL, COMMUNITY_KEY } from './community-config.js';
import { getProgressSummary } from './study-progress.js';

const SESSION_KEY = 'chess-coach-community-session-v1';
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(COMMUNITY_URL.replace(/\/$/, '')) && Boolean(COMMUNITY_KEY);
let session;
let refreshPromise;
let syncTimer;
let savedProfile = null;
const $ = selector => document.querySelector(selector);
function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function saveSession(value) {
  session = value;
  if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
  else localStorage.removeItem(SESSION_KEY);
}
function acceptSession(data) {
  if (!data.access_token || !data.refresh_token) return false;
  saveSession({ access_token: data.access_token, refresh_token: data.refresh_token,
    expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
    user: data.user });
  return true;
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
  if (!session) throw new Error('Войди в профиль.');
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
}
async function refreshList() {
  const list = $('#members-list'); list.replaceChildren();
  if (!session) { list.textContent = 'Войди, чтобы увидеть участников.'; return; }
  try {
    const rows = await request('/rest/v1/chess_profiles?select=display_name,positions,attempts,accuracy&visible=eq.true&order=attempts.desc', { token: await token() });
    if (!rows.length) { list.textContent = 'Пока никто не открыл свой профиль.'; return; }
    for (const row of rows) {
      const card = document.createElement('div'); card.className = 'study-queue__item';
      const body = document.createElement('div'); const name = document.createElement('strong'); const stats = document.createElement('span');
      name.textContent = row.display_name;
      stats.textContent = `Позиций: ${row.positions} · попыток: ${row.attempts} · точность: ${row.accuracy}%`;
      body.append(name, stats); card.append(body); list.append(card);
    }
  } catch (error) { list.textContent = error.message; }
}
async function renderProfile() {
  $('#members-login').hidden = Boolean(session);
  $('#members-profile').hidden = !session;
  if (session) {
    const profile = await ownProfile();
    savedProfile = profile || null;
    $('#profile-name').value = profile?.display_name || session.user.user_metadata?.display_name || '';
    $('#profile-visible').checked = profile?.visible || false;
    status('Ты вошёл. Видимость профиля можно изменить в любой момент.');
  }
  await refreshList();
}
export function initCommunity() {
  if (!configured) {
    $('#members-login').hidden = true; $('#members-profile').hidden = true;
    status('Общий список ещё не подключён к базе. Администратору нужно настроить Supabase.');
    $('#members-refresh').disabled = true;
    return;
  }
  session = readSession();
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('access_token') && hash.has('refresh_token')) {
    const access = hash.get('access_token');
    request('/auth/v1/user', { token: access }).then(user => {
      acceptSession({ access_token: access, refresh_token: hash.get('refresh_token'), expires_in: Number(hash.get('expires_in')), user });
      history.replaceState(null, '', location.pathname + location.search);
      return renderProfile();
    }).catch(error => status(error.message));
  } else renderProfile().catch(error => status(error.message));
  $('#members-login').addEventListener('submit', async event => {
    event.preventDefault();
    const register = event.submitter?.value === 'register';
    const email = $('#members-email').value.trim(); const password = $('#members-password').value;
    try {
      const name = register ? nameValue($('#members-name').value) : '';
      const data = await request(register ? '/auth/v1/signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname) : '/auth/v1/token?grant_type=password', {
        method: 'POST', body: register ? { email, password, data: { display_name: name } } : { email, password }
      });
      if (!acceptSession(data)) { status('Проверь почту и подтверди регистрацию, затем войди.'); return; }
      $('#members-password').value = '';
      if (register) await saveProfile(name, false);
      await renderProfile();
    } catch (error) { status(error.message); }
  });
  $('#members-profile').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const display_name = nameValue($('#profile-name').value);
      const visible = $('#profile-visible').checked;
      await saveProfile(display_name, visible);
      savedProfile = { display_name, visible };
      status('Профиль сохранён.'); await refreshList();
    }
    catch (error) { status(error.message); }
  });
  $('#members-logout').addEventListener('click', () => {
    clearTimeout(syncTimer);
    savedProfile = null;
    saveSession(null); status('Ты вышел.'); renderProfile().catch(error => status(error.message));
  });
  $('#members-refresh').addEventListener('click', refreshList);
  document.addEventListener('trainer:study-progress', () => {
    if (!session || !savedProfile?.visible) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => saveProfile(savedProfile.display_name, true).catch(error => status(error.message)), 1500);
  });
}
