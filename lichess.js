export const LICHESS_SETTINGS_KEY = 'chess-trainer-lichess-settings-v2';
export function speedLabel(speed) {
  return ({ bullet: 'Пуля', blitz: 'Блиц', rapid: 'Рапид', classical: 'Классическая', ultrabullet: 'Ультрапуля', correspondence: 'Переписка' })[speed] || speed || '—';
}
const DB_NAME = 'chess-trainer-lichess';
const STORE = 'games';

function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } }
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
export function loadLichessSettings() { return load(LICHESS_SETTINGS_KEY, { username: '', perf: 'any', color: 'any' }); }
export function saveLichessSettings(settings) { save(LICHESS_SETTINGS_KEY, settings); }
export function parseLichessNdjson(text) { return String(text || '').split('\n').filter(Boolean).map((line) => JSON.parse(line)).filter((game) => game?.id && game?.status !== 'started'); }

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { const store = request.result.createObjectStore(STORE, { keyPath: 'id' }); store.createIndex('createdAt', 'createdAt'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLichessGames(games, username) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite'); let added = 0;
    games.forEach((game) => {
      const request = transaction.objectStore(STORE).get(game.id);
      request.onsuccess = () => { if (!request.result) { transaction.objectStore(STORE).put({ ...game, owner: username }); added += 1; } };
    });
    transaction.oncomplete = () => { db.close(); resolve(added); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}

export async function listLichessGames(username) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll();
    request.onsuccess = () => { db.close(); resolve(request.result.filter((game) => !username || game.owner?.toLowerCase() === username.toLowerCase()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

export function gameForUser(game, username) {
  const white = game.players?.white?.user?.name || game.players?.white?.name || 'Белые';
  const black = game.players?.black?.user?.name || game.players?.black?.name || 'Чёрные';
  const userIsWhite = white.toLowerCase() === String(username).toLowerCase();
  const result = game.winner ? (game.winner === 'white' ? '1–0' : '0–1') : '½–½';
  return { id: game.id, white, black, result, color: userIsWhite ? 'white' : 'black', speed: speedLabel(game.speed || game.perf), date: game.createdAt ? new Date(game.createdAt).toLocaleDateString('ru-RU') : '—', pgn: game.pgn || '' };
}
