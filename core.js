import { Chess } from './vendor/chessjs/dist/esm/chess.js';
import { createReviewTimeline, parseChessImport } from './pgn-import.js';
import { validateCourses } from './course-tree.js';
import { recordStudyOutcome } from './study-progress.js';
import { tacticPositions } from './tactics.js';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LESSONS = window.ChessTrainerLessons || {};
const COURSE_VALIDATION = validateCourses(LESSONS.courses, Chess);
if (!COURSE_VALIDATION.valid) console.error('Учебные курсы не прошли проверку:', COURSE_VALIDATION.errors);

class StockfishClient {
  constructor() {
    this.worker = new Worker('./vendor/stockfish/bin/stockfish-19-lite-single.js');
    this.current = null;
    this.queue = Promise.resolve();
    this.readyPromise = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });
    this.worker.addEventListener('message', (event) => this.onMessage(String(event.data || '')));
    this.worker.addEventListener('error', (event) => {
      this.rejectReady(new Error(event.message || 'Stockfish не загрузился.'));
      document.dispatchEvent(new CustomEvent('trainer:error', { detail: { message: 'Не удалось запустить Stockfish.' } }));
    });
    this.worker.postMessage('uci');
  }

  onMessage(line) {
    if (line === 'uciok') {
      this.worker.postMessage('setoption name Hash value 32');
      this.worker.postMessage('isready');
      return;
    }
    if (line === 'readyok' && this.resolveReady) {
      this.resolveReady();
      this.resolveReady = null;
      document.dispatchEvent(new CustomEvent('trainer:ready'));
      return;
    }
    if (!this.current) return;
    if (line.startsWith('info ') && line.includes(' score ') && line.includes(' pv ')) {
      const depth = Number(line.match(/\bdepth (\d+)/)?.[1] || 0);
      const cpMatch = line.match(/\bscore cp (-?\d+)/);
      const mateMatch = line.match(/\bscore mate (-?\d+)/);
      const pv = line.match(/\bpv (.+)$/)?.[1]?.trim().split(/\s+/) || [];
      if (depth >= (this.current.info?.depth || -1)) {
        this.current.info = {
          depth,
          cp: cpMatch ? Number(cpMatch[1]) : null,
          mate: mateMatch ? Number(mateMatch[1]) : null,
          pv
        };
      }
      return;
    }
    if (line.startsWith('bestmove ')) {
      const bestmove = line.split(/\s+/)[1];
      const task = this.current;
      this.current = null;
      clearTimeout(task.timer);
      task.resolve({ bestmove, ...(task.info || { depth: 0, cp: 0, mate: null, pv: [] }) });
    }
  }

  analyze(fen, options = {}) {
    const job = () => this.run(fen, options);
    const result = this.queue.then(job, job);
    this.queue = result.catch(() => {});
    return result;
  }

  async run(fen, { depth = 12, elo = null, movetime = null } = {}) {
    await this.readyPromise;
    if (elo == null) {
      this.worker.postMessage('setoption name UCI_LimitStrength value false');
      this.worker.postMessage('setoption name Skill Level value 20');
    } else {
      const boundedElo = Math.max(1320, Math.min(2400, elo));
      const skill = Math.max(0, Math.min(20, Math.round((elo - 800) / 80)));
      this.worker.postMessage(`setoption name Skill Level value ${skill}`);
      this.worker.postMessage(`setoption name UCI_Elo value ${boundedElo}`);
      this.worker.postMessage(`setoption name UCI_LimitStrength value ${elo >= 1320 ? 'true' : 'false'}`);
    }
    this.worker.postMessage(`position fen ${fen}`);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.worker.postMessage('stop');
        if (this.current) this.current = null;
        reject(new Error('Stockfish не успел завершить анализ.'));
      }, 20000);
      this.current = { resolve, reject, info: null, timer };
      this.worker.postMessage(movetime ? `go movetime ${movetime}` : `go depth ${depth}`);
    });
  }
}

const engine = new StockfishClient();
let game = new Chess();
let mode = 'free';
let strength = 1600;
let playerSide = 'white';
let lastContext = null;
let lessonIndex = 0;
let currentLesson = null;
let gambitBranch = null;
let gambitPlan = [];
let gambitPly = 0;
let activeCourse = null;
let activeCourseNodeId = null;
let courseTrainingMode = 'study';
let courseDeviation = null;
let courseResponse = null;
let studyFrames = [];
let redoStack = [];
let moveSerial = 0;
let reviewSession = null;
let reviewPractice = null;
let reviewAnalysisToken = 0;
let combinationLesson = null;
let combinationPly = 0;
let combinationMode = 'watch';
let combinationMistakes = 0;
const tactics = tacticPositions();
let tacticIndex = 0;
let tacticSolved = false;
let activeTactics = tactics;

const gamePositions = LESSONS.gameLessons?.[0]?.positions || [];

