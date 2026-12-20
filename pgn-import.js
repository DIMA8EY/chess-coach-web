import { Chess } from './vendor/chessjs/dist/esm/chess.js';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function normalizeInput(text) {
  return String(text || '')
    .replace(/^\uFEFF/, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .trim();
}

function looksLikeFen(value) {
  const board = value.split(/\s+/)[0] || '';
  return board.split('/').length === 8 && /^[prnbqkPRNBQK1-8/]+$/.test(board);
}

function stripPgnExtras(moveText) {
  let output = '';
  let braceDepth = 0;
  let variationDepth = 0;
  let lineComment = false;

  for (const character of moveText) {
    if (lineComment) {
      if (character === '\n') {
        lineComment = false;
        output += ' ';
      }
      continue;
    }
    if (braceDepth > 0) {
      if (character === '{') braceDepth += 1;
      else if (character === '}') braceDepth -= 1;
      continue;
    }
    if (variationDepth > 0) {
      if (character === '(') variationDepth += 1;
      else if (character === ')') variationDepth -= 1;
      continue;
    }
    if (character === ';') {
      lineComment = true;
      continue;
    }
    if (character === '{') {
      braceDepth = 1;
      continue;
    }
    if (character === '(') {
      variationDepth = 1;
      continue;
    }
    output += character;
  }

  return output
    .replace(/\$\d+/g, ' ')
    .replace(/\b0-0-0\b/g, 'O-O-O')
    .replace(/\b0-0\b/g, 'O-O')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizePgnForImport(text) {
  const value = normalizeInput(text);
  const headers = [];
  const moveLines = [];
  let readingHeaders = true;

  for (const line of value.split('\n')) {
    if (readingHeaders && /^\s*\[[A-Za-z0-9_]+\s+"/.test(line)) {
      headers.push(line.trim());
      continue;
    }
    if (readingHeaders && !line.trim()) continue;
    readingHeaders = false;
    moveLines.push(line);
  }

  const moves = stripPgnExtras(moveLines.join('\n'));
  return headers.length ? `${headers.join('\n')}\n\n${moves}` : moves;
}

export function parseChessImport(text) {
  const value = normalizeInput(text);
  if (!value) throw new Error('Вставь PGN или FEN.');

  if (looksLikeFen(value)) {
    const game = new Chess();
    game.load(value);
    return { game, moves: [], format: 'fen', cleaned: false };
  }

  const cleaned = sanitizePgnForImport(value);
  const attempts = cleaned === value ? [value] : [value, cleaned];
  let lastError = null;

  for (let index = 0; index < attempts.length; index += 1) {
    const game = new Chess();
    try {
      game.loadPgn(attempts[index], { strict: false });
      return {
        game,
        moves: game.history(),
        format: 'pgn',
        cleaned: index > 0
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Неизвестная ошибка PGN.');
}

export function createReviewTimeline(sourceGame) {
  const headers = typeof sourceGame.getHeaders === 'function' ? sourceGame.getHeaders() : {};
  const history = sourceGame.history({ verbose: true });
  const initialFen = history[0]?.before || headers.FEN || START_FEN;
  const board = new Chess(initialFen);
  const positions = [{ ply: 0, fen: board.fen(), move: null }];
  const moves = [];

  history.forEach((historicMove, index) => {
    const beforeFen = board.fen();
    const applied = board.move({
      from: historicMove.from,
      to: historicMove.to,
      promotion: historicMove.promotion || 'q'
    });
    if (!applied) throw new Error(`Не удалось восстановить ход ${index + 1}.`);
    const move = {
      ply: index + 1,
      san: applied.san,
      uci: `${applied.from}${applied.to}${applied.promotion || ''}`,
      from: applied.from,
      to: applied.to,
      color: applied.color,
      piece: applied.piece,
      captured: applied.captured || null,
      beforeFen,
      afterFen: board.fen()
    };
    moves.push(move);
    positions.push({ ply: index + 1, fen: board.fen(), move });
  });

  return { headers, initialFen, positions, moves };
}
