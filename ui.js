import { Chessboard, COLOR, INPUT_EVENT_TYPE } from './vendor/cm-chessboard/src/Chessboard.js';
import { Markers, MARKER_TYPE } from './vendor/cm-chessboard/src/extensions/markers/Markers.js';
import { Arrows, ARROW_TYPE } from './vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { PromotionDialog, PROMOTION_DIALOG_RESULT_TYPE } from './vendor/cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js';
import { getDueItems, getProgressSummary, getStudyProgress } from './study-progress.js';
import { initCommunity } from './community.js';
import { gameForUser, listLichessGames, loadLichessSettings, parseLichessNdjson, saveLichessGames, saveLichessSettings } from './lichess.js';

(() => {
  'use strict';

  initCommunity();
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const boardPreferences = (() => { try { return JSON.parse(localStorage.getItem('chess-trainer-board-settings-v1') || '{}'); } catch { return {}; } })();

  const state = {
    mode: 'free',
    orientation: 'white',
    fen: START_FEN,
    lastMove: null,
    history: [],
    future: [],
    review: null,
    reviewPractice: false,
    openingSide: 'white',
    activeCourseId: null,
    coachAnalysis: null,
    feedbackSerials: new Set()
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  // Keep the imported-game analysis alongside the game library.
  $('#game-review-container').append($('#review-workspace'));
  const board = $('#board');
  const coachTitle = $('#coach-title');
  const coachMessage = $('#coach-message');
  const chessboard = new Chessboard(board, {
    position: START_FEN,
    orientation: COLOR.white,
    assetsUrl: './vendor/cm-chessboard/assets/',
    style: {
      cssClass: 'trainer-board',
      showCoordinates: true,
      animationDuration: Number(boardPreferences.animationSpeed) || 260,
      pieces: { file: 'pieces/standard.svg', tileSize: 40 }
    },
    extensions: [
      { class: Markers, props: { autoMarkers: null } },
      { class: Arrows, props: { headSize: 5, offsetFrom: 0.3, offsetTo: 0.12 } },
      { class: PromotionDialog, props: { language: 'en' } }
    ]
  });

  function clearInputMarkers() {
    chessboard.removeLegalMovesMarkers();
    chessboard.removeMarkers(MARKER_TYPE.framePrimary);
  }

  function drawPositionMarkers() {
    chessboard.removeMarkers(MARKER_TYPE.square);
    chessboard.removeMarkers(MARKER_TYPE.circleDangerFilled);
    if (state.lastMove) state.lastMove.forEach((square) => chessboard.addMarker(MARKER_TYPE.square, square));
    const checkSquare = window.TrainerCore?.checkSquare?.();
    if (checkSquare) chessboard.addMarker(MARKER_TYPE.circleDangerFilled, checkSquare);
  }

  async function syncBoard(fen = state.fen, animated = false) {
    clearMoveArrow();
    state.fen = fen;
    await chessboard.setPosition(fen, animated);
    drawPositionMarkers();
    board.setAttribute('aria-label', `Шахматная доска. ${state.orientation === 'white' ? 'Белые' : 'Чёрные'} снизу`);
  }

  function clearMoveArrow() {
    chessboard.removeArrows();
    $('#arrow-guide').hidden = true;
  }

  function showMoveArrow(uci, type = ARROW_TYPE.success, purpose = 'Показанный ход') {
    clearMoveArrow();
    if (!uci || !/^[a-h][1-8][a-h][1-8]/.test(uci)) return;
    const from = uci.slice(0, 2), to = uci.slice(2, 4);
    chessboard.addArrow(type, from, to);
    const guide = $('#arrow-guide');
    guide.textContent = `${purpose} · ${from} → ${to}`;
    guide.hidden = false;
  }

  async function finishAcceptedMove(result, from, to, visualCommitted) {
    $('.play-layout').classList.remove('training-home-view');
    clearMoveArrow();
    await syncBoard(result.fen, !visualCommitted);
    updateTurn();
    updateNavigation();
    addMove(result.san || `${from}–${to}`);
    if (result.tactic) {
      $('#tactic-message').textContent = 'Верно! ' + result.explanation;
      return;
    }
    if (result.combination) {
      applyCombination(result.combination, result.step);
      if (result.step?.key) showMoveArrow(result.step.uci);
      if (result.combination.mode !== 'watch' && result.combination.canForward && result.combination.index % 2 === 1) {
        setTimeout(() => {
          const next = window.TrainerCore?.combinationAdvance?.();
          applyCombination(next, next?.step);
        }, 650);
      }
      return;
    }
    if (result.practice) {
      const practice = result.practice;
      state.coachAnalysis = practice.analysis || null;
      showCoach(practice.title, practice.explanation);
      if (practice.analysis?.bestUci) showMoveArrow(practice.analysis.bestUci, practice.correct ? ARROW_TYPE.success : ARROW_TYPE.info);
      return;
    }
    showCoach(result.courseComplete ? 'Курс завершён' : (result.pending ? 'Ход принят' : 'Анализирую…'), result.courseComplete ? 'Линия закончилась. Повтори её или проверь себя без подсказок.' : (result.pending ? 'После подключения шахматного ядра здесь появится оценка Stockfish.' : 'Сравниваю ход с лучшим продолжением.'));
    if (window.TrainerCore && typeof window.TrainerCore.analyzeLastMove === 'function') {
      const analysis = await window.TrainerCore.analyzeLastMove(result);
      showAnalysis(analysis);
    }
  }

  function acceptMove(from, to, promotion = 'q', visualCommitted = true) {
    const previous = { fen: state.fen, lastMove: state.lastMove };
    const result = window.TrainerCore?.tryMove?.(from, to, promotion);
    if (!result || result.ok === false) {
      if (result?.deviation) {
        $('#course-deviation').hidden = false;
        showCoach('Вы сошли с изучаемой линии', 'Ход легален, но не входит в вариант. Можно вернуться, посмотреть объяснение или продолжить с движком.');
      } else if (state.tactic) $('#tactic-message').textContent = result?.message || 'Попробуй ещё раз.';
      else showCoach('Так ходить нельзя', result?.message || 'Проверь правила движения фигуры и безопасность короля.');
      clearInputMarkers();
      return false;
    }
    state.history.push(previous);
    state.future = [];
    state.fen = result.fen;
    state.lastMove = [from, to];
    clearInputMarkers();
    setTimeout(() => finishAcceptedMove(result, from, to, visualCommitted), 0);
    return true;
  }

  function isPromotionMove(from, to) {
    const piece = window.TrainerCore?.pieceAt?.(from);
    return piece?.type === 'p' && (to.endsWith('8') || to.endsWith('1'));
  }

  function moveInputHandler(event) {
    if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
      if (state.review && !state.reviewPractice) return false;
      const targets = window.TrainerCore?.legalMovesFrom?.(event.squareFrom) || [];
      if (!targets.length) return false;
      clearInputMarkers();
      chessboard.addMarker(MARKER_TYPE.framePrimary, event.squareFrom);
      chessboard.addLegalMovesMarkers(targets.map((to) => ({ to })));
      return true;
    }
    if (event.type === INPUT_EVENT_TYPE.validateMoveInput) {
      const targets = window.TrainerCore?.legalMovesFrom?.(event.squareFrom) || [];
      if (!targets.includes(event.squareTo)) {
        const fromPiece = window.TrainerCore?.pieceAt?.(event.squareFrom);
        const toPiece = window.TrainerCore?.pieceAt?.(event.squareTo);
        if (!toPiece || fromPiece?.color !== toPiece?.color) showCoach('Так ходить нельзя', 'Ход нарушает правила или оставляет короля под шахом.');
        return false;
      }
      if (isPromotionMove(event.squareFrom, event.squareTo)) {
        const piece = window.TrainerCore.pieceAt(event.squareFrom);
        clearInputMarkers();
        chessboard.showPromotionDialog(event.squareTo, piece.color, (choice) => {
          if (choice.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) {
            acceptMove(event.squareFrom, event.squareTo, choice.piece.slice(1), false);
          }
        });
        return false;
      }
      acceptMove(event.squareFrom, event.squareTo, 'q', false);
      return false;
    }
    if (event.type === INPUT_EVENT_TYPE.moveInputCanceled || event.type === INPUT_EVENT_TYPE.moveInputFinished) {
      clearInputMarkers();
      drawPositionMarkers();
    }
    return undefined;
  }

  chessboard.enableMoveInput(moveInputHandler);

  function showCoach(title, message) {
    coachTitle.textContent = title;
    coachMessage.textContent = message;
  }

  function showAnalysis(analysis = {}) {
    state.coachAnalysis = analysis;
    showCoach(analysis.title || 'Разбор хода', analysis.explanation || 'Оценка готова.');
    $('#analysis-details').hidden = false;
    $('#played-move').textContent = analysis.played || '—';
    $('#best-move').textContent = analysis.best || '—';
    $('#eval-loss').textContent = analysis.loss || '—';
    if (analysis.line) {
      $('#show-line').hidden = false;
      $('#best-line').textContent = analysis.line;
    }
    if (typeof analysis.score === 'number') setEvaluation(analysis.score);
    if (analysis.bestUci && analysis.bestUci !== '(none)') showMoveArrow(analysis.bestUci, ARROW_TYPE.info, 'Лучший ход');
    if (analysis.source !== 'review') appendFeedback(analysis);
  }

  function setEvaluation(score) {
    const bounded = Math.max(-10, Math.min(10, score));
    const blackHeight = 50 + bounded * -4.5;
    $('#eval-black').style.height = `${blackHeight}%`;
    $('#eval-value').textContent = `${score > 0 ? '+' : ''}${score.toFixed(1)}`;
    $('.eval-track').setAttribute('aria-valuenow', String(score));
  }

  function addMove(move) {
    const list = $('#move-list');
    list.querySelector('.empty-moves')?.remove();
    list.querySelector('.is-current')?.classList.remove('is-current');
    const item = document.createElement('li');
    item.className = 'is-current'; item.textContent = move; list.appendChild(item);
  }

  function appendFeedback(analysis) {
    if (!analysis?.serial || state.feedbackSerials.has(analysis.serial)) return;
    state.feedbackSerials.add(analysis.serial);
    const list = $('#feedback-list');
    list.querySelector('.feedback-empty')?.remove();
    const item = document.createElement('li');
    const advice = document.createElement('span');
    const heading = document.createElement('strong');
    heading.textContent = `${analysis.played || 'Ход'} · ${analysis.title || 'Разбор'}`;
    advice.textContent = `${analysis.explanation || ''}${analysis.best && analysis.best !== '—' ? ` Лучше: ${analysis.best}.` : ''}`;
    item.append(heading, advice);
    list.prepend(item);
    $('#feedback-count').textContent = String(state.feedbackSerials.size);
  }

  function clearFeedback() {
    state.feedbackSerials.clear();
    $('#feedback-count').textContent = '0';
    $('#feedback-list').innerHTML = '<li class="feedback-empty">После ваших ходов здесь будут сохраняться советы тренера.</li>';
  }

  function renderReviewMoves(moves, currentPly) {
    const list = $('#move-list');
    list.innerHTML = '';
    moves.forEach((san, index) => {
      const ply = index + 1;
      const item = document.createElement('li');
      const button = document.createElement('button');
      item.dataset.ply = String(ply);
      item.classList.toggle('is-current', ply === currentPly);
      button.type = 'button';
      button.textContent = san;
      button.setAttribute('aria-label', `Перейти к позиции после хода ${ply}: ${san}`);
      button.addEventListener('click', () => applyReviewPosition(window.TrainerCore?.jumpReview?.(ply)));
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  function updateReviewMoveSelection(ply) {
    $$('#move-list li').forEach((item) => item.classList.toggle('is-current', Number(item.dataset.ply) === ply));
  }

  function updateNavigation() {
    if (state.review && !state.reviewPractice) {
      $('#undo-button').disabled = state.review.index <= 0;
      $('#redo-button').disabled = state.review.index >= state.review.total;
      return;
    }
    $('#undo-button').disabled = state.history.length === 0;
    $('#redo-button').disabled = state.future.length === 0;
  }

  function applyReviewPosition(result) {
    if (!result?.review) return;
    state.reviewPractice = false;
    state.review = { ...state.review, index: result.index, total: result.total };
    state.fen = result.fen;
    state.lastMove = result.move ? [result.move.from, result.move.to] : null;
    updateTurn();
    syncBoard(result.fen, true);
    updateReviewMoveSelection(result.index);
    $('#lesson-count').textContent = `${result.index} / ${result.total}`;
    updateNavigation();
    if (result.analysis) showAnalysis(result.analysis);
    else if (result.move) showCoach(`Ход ${result.index} из ${result.total}: ${result.move.san}`, 'Анализ этой позиции ещё готовится. Можно продолжить стрелками или выбрать другой ход в списке.');
    else showCoach('Начальная позиция', 'Нажми стрелку вправо, чтобы пройти партию ход за ходом.');
  }

  function resetBoard(fen = START_FEN) {
    state.fen = fen; state.history = []; state.future = []; state.review = null; state.reviewPractice = false; state.lastMove = null; state.coachAnalysis = null;
    $('#move-list').innerHTML = '<li class="empty-moves">Партия ещё не началась</li>';
    $('#analysis-details').hidden = true; $('#show-line').hidden = true; $('#best-line').hidden = true; $('#course-deviation').hidden = true;
    clearMoveArrow(); clearInputMarkers(); clearFeedback(); setEvaluation(0); showCoach('Сделай ход', 'Можно перетащить фигуру или сначала нажать на неё, затем на поле назначения.'); updateTurn(); syncBoard(fen); updateNavigation();
  }

  function updateTurn() {
    const turn = String(state.fen).split(/\s+/)[1] === 'b' ? 'чёрных' : 'белых';
    $('#turn-badge').textContent = `Ход ${turn}`;
  }

  function closeTactic() {
    if (!state.tactic) return;
    state.tactic = null;
    $('#tactic-reader').hidden = true;
    const position = window.TrainerCore?.endTactic?.();
    if (position) resetBoard(position.fen);
  }

  function showSection(section) {
    state.section = section;
    $('.play-layout').classList.toggle('training-home-view', section === 'training' && state.trainingPane === 'today');
    if (section !== 'training') {
      closeTactic();
    }
    $('.play-layout').classList.toggle('members-only', section === 'members');
    $('.play-layout').classList.toggle('games-only', section === 'games');
    $('.play-layout').classList.toggle('training-only', section === 'training');
    $('.coach-card__header .eyebrow').textContent = section === 'training' ? 'Пояснение к позиции' : 'Тренер Лада';
    $$('.mode-tab').forEach((button) => {
      const active = button.dataset.section === section;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $('#training-tabs').hidden = section !== 'training';
    if (section !== 'training') $$('.mode-panel').forEach((panel) => { panel.hidden = panel.dataset.sectionPanel !== section; });
  }

  function showTrainingPane(pane) {
    closeTactic();
    state.trainingPane = pane;
    state.tactic = null;
    $('#tactic-reader').hidden = true;
    showSection('training');
    $('.play-layout').classList.toggle('training-home-view', pane === 'today');
    $('.play-layout').classList.toggle('course-reader-open', false);
    $('.play-layout').classList.remove('course-practice-open');
    $$('.training-tab').forEach((button) => {
      const active = button.dataset.trainingPane === pane;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('.mode-panel[data-training-panel]').forEach((panel) => {
      panel.hidden = !panel.dataset.trainingPanel.split(' ').includes(pane);
    });
    $('#opening-workspace').hidden = pane === 'tactics';
    $('#combination-workspace').hidden = pane !== 'tactics';
    if (pane === 'today') renderToday();
    if (pane === 'library') renderOpeningLibrary();
    if (pane === 'mistakes') renderCourseErrors();
    if (pane === 'progress') renderProgress();
  }

  function courseStart(item) {
    const result = window.TrainerCore?.startCourse?.(item.courseId, 'repeat', item.nodeId);
    resetBoard(result?.fen || START_FEN);
    showTrainingPane('courses');
    showCoach(item.title, item.prompt || 'Повтори позицию на доске.');
  }

  function queueItem(item, action = 'Повторить') {
    const row = document.createElement('div'); row.className = 'study-queue__item';
    const text = document.createElement('div'); const title = document.createElement('strong'); const description = document.createElement('span');
    title.textContent = item.title; description.textContent = item.prompt || `Ошибок: ${item.errors}`; text.append(title, description);
    const button = document.createElement('button'); button.className = 'quiet-button'; button.type = 'button'; button.textContent = action; button.addEventListener('click', () => courseStart(item));
    row.append(text, button); return row;
  }

  function renderToday() {
    const due = getDueItems(); const queue = $('#today-queue'); queue.innerHTML = '';
    $('#today-summary').textContent = due.length ? `На сегодня: ${due.length} ${due.length === 1 ? 'позиция' : 'позиции'} для повторения.` : 'На сегодня нет просроченных позиций. Открой курс, чтобы начать тренировку.';
    due.forEach((item) => queue.appendChild(queueItem(item)));
  }

  function renderCourseErrors() {
    const errors = getStudyProgress().filter((item) => item.errors > 0).sort((a, b) => b.errors - a.errors);
    const queue = $('#course-errors'); queue.innerHTML = '';
    if (!errors.length) { queue.textContent = 'Ошибок из учебных курсов пока нет.'; return; }
    errors.forEach((item) => queue.appendChild(queueItem(item, 'Повторить ошибку')));
  }

  function renderProgress() {
    const summary = getProgressSummary(); const queue = $('#progress-queue'); queue.innerHTML = '';
    $('#progress-summary').textContent = summary.attempts ? `Позиций: ${summary.positions}; попыток: ${summary.attempts}; точность: ${summary.accuracy}%; на сегодня: ${summary.due}.` : 'Пока нет попыток. Заверши ход в учебном курсе, и статистика появится здесь.';
    getStudyProgress().sort((a, b) => b.lastAttempt.localeCompare(a.lastAttempt)).slice(0, 5).forEach((item) => queue.appendChild(queueItem(item, 'Открыть')));
  }

  function renderOpeningLibrary() {
    const library = $('#opening-library'); library.innerHTML = '';
    const catalog = (window.ChessTrainerLessons?.openingCatalog || []).filter((item) => item.side === state.openingSide);
    catalog.forEach((opening) => {
      const card = document.createElement('article'); card.className = 'opening-card';
      const top = document.createElement('div'); top.className = 'opening-card__top';
      const title = document.createElement('strong'); title.textContent = opening.title;
      const moves = document.createElement('span'); moves.className = 'opening-card__moves'; moves.textContent = opening.moves;
      const description = document.createElement('span'); description.className = 'opening-card__description'; description.textContent = opening.description;
      const plan = document.createElement('p'); plan.className = 'opening-card__plan'; plan.textContent = `План: ${opening.plan}`;
      const footer = document.createElement('div'); footer.className = 'opening-card__footer';
      const status = document.createElement('span'); status.className = 'opening-card__status'; status.textContent = opening.courseId ? 'Интерактивный урок' : 'Ветка готовится';
      footer.append(status);
      if (opening.courseId) {
        const button = document.createElement('button'); button.className = 'quiet-button'; button.type = 'button'; button.textContent = 'Открыть урок';
        button.addEventListener('click', () => startSelectedCourse(opening.courseId, 'study'));
        footer.append(button);
      }
      top.append(title, moves); card.append(top, description, plan, footer); library.appendChild(card);
    });
  }

  function startSelectedCourse(courseId, trainingMode = 'study') {
    $('#course-select').value = courseId;
    const result = window.TrainerCore?.startCourse?.(courseId, trainingMode);
    if (!result) return;
    state.activeCourseId = courseId;
    resetBoard(result.fen || START_FEN);
    const orientation = result.playerSide || 'white';
    if (state.orientation !== orientation) {
      state.orientation = orientation;
      chessboard.setOrientation(orientation === 'black' ? COLOR.black : COLOR.white, true);
    }
    $('#side-detail').textContent = orientation === 'black' ? 'чёрные' : 'белые';
    showTrainingPane('courses');
    $('#lesson-reader').hidden = trainingMode !== 'study' || !result.frames?.length;
    if (trainingMode === 'study' && result.frames?.length) {
      state.lessonFrames = result.frames;
      state.lessonFrame = 0;
      renderLessonFrame();
      $('.play-layout').classList.add('course-reader-open');
    } else $('.play-layout').classList.add('course-practice-open');
    showCoach(result.course.title, trainingMode === 'study' ? 'Читай объяснение и нажимай «Следующий ход» в уроке.' : 'Сыграй следующий ход на доске.');
  }

  function renderLessonFrame() {
    const frame = window.TrainerCore?.showStudyFrame?.(state.lessonFrame);
    if (!frame) return;
    $('#lesson-step-count').textContent = `Шаг ${state.lessonFrame + 1} из ${state.lessonFrames.length}`;
    $('#lesson-step-title').textContent = frame.title;
    $('#lesson-step-explanation').textContent = frame.explanation;
    $('#lesson-step-back').disabled = state.lessonFrame === 0;
    $('#lesson-step-next').disabled = state.lessonFrame === state.lessonFrames.length - 1;
    if (frame.from) showMoveArrow(frame.from + frame.to, ARROW_TYPE.info, 'Ход в уроке');
  }
  $('#lesson-step-back').addEventListener('click', () => {
    if (state.lessonFrame > 0) { state.lessonFrame--; renderLessonFrame(); }
  });
  $('#lesson-step-next').addEventListener('click', () => {
    if (state.lessonFrame + 1 < state.lessonFrames?.length) { state.lessonFrame++; renderLessonFrame(); }
  });
  $('#lesson-exit').addEventListener('click', () => {
    $('#lesson-reader').hidden = true;
    showTrainingPane('library');
    setCoreMode('free');
  });

  function setCoreMode(mode) {
    const result = window.TrainerCore?.setMode?.(mode);
    if (result?.review) applyReviewPosition(result);
    if (mode !== 'lessons' || !result?.review) {
      $('#prepared-lessons').hidden = false;
      $('#review-workspace').hidden = true;
    }
  }

  $$('.mode-tab').forEach((button) => button.addEventListener('click', () => {
    const section = button.dataset.section;
    if (section === 'training') showTrainingPane(state.trainingPane || 'today');
    else {
      showSection(section);
      if (section === 'analysis') setCoreMode('free');
    }
  }));
  $$('.training-tab').forEach((button) => button.addEventListener('click', () => {
    const pane = button.dataset.trainingPane;
    closeTactic();
    showTrainingPane(pane);
    if (pane === 'mistakes') setCoreMode('lessons');
  }));
  $$('[data-home-pane]').forEach(button => button.addEventListener('click', () => {
    showTrainingPane(button.dataset.homePane);
    if (button.dataset.homePane === 'mistakes') setCoreMode('lessons');
  }));
  $$('#opening-side-tabs [data-opening-side]').forEach((button) => button.addEventListener('click', () => {
    state.openingSide = button.dataset.openingSide;
    $$('#opening-side-tabs [data-opening-side]').forEach((tab) => {
      const active = tab.dataset.openingSide === state.openingSide;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    renderOpeningLibrary();
  }));
  $('#flip-button').addEventListener('click', async () => {
    state.orientation = state.orientation === 'white' ? 'black' : 'white';
    await chessboard.setOrientation(state.orientation === 'white' ? COLOR.white : COLOR.black, true);
    await syncBoard(state.fen);
  });
  $('#reset-button').addEventListener('click', () => {
    const result = window.TrainerCore?.reset?.();
    resetBoard(result?.fen || START_FEN);
    if (state.tactic) $('#tactic-message').textContent = 'Позиция восстановлена. Попробуй решить ещё раз.';
  });
  $('#undo-button').addEventListener('click', () => {
    const result = window.TrainerCore?.undo?.();
    if (state.tactic) {
      resetBoard(result?.fen);
      $('#tactic-message').textContent = 'Позиция восстановлена.';
      return;
    }
    if (result?.review) { applyReviewPosition(result); return; }
    if (result?.combination) { applyCombination(result); return; }
    const current = { fen: state.fen, lastMove: state.lastMove, san: $('#move-list li:last-child')?.textContent || '' };
    const previous = state.history.pop();
    if (!previous) return;
    state.future.push(current);
    state.fen = result?.fen || previous.fen; state.lastMove = previous.lastMove; $('#move-list li:last-child')?.remove(); updateTurn(); syncBoard(state.fen, true); updateNavigation();
  });
  $('#redo-button').addEventListener('click', () => {
    const result = window.TrainerCore?.redo?.();
    if (result?.review) { applyReviewPosition(result); return; }
    if (!result?.move || !state.future.length) return;
    state.future.pop();
    state.history.push({ fen: state.fen, lastMove: state.lastMove });
    state.fen = result.fen; state.lastMove = [result.move.from, result.move.to]; addMove(result.move.san); updateTurn(); syncBoard(state.fen, true); updateNavigation();
  });
  $('#engine-strength').addEventListener('input', (event) => { $('#strength-output').value = event.target.value; window.TrainerCore?.setStrength?.(Number(event.target.value)); });
  $('#new-engine-game').addEventListener('click', async () => {
    resetBoard();
    const result = await window.TrainerCore?.newEngineGame?.({ side: $('#player-side').value, strength: Number($('#engine-strength').value) });
    if (result?.playerSide === 'black' && state.orientation !== 'black') {
      state.orientation = 'black';
      await chessboard.setOrientation(COLOR.black, true);
    } else if (result?.playerSide === 'white' && state.orientation !== 'white') {
      state.orientation = 'white';
      await chessboard.setOrientation(COLOR.white, true);
    }
    $('#side-detail').textContent = result?.playerSide === 'black' ? 'чёрные' : 'белые';
  });
  $('#start-gambit').addEventListener('click', () => {
    const result = window.TrainerCore?.startGambit?.($('#gambit-line').value);
    resetBoard(result?.fen || START_FEN);
    showCoach('Королевский гамбит', `Линия: ${result?.branch?.name || 'случайная'}. Начни с 1.e4, затем подготовь f4.`);
  });
  $('#start-tennison').addEventListener('click', () => {
    startSelectedCourse($('#course-select').value, $('#tennison-mode').value);
  });
  $('#piece-set').value = boardPreferences.pieceSet || 'standard';
  $('#animation-speed').value = String(boardPreferences.animationSpeed || 260);
  $('#animation-speed').addEventListener('change', () => {
    const animationSpeed = Number($('#animation-speed').value);
    localStorage.setItem('chess-trainer-board-settings-v1', JSON.stringify({ pieceSet: 'standard', animationSpeed }));
    chessboard.setAnimationDuration?.(animationSpeed);
  });
  $('#course-return').addEventListener('click', () => window.TrainerCore?.returnToCourseLine?.());
  $('#course-explain').addEventListener('click', () => {
    const result = window.TrainerCore?.explainCourseDeviation?.();
    if (result) showCoach(result.title, result.explanation);
  });
  $('#course-engine').addEventListener('click', () => {
    const result = window.TrainerCore?.continueCourseAgainstEngine?.();
    if (!result) return;
    $('#course-deviation').hidden = true;
    state.fen = result.fen; state.lastMove = null; syncBoard(result.fen, true); addMove(result.played);
    showCoach('Игра против Stockfish', 'Учебная линия отключена. Теперь позицию продолжает локальный движок выбранной силы.');
  });
  function applyCombination(payload, step = null) {
    if (!payload?.lesson) return;
    state.fen = payload.fen;
    state.lastMove = step?.uci ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] : null;
    $('#combination-controls').hidden = false;
    $('#combination-back').disabled = !payload.canBack;
    $('#combination-next').disabled = !payload.canForward;
    $('#combination-next').textContent = payload.mode === 'watch' ? 'Следующий ход' : 'Показать ход';
    const finished = !payload.canForward;
    const text = finished ? `${payload.lesson.result} ${payload.lesson.correctDefense}` : (step?.note || payload.lesson.idea);
    $('#combination-status').textContent = `${payload.index} / ${payload.total}. ${text}`;
    showCoach(finished ? 'Развязка' : (step?.key ? 'Ключевой ход' : payload.lesson.title), text);
    updateTurn(); syncBoard(payload.fen, true); updateNavigation();
    if (step?.key) showMoveArrow(step.uci, ARROW_TYPE.success, 'Ключевой ход');
  }
  const combinationLessons = window.ChessTrainerLessons?.combinationLessons || [];
  async function launchTactic(index = 0) {
    const payload = window.TrainerCore?.startTactic?.(index, $('#tactic-theme').value);
    if (!payload) return;
    state.tactic = payload;
    state.orientation = payload.side;
    await chessboard.setOrientation(payload.side === 'black' ? COLOR.black : COLOR.white, true);
    if (state.tactic !== payload) return;
    resetBoard(payload.fen);
    $('#tactic-reader').hidden = false;
    $('#tactic-count').textContent = `Задача ${payload.index + 1} из ${payload.total} · ${payload.theme}`;
    $('#tactic-title').textContent = payload.title;
    $('#tactic-message').textContent = `Ход ${payload.side === 'white' ? 'белых' : 'чёрных'}. Найди сильный ход прямо сейчас.`;
  }
  $('#tactic-start').addEventListener('click', () => launchTactic());
  $('#tactic-repeat').addEventListener('click', () => launchTactic(state.tactic?.index || 0));
  $('#tactic-next').addEventListener('click', () => launchTactic((state.tactic?.index || 0) + 1));
  $('#tactic-hint').addEventListener('click', () => {
    const hint = window.TrainerCore?.tacticHint?.();
    if (!hint || !state.tactic) return;
    showMoveArrow(hint.solution, ARROW_TYPE.info, 'Подсказка');
    $('#tactic-message').textContent = `Подсказка: ${hint.san}. ${hint.explanation}`;
  });
  $('#tactic-theme').addEventListener('change', () => {
    closeTactic();
  });
  const combinationSelect = $('#combination-lesson');
  combinationLessons.forEach((lesson) => {
    const option = document.createElement('option');
    option.value = lesson.id; option.textContent = `${lesson.opening} · ${lesson.title}`;
    combinationSelect.appendChild(option);
  });
  function startCombination(mode) {
    closeTactic();
    const payload = window.TrainerCore?.startCombination?.(combinationSelect.value || 'kg-central-break', mode);
    if (!payload) return;
    resetBoard(payload.fen);
    $('#combination-controls').hidden = false;
    $('#combination-next').disabled = false;
    $('#combination-next').textContent = mode === 'watch' ? 'Следующий ход' : 'Показать ход';
    $('#combination-back').disabled = true;
    $('#combination-status').textContent = `0 / ${payload.total}. ${payload.lesson.idea}`;
    showCoach(payload.lesson.title, mode === 'watch' ? 'Нажми «Следующий ход», чтобы запустить объяснение.' : 'Повтори первый ход комбинации на доске.');
  }
  ['watch', 'repeat', 'check'].forEach((mode) => {
    $(`#combination-${mode}`).addEventListener('click', () => startCombination(mode));
  });
  $('#combination-next').addEventListener('click', () => {
    const result = window.TrainerCore?.combinationAdvance?.();
    applyCombination(result, result?.step);
  });
  $('#combination-back').addEventListener('click', () => applyCombination(window.TrainerCore?.combinationBack?.()));
  $('#combination-restart').addEventListener('click', () => applyCombination(window.TrainerCore?.combinationRestart?.()));
  $('#show-line').addEventListener('click', () => { $('#best-line').hidden = !$('#best-line').hidden; });
  $('#coach-show').addEventListener('click', () => {
    const analysis = state.coachAnalysis;
    if (!analysis?.line) { showCoach('Пока нечего показывать', 'Сначала открой разобранный ход или сделай ход в учебной линии.'); return; }
    $('#best-line').hidden = false;
    if (analysis.bestUci && analysis.bestUci !== '(none)') showMoveArrow(analysis.bestUci, ARROW_TYPE.info, 'Лучший ход');
    showCoach('Вариант на доске', 'Смотри продолжение по шагам: лучший ход подсвечен стрелкой.');
  });
  $('#coach-best').addEventListener('click', () => {
    const analysis = state.coachAnalysis;
    if (!analysis?.best || analysis.best === '—') { showCoach('Лучший ход ещё не найден', 'Запусти разбор позиции или дождись завершения анализа.'); return; }
    if (analysis.bestUci && analysis.bestUci !== '(none)') showMoveArrow(analysis.bestUci, ARROW_TYPE.success, 'Лучший ход');
    showCoach(`Лучше: ${analysis.best}`, analysis.explanation || 'Этот ход решает главную задачу позиции и развивает план.');
  });
  $('#coach-repeat').addEventListener('click', () => {
    if (state.review && !state.reviewPractice) {
      const practice = window.TrainerCore?.startReviewPractice?.();
      if (!practice) { showCoach('Выбери ход для повтора', 'Перейди к разобранному ходу, затем нажми «Повтор».'); return; }
      state.reviewPractice = true;
      state.history = []; state.future = []; state.fen = practice.fen; state.lastMove = null;
      $('#move-list').innerHTML = '<li class="empty-moves">Повтори лучший ход на доске</li>';
      clearMoveArrow(); syncBoard(practice.fen, true); updateTurn(); updateNavigation();
      showCoach('Твоя очередь', 'Вернись к позиции до ошибки и найди лучший ход самостоятельно. Подсказка доступна кнопкой «Лучший ход».');
      return;
    }
    if (state.activeCourseId) { startSelectedCourse(state.activeCourseId, 'repeat'); return; }
    showCoach('Нет упражнения для повтора', 'Открой учебный курс или разобранную партию.');
  });
  $('#coach-next').addEventListener('click', () => {
    if (state.reviewPractice) {
      const result = window.TrainerCore?.returnToReview?.();
      if (result) applyReviewPosition(result);
      return;
    }
    if (state.review) { applyReviewPosition(window.TrainerCore?.redo?.()); return; }
    if (state.future.length) { $('#redo-button').click(); return; }
    showCoach('Следующего шага пока нет', 'В учебном курсе выбери «Повтор» или перейди к следующему ходу стрелкой после шага назад.');
  });
  $('#copy-pgn').addEventListener('click', async () => { const pgn = window.TrainerCore?.pgn?.() || [...$('#move-list').children].map((item) => item.textContent).join(' '); await navigator.clipboard?.writeText(pgn); showCoach('PGN скопирован', 'Можно вставить партию в чат для подробного разбора.'); });

  const dialog = $('#import-dialog');
  $('#import-button').addEventListener('click', () => { $('#import-error').hidden = true; dialog.showModal(); });
  $('#apply-import').addEventListener('click', async () => {
    const text = $('#import-text').value.trim();
    if (!text) { $('#import-error').textContent = 'Вставь PGN или FEN.'; $('#import-error').hidden = false; return; }
    try {
      if (window.TrainerCore?.import) {
        const result = await window.TrainerCore.import(text);
        resetBoard(result.fen);
        if (result.review) {
          state.review = { ...result.review, moves: result.moves };
          renderReviewMoves(result.moves, result.review.index);
          $('#prepared-lessons').hidden = true;
          $('#review-workspace').hidden = false;
          $('#review-game-title').textContent = `${result.review.white} — ${result.review.black} · ${result.review.total} полуходов`;
          $('#review-side').value = 'auto';
          $('#lesson-count').textContent = `${result.review.index} / ${result.review.total}`;
          showSection('games');
          updateNavigation();
          $('#lichess-status').textContent = 'Партия открыта. Выбери каждый ход или только ошибки для разбора.';
        } else {
          result.moves?.forEach(addMove);
          $('#prepared-lessons').hidden = false;
          $('#review-workspace').hidden = true;
          showSection('analysis');
        }
      } else if (text.split(/\s+/)[0].includes('/')) resetBoard(text);
      else throw new Error('Шахматное ядро ещё не подключено для импорта PGN.');
      dialog.close();
      if (state.review) analyzeImportedGame();
    } catch (error) { $('#import-error').textContent = error.message || 'Не удалось загрузить данные.'; $('#import-error').hidden = false; }
  });
  $('#games-import-button').addEventListener('click', () => { $('#import-error').hidden = true; dialog.showModal(); });

  function renderLichessGames(games) {
    const list = $('#lichess-games'); list.innerHTML = '';
    games.forEach((game) => {
      const row = document.createElement('div'); row.className = 'lichess-game';
      const info = document.createElement('div'); const title = document.createElement('strong'); const detail = document.createElement('span');
      title.textContent = `${game.white} — ${game.black} · ${game.result}`;
      detail.textContent = `${game.date} · ${game.speed} · вы играли ${game.color === 'white' ? 'белыми' : 'чёрными'}`;
      info.append(title, detail);
      const open = document.createElement('button'); open.className = 'quiet-button'; open.type = 'button'; open.textContent = 'Разобрать партию';
      open.disabled = !game.pgn;
      open.addEventListener('click', () => { $('#import-text').value = game.pgn; $('#apply-import').click(); });
      row.append(info, open); list.appendChild(row);
    });
  }

  function restoreLichessSettings() {
    const settings = loadLichessSettings();
    $('#lichess-username').value = settings.username || '';
    $('#lichess-perf').value = settings.perf || 'any';
    $('#lichess-color').value = settings.color || 'any';
  }

  $('#lichess-sync').addEventListener('click', async () => {
    const settings = { username: $('#lichess-username').value.trim(), perf: $('#lichess-perf').value, color: $('#lichess-color').value };
    if (!/^[A-Za-z0-9_-]{1,30}$/.test(settings.username)) { $('#lichess-status').textContent = 'Введи публичный ник Lichess: буквы, цифры, _ или -.'; return; }
    saveLichessSettings(settings);
    const button = $('#lichess-sync'); button.disabled = true; $('#lichess-status').textContent = 'Синхронизирую всю историю Lichess…';
    try {
      let until = ''; let pages = 0; let received = 0; let added = 0;
      while (true) {
        const apiParams = new URLSearchParams({ max: '50', finished: 'true', pgnInJson: 'true', clocks: 'false', evals: 'false', opening: 'true' });
        if (settings.perf !== 'any') apiParams.set('perfType', settings.perf);
        if (settings.color !== 'any') apiParams.set('color', settings.color);
        if (until) apiParams.set('until', until);
        const response = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(settings.username)}?${apiParams}`, { headers: { Accept: 'application/x-ndjson' } });
        if (!response.ok) throw new Error(response.status === 429 ? 'Lichess просит подождать перед следующим запросом.' : 'Не удалось получить партии Lichess.');
        const page = parseLichessNdjson(await response.text());
        if (!page.length) break;
        added += await saveLichessGames(page, settings.username); received += page.length; pages += 1;
        $('#lichess-status').textContent = `Загружено ${received} партий, новых ${added}. Пакет ${pages}…`;
        if (page.length < 50) break;
        const oldest = Math.min(...page.map((game) => Number(game.createdAt || 0)).filter(Boolean));
        if (!oldest) break;
        until = String(oldest - 1);
      }
      const games = (await listLichessGames(settings.username)).map((game) => gameForUser(game, settings.username));
      renderLichessGames(games);
      $('#lichess-status').textContent = `История синхронизирована: ${games.length} партий, новых ${added}. Открой нужную партию и выбери вид разбора.`;
    } catch (error) { $('#lichess-status').textContent = error.message || 'Не удалось связаться с Lichess.'; }
    finally { button.disabled = false; }
  });
  restoreLichessSettings();
  if ($('#lichess-username').value) {
    listLichessGames($('#lichess-username').value).then((games) => {
      renderLichessGames(games.map((game) => gameForUser(game, $('#lichess-username').value)));
      if (games.length) $('#lichess-status').textContent = `В локальной истории: ${games.length} партий.`;
    }).catch(() => { $('#lichess-status').textContent = 'Локальная история Lichess пока недоступна.'; });
  }
  renderToday();

  function renderReviewSummary(summary, detail = 'moves') {
    const summaryNode = $('#review-summary');
    summaryNode.hidden = false;
    summaryNode.innerHTML = `<div><strong>${summary.inaccuracies}</strong><span>неточности</span></div><div><strong>${summary.mistakes}</strong><span>ошибки</span></div><div><strong>${summary.blunders}</strong><span>грубые</span></div>`;
    const list = $('#review-errors');
    list.innerHTML = '';
    const entries = detail === 'errors' ? summary.errors : summary.analyses;
    if (!entries.length) {
      const empty = document.createElement('li');
      empty.className = 'feedback-empty';
      empty.textContent = 'Серьёзных ошибок не найдено — хорошая партия.';
      list.appendChild(empty);
      return;
    }
    entries.forEach((analysis) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const title = document.createElement('strong');
      const text = document.createElement('span');
      button.type = 'button';
      title.textContent = `Ход ${analysis.ply}: ${analysis.played} · ${analysis.title}`;
      text.textContent = `${analysis.explanation} ${analysis.best && analysis.best !== '—' ? `Лучше: ${analysis.best}.` : ''} ${typeof analysis.lossCp === 'number' ? `Потеря: ${Math.round(analysis.lossCp)} сантипешек.` : ''}`;
      button.append(title, text);
      button.addEventListener('click', () => applyReviewPosition(window.TrainerCore?.jumpReview?.(analysis.ply)));
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  async function analyzeImportedGame() {
    if (!state.review) return;
    const button = $('#analyze-game'); const detail = $('#review-detail').value;
    button.disabled = true;
    $('#review-progress').textContent = 'Stockfish проверяет ваши ходы…';
    $('#review-summary').hidden = true;
    $('#review-errors').innerHTML = '';
    try {
      const summary = await window.TrainerCore.analyzeImportedGame($('#review-side').value);
      renderReviewSummary(summary, detail);
      $('#review-progress').textContent = detail === 'moves' ? `Готово: логично расписаны все ${summary.total} ходов. Нажми карточку, чтобы открыть позицию.` : `Готово: найдено ${summary.errors.length} ошибок среди ${summary.total} проверенных ходов.`;
      const current = window.TrainerCore.jumpReview(state.review.index);
      if (current?.analysis) showAnalysis(current.analysis);
    } catch (error) {
      $('#review-progress').textContent = error.message || 'Не удалось завершить анализ.';
    } finally {
      button.disabled = false;
    }
  }

  $('#analyze-game').addEventListener('click', analyzeImportedGame);
  $('#review-side').addEventListener('change', () => { $('#review-progress').textContent = 'Выбери вид разбора и начни проверку.'; });
  $('#review-detail').addEventListener('change', () => { $('#review-progress').textContent = 'Можно показать каждый ход или только ошибки после проверки.'; });

  const lessonPositions = window.ChessTrainerLessons?.gameLessons?.[0]?.positions || [];
  const lessonSelect = $('#lesson-select');
  if (lessonPositions.length) {
    lessonSelect.innerHTML = '';
    lessonPositions.forEach((lesson, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `Ход ${lesson.moveNumber} · ${lesson.prompt}`;
      lessonSelect.appendChild(option);
    });
    $('#lesson-count').textContent = `1 / ${lessonPositions.length}`;
  }
  function selectLesson(index) {
    if (!lessonPositions.length) return;
    const normalized = (Number(index) + lessonPositions.length) % lessonPositions.length;
    lessonSelect.value = String(normalized);
    const result = window.TrainerCore?.loadLesson?.(normalized);
    resetBoard(result?.fen || lessonPositions[normalized].fen);
    $('#prepared-lessons').hidden = false;
    $('#review-workspace').hidden = true;
    $('#lesson-count').textContent = `${normalized + 1} / ${lessonPositions.length}`;
    showCoach(`Ход ${lessonPositions[normalized].moveNumber}`, lessonPositions[normalized].prompt);
  }
  lessonSelect.addEventListener('change', () => selectLesson(Number(lessonSelect.value)));
  $('#lesson-prev').addEventListener('click', () => selectLesson(Number(lessonSelect.value) - 1));
  $('#lesson-next').addEventListener('click', () => selectLesson(Number(lessonSelect.value) + 1));

  document.addEventListener('trainer:ready', () => { $('#engine-status').classList.add('is-ready'); $('#engine-status span:last-child').textContent = 'Stockfish готов'; });
  document.addEventListener('trainer:error', (event) => {
    $('#engine-status').classList.remove('is-ready');
    $('#engine-status span:last-child').textContent = 'Stockfish недоступен';
    showCoach('Ошибка движка', event.detail?.message || 'Перезапусти локальный тренажёр.');
  });
  document.addEventListener('trainer:review-progress', (event) => {
    const { done = 0, total = 0, analysis = null } = event.detail || {};
    $('#review-progress').textContent = total ? `Stockfish: ${done} из ${total}${analysis ? ` · проверен ${analysis.played}` : ''}` : 'Подготовка анализа…';
  });
  document.addEventListener('trainer:position', (event) => {
    const detail = event.detail || {};
    if (!detail.fen) return;
    if (detail.reset) {
      state.history = []; state.future = [];
      state.review = null;
      state.lastMove = null;
      $('#move-list').innerHTML = '<li class="empty-moves">Партия ещё не началась</li>';
      $('#analysis-details').hidden = true;
    } else if (detail.automatic) {
      state.future = [];
      state.history.push({ fen: state.fen, lastMove: state.lastMove });
    }
    state.fen = detail.fen;
    if (detail.from && detail.to) state.lastMove = [detail.from, detail.to];
    if (detail.san) addMove(detail.san);
    if (detail.prompt) showCoach(detail.title || 'Задача', detail.prompt);
    updateTurn();
    syncBoard(detail.fen, !detail.reset);
    updateNavigation();
  });
  document.addEventListener('trainer:study-frame', (event) => {
    const frame = event.detail;
    state.lastMove = [frame.from, frame.to];
    if (frame.san) addMove(frame.san);
    syncBoard(frame.fen).then(() => showMoveArrow(frame.from + frame.to, ARROW_TYPE.info, 'Ход в уроке'));
    updateNavigation();
  });
  showTrainingPane('today');
  syncBoard();
  updateNavigation();
})();