function dispatchPosition(move = null, extra = {}) {
  document.dispatchEvent(new CustomEvent('trainer:position', {
    detail: {
      fen: game.fen(),
      san: move?.san || null,
      from: move?.from || null,
      to: move?.to || null,
      ...extra
    }
  }));
}

function parseUci(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' };
}

function combinationPayload(lastMove = null) {
  if (!combinationLesson) return null;
  return {
    combination: true,
    fen: game.fen(),
    index: combinationPly,
    total: combinationLesson.moves.length,
    mode: combinationMode,
    mistakes: combinationMistakes,
    move: lastMove,
    lesson: combinationLesson,
    canBack: combinationPly > 0,
    canForward: combinationPly < combinationLesson.moves.length
  };
}

function rebuildCombination(index) {
  game = new Chess(combinationLesson.initialFen);
  let lastMove = null;
  for (let ply = 0; ply < index; ply += 1) lastMove = game.move(parseUci(combinationLesson.moves[ply].uci));
  combinationPly = index;
  return combinationPayload(lastMove);
}

function moveToUci(move) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

function sanForUci(fen, uci) {
  if (!uci || uci === '(none)' || uci === '0000') return '—';
  try {
    return new Chess(fen).move(parseUci(uci))?.san || uci;
  } catch {
    return uci;
  }
}

function pvToSan(fen, pv = [], maxPlies = 8) {
  const board = new Chess(fen);
  const sans = [];
  for (const uci of pv.slice(0, maxPlies)) {
    try {
      const move = board.move(parseUci(uci));
      if (!move) break;
      sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans.join(' ');
}

function whiteScore(result, fen) {
  let score;
  if (result.mate != null) score = Math.sign(result.mate || 1) * (100000 - Math.min(99, Math.abs(result.mate)) * 500);
  else score = result.cp || 0;
  return fen.split(/\s+/)[1] === 'w' ? score : -score;
}

function qualityFor(lossCp) {
  return (LESSONS.qualityBands || []).find((band) => lossCp <= band.maxCentipawnLoss) || {
    id: 'blunder', label: 'Грубая ошибка'
  };
}

function explainGeneric(context, quality, bestSan, afterAnalysis) {
  if (quality.id === 'best') return `Точный ход: ты сохранил оценку позиции и решил её главную задачу.`;
  if (quality.id === 'good') return `Хороший практический выбор. ${bestSan !== '—' ? `Stockfish немного предпочитает ${bestSan}.` : ''}`;
  const move = context.move;
  const bestReply = sanForUci(context.afterFen, afterAnalysis.bestmove);
  const fullmove = Number(context.beforeFen.split(/\s+/)[5] || 1);
  const before = new Chess(context.beforeFen);
  if (before.inCheck()) {
    return `Король находился под шахом. Ход легален, но ${bestSan} лучше нейтрализует атаку и уменьшает контригру.`;
  }
  if (move.piece === 'q' && fullmove <= 8) {
    return `Ранний повторный ход ферзём тратит темп. ${bestSan} развивает позицию быстрее и не даёт сопернику нападать на ферзя.`;
  }
  if (move.piece === 'p' && ['f', 'g', 'h'].includes(move.from[0]) && fullmove <= 25) {
    return `Пешечный ход возле короля оставляет поля, которые нельзя вернуть назад. После ${bestReply} соперник получает инициативу; надёжнее ${bestSan}.`;
  }
  if (move.piece === 'p' && ['c', 'd', 'e', 'f'].includes(move.from[0])) {
    return `Центральное решение оказалось неточным: после ${bestReply} соперник перехватывает инициативу. Сравни идею хода с ${bestSan}.`;
  }
  try {
    const replyBoard = new Chess(context.afterFen);
    const reply = replyBoard.move(parseUci(afterAnalysis.bestmove));
    if (reply?.captured) {
      return `Ход допускает конкретное взятие ${reply.san}. Перед ходом проверь все шахи, взятия и угрозы соперника; лучше было ${bestSan}.`;
    }
  } catch {}
  return `После ${context.san} сильнейший ответ — ${bestReply}. Оценка заметно ухудшается; практичнее ${bestSan}.`;
}

function lessonFeedback(context, quality, bestSan) {
  const lesson = context.lesson;
  if (!lesson) return null;
  const uci = context.uci;
  if (lesson.bestMoves?.includes(uci)) {
    return { title: 'Точно!', explanation: lesson.success || `Именно ${context.san} решает задачу позиции.` };
  }
  if (lesson.acceptableMoves?.includes(uci)) {
    return { title: 'Играбельный ход', explanation: `${LESSONS.feedbackPolicy?.acceptableMoveMessage || 'Ход вполне возможен.'} Точнее всего ${bestSan}.` };
  }
  return {
    title: quality.label || 'Разберём ошибку',
    explanation: lesson.explanation || lesson.retry || `Ход принят, но точнее было ${bestSan}.`
  };
}

function clearReview() {
  reviewAnalysisToken += 1;
  reviewSession = null;
  reviewPractice = null;
}

function detectPlayerColor(headers = {}) {
  const white = String(headers.White || '').toLowerCase();
  const black = String(headers.Black || '').toLowerCase();
  if (white.includes('dima8ey')) return 'w';
  if (black.includes('dima8ey')) return 'b';
  return 'w';
}

function reviewPayload() {
  if (!reviewSession) return null;
  const position = reviewSession.positions[reviewSession.index];
  return {
    review: true,
    fen: position.fen,
    index: reviewSession.index,
    total: reviewSession.moves.length,
    move: position.move,
    analysis: reviewSession.analyses.get(reviewSession.index) || null,
    canBack: reviewSession.index > 0,
    canForward: reviewSession.index < reviewSession.moves.length
  };
}

function setReviewIndex(index) {
  if (!reviewSession) return null;
  reviewSession.index = Math.max(0, Math.min(reviewSession.moves.length, Number(index) || 0));
  const position = reviewSession.positions[reviewSession.index];
  game = new Chess(position.fen);
  lastContext = null;
  return reviewPayload();
}

function contextForReviewMove(move) {
  const board = new Chess(move.beforeFen);
  const applied = board.move(parseUci(move.uci));
  return {
    serial: `review-${move.ply}`,
    beforeFen: move.beforeFen,
    afterFen: move.afterFen,
    mover: move.color,
    san: move.san,
    uci: move.uci,
    move: applied || move,
    lesson: null
  };
}

async function analyzeContext(context, { depth = 12, scheduleReply = false, source = 'live' } = {}) {
  const before = await engine.analyze(context.beforeFen, { depth });
  const after = await engine.analyze(context.afterFen, { depth });
  const beforeWhite = whiteScore(before, context.beforeFen);
  const afterWhite = whiteScore(after, context.afterFen);
  const lossCp = Math.max(0, context.mover === 'w' ? beforeWhite - afterWhite : afterWhite - beforeWhite);
  const quality = qualityFor(lossCp);
  const bestSan = sanForUci(context.beforeFen, before.bestmove);
  const prepared = lessonFeedback(context, quality, bestSan);
  const preparedBestSan = context.lesson?.san || context.lesson?.bestSan ||
    (context.lesson?.bestMoves?.[0] ? sanForUci(context.beforeFen, context.lesson.bestMoves[0]) : null);
  const followsLesson = Boolean(context.lesson?.bestMoves?.includes(context.uci));
  const analysis = {
    serial: context.serial,
    source,
    title: prepared?.title || quality.label,
    qualityId: quality.id,
    explanation: prepared?.explanation || explainGeneric(context, quality, bestSan, after),
    played: context.san,
    best: preparedBestSan || bestSan,
    bestUci: before.bestmove,
    loss: followsLesson ? 'по плану' : (lossCp >= 95000 ? 'мат' : `${(lossCp / 100).toFixed(2)} пешки`),
    lossCp,
    line: pvToSan(context.beforeFen, before.pv),
    score: Math.max(-99, Math.min(99, afterWhite / 100))
  };
  if (scheduleReply) scheduleAutomaticReply();
  return analysis;
}

async function playAutomaticMove() {
  if (game.isGameOver()) return;
  let uci = null;
  if (mode === 'gambit' && gambitPlan[gambitPly]?.color === game.turn()) {
    uci = gambitPlan[gambitPly].uci;
    gambitPly += 1;
  }
  if (mode === 'course' && courseResponse?.uci) uci = courseResponse.uci;
  if (!uci) {
    const result = await engine.analyze(game.fen(), { elo: strength, movetime: Math.max(120, Math.round(strength / 4)) });
    uci = result.bestmove;
  }
  if (!uci || uci === '(none)' || uci === '0000') return;
  const move = game.move(parseUci(uci));
  if (!move) return;
  redoStack = [];
  if (mode === 'course') { activeCourseNodeId = courseResponse?.next || null; courseResponse = null; }
  moveSerial += 1;
  dispatchPosition(move, { automatic: true, gameOver: game.isGameOver() });
}

function scheduleAutomaticReply() {
  if (mode === 'engine') {
    const engineColor = playerSide === 'white' ? 'b' : 'w';
    if (game.turn() === engineColor && !game.isGameOver()) setTimeout(() => playAutomaticMove().catch(reportEngineError), 450);
  } else if (mode === 'gambit' && game.turn() === 'b' && !game.isGameOver()) {
    setTimeout(() => playAutomaticMove().catch(reportEngineError), 450);
  } else if (mode === 'course' && game.turn() !== (activeCourse?.studentSide === 'black' ? 'b' : 'w') && courseResponse?.uci && !game.isGameOver()) {
    setTimeout(() => playAutomaticMove().catch(reportEngineError), 450);
  }
}

function reportEngineError(error) {
  document.dispatchEvent(new CustomEvent('trainer:error', { detail: { message: error?.message || 'Ошибка движка.' } }));
}

function buildGambitPlan(branch) {
  const board = new Chess();
  return (branch?.moves || []).map((san) => {
    const color = board.turn();
    const move = board.move(san);
    return { color, uci: moveToUci(move), san: move.san };
  });
}

function dynamicGambitLesson() {
  const step = gambitPlan[gambitPly];
  if (!step || step.color !== game.turn()) return null;
  return {
    title: gambitBranch?.name || 'Королевский гамбит',
    bestMoves: [step.uci],
    san: step.san,
    success: `Верно: ${step.san}. ${gambitBranch?.idea || 'Продолжай быстро развивать фигуры.'}`,
    retry: `Ищи ход ${step.san}. ${gambitBranch?.idea || ''}`,
    explanation: `Твой ход легален, но в выбранной схеме точнее ${step.san}. ${gambitBranch?.warning || gambitBranch?.idea || ''}`
  };
}

function activeCourseNode() {
  return activeCourse?.tree?.nodes?.find((node) => node.id === activeCourseNodeId) || null;
}

function chooseCourseResponse(node) {
  const responses = node?.responses || [];
  if (!responses.length) return null;
  return courseTrainingMode === 'check' && responses.length > 1 ? responses[Math.floor(Math.random() * responses.length)] : responses[0];
}

function courseLesson(node) {
  return {
    title: activeCourse?.title || 'Учебный курс', bestMoves: [node.move, ...(node.alternatives || [])], san: node.move,
    success: node.comment, retry: node.hint, explanation: node.mistake
  };
}

function runCourseStudy() {
  if (mode !== 'course-study') return;
  const node = activeCourseNode();
  if (!node) { document.dispatchEvent(new CustomEvent('trainer:course-complete', { detail: { course: activeCourse } })); return; }
  const learnerMove = game.move(parseUci(node.move));
  if (!learnerMove) throw new Error(`Курс содержит нелегальный ход ${node.move}.`);
  redoStack = [];
  dispatchPosition(learnerMove, { automatic: true, prompt: node.comment, title: activeCourse.title });
  const response = node.responses?.[0];
  if (response?.uci) {
    const reply = game.move(parseUci(response.uci));
    if (!reply) throw new Error(`Курс содержит нелегальный ответ ${response.uci}.`);
    activeCourseNodeId = response.next || null;
    redoStack = [];
    dispatchPosition(reply, { automatic: true, prompt: node.comment, title: activeCourse.title });
  } else activeCourseNodeId = null;
  setTimeout(runCourseStudy, 850);
}

function buildStudyFrames(course, startId) {
  const nodes = new Map(course.tree.nodes.map(node => [node.id, node]));
  const first = nodes.get(startId);
  const board = new Chess(first.fen);
  const frames = [{ fen: board.fen(), title: 'Начальная позиция', explanation: course.summary || 'Посмотри на позицию и попробуй определить план.' }];
  const seen = new Set();
  let node = first;
  while (node && !seen.has(node.id)) {
    seen.add(node.id);
    const number = board.moveNumber();
    const color = board.turn() === 'w' ? 'Белые' : 'Чёрные';
    const move = board.move(parseUci(node.move));
    if (!move) break;
    frames.push({ fen: board.fen(), from: move.from, to: move.to, san: move.san,
      title: `${number}. ${color}: ${move.san}`, explanation: node.comment || node.hint || 'Оцени, что изменилось после хода.' });
    const response = node.responses?.[0];
    if (!response) break;
    const replyNumber = board.moveNumber();
    const replyColor = board.turn() === 'w' ? 'Белые' : 'Чёрные';
    const reply = board.move(parseUci(response.uci));
    if (!reply) break;
    node = nodes.get(response.next);
    frames.push({ fen: board.fen(), from: reply.from, to: reply.to, san: reply.san,
      title: `${replyNumber}. ${replyColor}: ${reply.san}`, explanation: node?.hint ? `Ответ соперника. Следующая задача — ${node.hint.charAt(0).toLowerCase() + node.hint.slice(1)}` : 'Ответ соперника. Линия завершена.' });
  }
  return frames;
}

function loadLesson(index) {
  if (!gamePositions.length) return null;
  lessonIndex = (Number(index) + gamePositions.length) % gamePositions.length;
  currentLesson = gamePositions[lessonIndex];
  game = new Chess(currentLesson.fen);
  lastContext = null;
  dispatchPosition(null, { reset: true, lessonIndex, prompt: currentLesson.prompt, title: `Ход ${currentLesson.moveNumber}` });
  return { fen: game.fen(), index: lessonIndex, lesson: currentLesson };
}

const TrainerCore = {
  startTactic(index = 0, theme = 'all') {
    activeTactics = theme === 'all' ? tactics : tactics.filter(task => task.theme === theme);
    if (!activeTactics.length) return null;
    tacticIndex = ((index % activeTactics.length) + activeTactics.length) % activeTactics.length;
    tacticSolved = false;
    clearReview(); mode = 'tactic'; game = new Chess(activeTactics[tacticIndex].fen);
    dispatchPosition(null, { reset: true });
    const task = activeTactics[tacticIndex];
    return { fen: game.fen(), title: task.title, theme: task.theme, index: tacticIndex, total: activeTactics.length, side: game.turn() === 'w' ? 'white' : 'black' };
  },
  tacticHint() {
    if (mode !== 'tactic') return null;
    const task = activeTactics[tacticIndex];
    return { solution: task.solution, san: task.san, explanation: task.explanation };
  },
  endTactic() {
    if (mode !== 'tactic') return null;
    return this.setMode('free');
  },
  startCombination(lessonId, lessonMode = 'watch') {
    const lessons = LESSONS.combinationLessons || [];
    combinationLesson = lessons.find((lesson) => lesson.id === lessonId) || lessons[0] || null;
    if (!combinationLesson) return null;
    clearReview();
    mode = 'combination';
    combinationMode = lessonMode;
    combinationMistakes = 0;
    combinationPly = 0;
    game = new Chess(combinationLesson.initialFen);
    currentLesson = null;
    lastContext = null;
    return combinationPayload();
  },

  combinationAdvance() {
    if (!combinationLesson || combinationPly >= combinationLesson.moves.length) return combinationPayload();
    const step = combinationLesson.moves[combinationPly];
    const move = game.move(parseUci(step.uci));
    if (!move) throw new Error('Данные комбинации содержат нелегальный ход.');
    combinationPly += 1;
    return { ...combinationPayload(move), step };
  },

  combinationBack() {
    if (!combinationLesson) return null;
    return rebuildCombination(Math.max(0, combinationPly - 1));
  },

  combinationRestart() {
    if (!combinationLesson) return null;
    combinationMistakes = 0;
    return rebuildCombination(0);
  },

  legalMovesFrom(square) {
    try {
      return game.moves({ square, verbose: true }).map((move) => move.to);
    } catch {
      return [];
    }
  },

  pieceAt(square) {
    return game.get(square) || null;
  },

  checkSquare() {
    if (!game.inCheck()) return null;
    const king = game.findPiece({ type: 'k', color: game.turn() });
    return king[0] || null;
  },

  tryMove(from, to, promotion = 'q') {
    if (mode === 'tactic') {
      const task = activeTactics[tacticIndex];
      if (tacticSolved) return { ok: false, message: 'Повтори задачу или перейди к следующей.' };
      const candidate = new Chess(game.fen());
      let move;
      try { move = candidate.move({ from, to, promotion }); } catch { return { ok: false, message: 'Этот ход нарушает правила.' }; }
      const king = candidate.findPiece({ type: 'k', color: candidate.turn() })[0];
      const rookSquare = task.fen.split(' ')[1] === 'w' ? 'e1' : 'e8';
      const discoveredCheck = task.theme === 'Открытый шах' && king &&
        candidate.attackers(king, task.fen.split(' ')[1]).includes(rookSquare);
      if (!move || (from + to + (move.promotion || '') !== task.solution && !(task.theme === 'Мат в 1' && candidate.isCheckmate()) && !discoveredCheck)) {
        return { ok: false, message: 'Попробуй ещё раз. Проверь шахи, взятия и угрозы.' };
      }
      game = candidate; tacticSolved = true;
      const explanation = from + to + (move.promotion || '') === task.solution ? task.explanation :
        task.theme === 'Мат в 1' ? 'Король под шахом и не имеет легального ответа.' : 'Слон освободил линию ладьи, и она объявила шах.';
      return { ok: true, san: move.san, fen: game.fen(), uci: from + to + (move.promotion || ''), tactic: true, explanation };
    }
    if (mode === 'combination' && combinationLesson) {
      const expected = combinationLesson.moves[combinationPly];
      const uci = `${from}${to}`;
      if (!expected || uci !== expected.uci) {
        combinationMistakes += 1;
        const hint = combinationMode === 'repeat' && combinationMistakes >= 2 ? ` Подсказка: обрати внимание на фигуру с поля ${expected?.uci.slice(0, 2) || '—'}.` : '';
        return { ok: false, message: `Комбинация пока не продолжается: ${expected?.note || 'найди идею позиции.'}${hint}`, combination: combinationPayload() };
      }
      const move = game.move(parseUci(uci));
      if (!move) return { ok: false, message: 'Этот ход нарушает правила.' };
      combinationPly += 1;
      return { ok: true, san: move.san, fen: game.fen(), uci, combination: combinationPayload(move), step: expected };
    }
    if (mode === 'review') {
      return { ok: false, message: 'Сейчас открыт разбор партии. Перемещайся по ходам стрелками или нажми ход в списке.' };
    }
    if (mode === 'review-practice' && reviewPractice) {
      const beforeFen = game.fen();
      let move;
      try { move = game.move({ from, to, promotion }); } catch { move = null; }
      if (!move) return { ok: false, message: 'Этот ход нарушает правила или оставляет короля под шахом.' };
      const uci = moveToUci(move);
      const analysis = reviewPractice.analysis || {};
      const correct = Boolean(analysis.bestUci && uci === analysis.bestUci);
      return {
        ok: true, san: move.san, fen: game.fen(), uci, beforeFen, afterFen: game.fen(),
        practice: {
          correct,
          expected: analysis.best || 'лучший ход',
          analysis,
          title: correct ? 'Отлично!' : 'Попробуй ещё раз',
          explanation: correct ? `Верно: ${move.san}. ${analysis.explanation || 'Ты нашёл лучшее продолжение.'}` : `Ход ${move.san} можно сыграть, но точнее ${analysis.best || 'лучший ход'}. ${analysis.explanation || ''}`
        }
      };
    }
    if (mode === 'course-study') return { ok: false, message: 'Сейчас идёт показ линии. Дождись следующего хода или запусти повторение.' };
    if (mode === 'course' && activeCourse) {
      const node = activeCourseNode();
      const beforeFen = game.fen();
      let move;
      redoStack = [];
      try { move = game.move({ from, to, promotion }); } catch { move = null; }
      if (!move) return { ok: false, message: 'Этот ход нарушает правила или оставляет короля под шахом.' };
      const uci = moveToUci(move);
      const allowed = [node?.move, ...(node?.alternatives || [])];
      if (!node || !allowed.includes(uci)) {
        courseDeviation = { beforeFen, afterFen: game.fen(), played: move.san, recommended: node?.move || null, node };
        if (node) recordStudyOutcome({ id: `${activeCourse.id}:${node.id}`, courseId: activeCourse.id, nodeId: node.id, title: activeCourse.title, prompt: node.hint }, false);
        return { ok: false, deviation: true, message: 'Вы сошли с изучаемой линии.', ...courseDeviation };
      }
      courseResponse = chooseCourseResponse(node);
      recordStudyOutcome({ id: `${activeCourse.id}:${node.id}`, courseId: activeCourse.id, nodeId: node.id, title: activeCourse.title, prompt: node.hint }, true);
      moveSerial += 1;
      lastContext = { serial: moveSerial, beforeFen, afterFen: game.fen(), mover: game.turn() === 'w' ? 'b' : 'w', san: move.san, uci, move, lesson: courseLesson(node) };
      return { ok: true, san: move.san, fen: game.fen(), uci, beforeFen, afterFen: game.fen(), courseComplete: !courseResponse };
    }
    if (mode === 'engine') {
      const userColor = playerSide === 'black' ? 'b' : 'w';
      if (game.turn() !== userColor) return { ok: false, message: 'Сейчас ход движка.' };
    }
    const beforeFen = game.fen();
    const mover = game.turn();
    const lesson = mode === 'lessons' ? currentLesson : mode === 'gambit' ? dynamicGambitLesson() : null;
    let move;
    redoStack = [];
    try {
      move = game.move({ from, to, promotion });
    } catch {
      move = null;
    }
    if (!move) return { ok: false, message: 'Этот ход нарушает правила или оставляет короля под шахом.' };
    const uci = moveToUci(move);
    if (mode === 'gambit' && gambitPlan[gambitPly]?.uci === uci) gambitPly += 1;
    moveSerial += 1;
    lastContext = {
      serial: moveSerial,
      beforeFen,
      afterFen: game.fen(),
      mover,
      san: move.san,
      uci,
      move,
      lesson
    };
    return { ok: true, san: move.san, fen: game.fen(), uci, beforeFen, afterFen: game.fen() };
  },

  async analyzeLastMove() {
    const context = lastContext;
    if (!context) return { title: 'Нет хода для анализа', explanation: 'Сделай ход на доске.' };
    try {
      return await analyzeContext(context, { depth: 12, scheduleReply: true, source: mode === 'engine' ? 'engine' : mode });
    } catch (error) {
      scheduleAutomaticReply();
      const prepared = lessonFeedback(context, { id: 'engine-only', label: 'Ход принят' }, context.lesson?.san || 'лучший ход');
      return {
        serial: context.serial,
        source: mode,
        title: prepared?.title || 'Ход принят',
        explanation: prepared?.explanation || `Движок временно недоступен: ${error.message}`,
        played: context.san,
        best: context.lesson?.san || '—',
        loss: '—',
        line: ''
      };
    }
  },

  setMode(nextMode) {
    if (nextMode === 'lessons' && reviewSession) {
      mode = 'review';
      return reviewPayload();
    }
    clearReview();
    mode = nextMode;
    if (mode === 'lessons') return loadLesson(lessonIndex);
    if (mode === 'gambit') return this.startGambit('random');
    redoStack = [];
    game = new Chess();
    currentLesson = null;
    lastContext = null;
    dispatchPosition(null, { reset: true });
    return { fen: game.fen() };
  },

  setStrength(value) {
    strength = Math.max(800, Math.min(2400, Number(value) || 1600));
  },

  startCourse(courseId = 'tennison-icbm', trainingMode = 'study', startNodeId = null) {
    const course = (LESSONS.courses || []).find((item) => item.id === courseId);
    const valid = COURSE_VALIDATION.results.find((result) => result.id === courseId)?.valid;
    if (!course || !valid) throw new Error('Курс не найден или не прошёл проверку данных.');
    const nodeId = startNodeId && course.tree.nodes.some((node) => node.id === startNodeId) ? startNodeId : course.tree.root;
    const startNode = course.tree.nodes.find((node) => node.id === nodeId);
    clearReview(); activeCourse = course; activeCourseNodeId = nodeId; courseTrainingMode = trainingMode; courseDeviation = null; courseResponse = null;
    studyFrames = trainingMode === 'study' ? buildStudyFrames(course, nodeId) : [];
    mode = trainingMode === 'study' ? 'course-study' : 'course'; redoStack = []; game = new Chess(startNode.fen); currentLesson = null; lastContext = null;
    dispatchPosition(null, { reset: true, prompt: course.summary, title: course.title });
    return { fen: game.fen(), course, trainingMode, playerSide: course.studentSide, frames: studyFrames };
  },

  showStudyFrame(index) {
    const frame = studyFrames[index];
    if (mode !== 'course-study' || !frame) return null;
    game = new Chess(frame.fen);
    dispatchPosition(null, { reset: true });
    if (frame.from) document.dispatchEvent(new CustomEvent('trainer:study-frame', { detail: frame }));
    return frame;
  },

  returnToCourseLine() {
    if (!courseDeviation) return null;
    redoStack = []; game = new Chess(courseDeviation.beforeFen); courseDeviation = null; lastContext = null;
    dispatchPosition(null, { reset: true, prompt: activeCourseNode()?.hint || 'Вернись к учебному ходу.', title: activeCourse?.title || 'Учебный курс' });
    return { fen: game.fen() };
  },

  explainCourseDeviation() {
    if (!courseDeviation) return null;
    const node = courseDeviation.node;
    return { title: 'Отклонение от линии', explanation: `${node?.mistake || 'Этот ход не поддерживает идею варианта.'} Рекомендация: ${node?.hint || 'вернись к линии.'}` };
  },

  continueCourseAgainstEngine() {
    if (!courseDeviation) return null;
    const played = courseDeviation.played;
    const courseSide = activeCourse?.studentSide || 'white';
    courseDeviation = null; courseResponse = null; activeCourse = null; activeCourseNodeId = null; mode = 'engine'; playerSide = courseSide; lastContext = null;
    scheduleAutomaticReply();
    return { fen: game.fen(), played, playerSide };
  },

  async newEngineGame(options = {}) {
    clearReview();
    strength = Math.max(800, Math.min(2400, Number(options.strength) || strength));
    playerSide = options.side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : (options.side || 'white');
    mode = 'engine';
    redoStack = [];
    game = new Chess();
    lastContext = null;
    dispatchPosition(null, { reset: true, playerSide });
    if (playerSide === 'black') await playAutomaticMove();
    return { fen: game.fen(), playerSide };
  },

  startGambit(line = 'random') {
    clearReview();
    const branches = LESSONS.kingGambit?.branches || [];
    const aliases = { accepted: 'kg-accepted', declined: 'kg-declined-bc5', falkbeer: 'kg-falkbeer' };
    const candidates = line === 'random' ? branches : branches.filter((branch) => branch.id === (aliases[line] || line));
    gambitBranch = candidates[Math.floor(Math.random() * candidates.length)] || branches[0];
    gambitPlan = buildGambitPlan(gambitBranch);
    gambitPly = 0;
    mode = 'gambit';
    redoStack = [];
    game = new Chess();
    currentLesson = null;
    lastContext = null;
    dispatchPosition(null, { reset: true, prompt: `Сыграй линию: ${gambitBranch?.name || 'Королевский гамбит'}` });
    return { fen: game.fen(), branch: gambitBranch };
  },

  loadLesson,

  reset() {
    if (mode === 'tactic') {
      tacticSolved = false; game = new Chess(activeTactics[tacticIndex].fen);
      dispatchPosition(null, { reset: true }); return { fen: game.fen() };
    }
    if (mode === 'review' && reviewSession) return setReviewIndex(reviewSession.moves.length);
    if (mode === 'combination' && combinationLesson) return this.combinationRestart();
    if (mode === 'lessons') return loadLesson(lessonIndex);
    if (mode === 'gambit') return this.startGambit(gambitBranch?.id || 'random');
    redoStack = []; game = new Chess();
    lastContext = null;
    dispatchPosition(null, { reset: true });
    return { fen: game.fen() };
  },

  undo() {
    if (mode === 'tactic') return this.reset();
    if (mode === 'review' && reviewSession) return setReviewIndex(reviewSession.index - 1);
    if (mode === 'combination' && combinationLesson) return this.combinationBack();
    const move = game.undo();
    if (move) redoStack.push({ from: move.from, to: move.to, promotion: move.promotion || undefined });
    lastContext = null;
    return { fen: game.fen(), move };
  },

  redo() {
    if (mode === 'review' && reviewSession) return setReviewIndex(reviewSession.index + 1);
    const saved = redoStack.pop();
    if (!saved) return null;
    const move = game.move(saved);
    if (!move) return null;
    return { fen: game.fen(), move };
  },

  jumpReview(ply) {
    return setReviewIndex(ply);
  },

  startReviewPractice() {
    if (!reviewSession || reviewSession.index <= 0) return null;
    const index = reviewSession.index;
    const before = reviewSession.positions[index - 1];
    const analysis = reviewSession.analyses.get(index) || null;
    reviewPractice = { index, analysis };
    mode = 'review-practice';
    game = new Chess(before.fen);
    lastContext = null;
    return { practice: true, fen: game.fen(), index, analysis };
  },

  returnToReview() {
    if (!reviewSession) return null;
    const index = reviewPractice?.index ?? reviewSession.index;
    reviewPractice = null;
    mode = 'review';
    return setReviewIndex(index);
  },

  async analyzeImportedGame(side = 'auto') {
    if (!reviewSession) throw new Error('Сначала импортируй партию в формате PGN.');
    const token = ++reviewAnalysisToken;
    const color = side === 'auto' ? reviewSession.playerColor : side === 'white' ? 'w' : side === 'black' ? 'b' : 'both';
    const targets = reviewSession.moves.filter((move) => color === 'both' || move.color === color);
    const analyses = [];
    reviewSession.analyses.clear();
    document.dispatchEvent(new CustomEvent('trainer:review-progress', { detail: { done: 0, total: targets.length } }));

    for (let index = 0; index < targets.length; index += 1) {
      if (token !== reviewAnalysisToken || !reviewSession) throw new Error('Анализ остановлен: открыта другая партия.');
      const move = targets[index];
      const analysis = await analyzeContext(contextForReviewMove(move), { depth: 9, source: 'review' });
      analysis.ply = move.ply;
      analysis.color = move.color;
      reviewSession.analyses.set(move.ply, analysis);
      analyses.push(analysis);
      document.dispatchEvent(new CustomEvent('trainer:review-progress', {
        detail: { done: index + 1, total: targets.length, analysis }
      }));
    }

    const errors = analyses
      .filter((analysis) => analysis.lossCp >= 50)
      .sort((left, right) => right.lossCp - left.lossCp);
    const summary = {
      side: color,
      total: analyses.length,
      errors,
      analyses,
      inaccuracies: analyses.filter((analysis) => analysis.lossCp >= 50 && analysis.lossCp < 120).length,
      mistakes: analyses.filter((analysis) => analysis.lossCp >= 120 && analysis.lossCp < 250).length,
      blunders: analyses.filter((analysis) => analysis.lossCp >= 250).length
    };
    reviewSession.summary = summary;
    document.dispatchEvent(new CustomEvent('trainer:review-complete', { detail: summary }));
    return summary;
  },

  pgn() {
    return game.pgn();
  },

  import(text) {
    let result;
    try {
      result = parseChessImport(text);
    } catch (error) {
      throw new Error(`Не удалось прочитать позицию: ${error.message}`);
    }
    clearReview();
    if (result.format === 'fen') {
      game = result.game;
      mode = 'free';
      currentLesson = null;
      lastContext = null;
      dispatchPosition(null, { reset: true, imported: true });
      return { fen: game.fen(), moves: [], format: 'fen', cleaned: false, review: null };
    }
    const timeline = createReviewTimeline(result.game);
    reviewSession = {
      ...timeline,
      index: timeline.moves.length,
      analyses: new Map(),
      summary: null,
      playerColor: detectPlayerColor(timeline.headers)
    };
    game = new Chess(reviewSession.positions[reviewSession.index].fen);
    mode = 'review';
    currentLesson = null;
    lastContext = null;
    dispatchPosition(null, { reset: true, imported: true });
    return {
      fen: game.fen(),
      moves: timeline.moves.map((move) => move.san),
      format: result.format,
      cleaned: result.cleaned,
      review: {
        index: reviewSession.index,
        total: reviewSession.moves.length,
        playerColor: reviewSession.playerColor,
        playerName: reviewSession.playerColor === 'w' ? timeline.headers.White : timeline.headers.Black,
        white: timeline.headers.White || 'Белые',
        black: timeline.headers.Black || 'Чёрные',
        canBack: reviewSession.index > 0,
        canForward: false
      }
    };
  },

  state() {
    return { fen: game.fen(), mode, strength, playerSide, lessonIndex, review: reviewPayload() };
  }
};

window.TrainerCore = TrainerCore;
window.ChessTrainerReady = true;
document.dispatchEvent(new CustomEvent('trainer:core-ready'));

