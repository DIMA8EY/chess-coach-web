/* Course-tree schema and validation. Chess rules are injected to keep lesson data UI-independent. */
export function uciToMove(uci) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci || '')) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] ? { promotion: uci[4] } : {}) };
}

export function validateCourse(course, Chess) {
  const errors = [];
  const label = course?.id || 'unknown-course';
  const fail = (message) => errors.push(`${label}: ${message}`);
  if (!course?.id || !course?.title || !course?.studentSide || !course?.initialFen || !course?.tree?.root || !Array.isArray(course.tree.nodes)) return { valid: false, errors: [`${label}: неполная схема курса`] };
  if (!['white', 'black'].includes(course.studentSide)) fail('некорректная сторона ученика');
  try { new Chess(course.initialFen); } catch { fail('некорректная начальная FEN'); }
  const nodes = new Map();
  for (const node of course.tree.nodes) {
    if (!node?.id || nodes.has(node.id)) { fail(`повторяющийся или пустой id узла ${node?.id || '—'}`); continue; }
    nodes.set(node.id, node);
  }
  if (!nodes.has(course.tree.root)) fail('не найден корневой узел');
  for (const node of nodes.values()) {
    let board;
    try { board = new Chess(node.fen); } catch { fail(`${node.id}: некорректная FEN`); continue; }
    if (board.turn() !== (course.studentSide === 'white' ? 'w' : 'b')) fail(`${node.id}: ход не принадлежит ученику`);
    const choices = [node.move, ...(node.alternatives || [])];
    if (!choices.length || choices.some((uci) => !uciToMove(uci))) fail(`${node.id}: отсутствует или неверен ход ученика`);
    for (const uci of choices) {
      const attempt = new Chess(node.fen);
      try { if (!attempt.move(uciToMove(uci))) fail(`${node.id}: нелегальный ход ученика ${uci}`); } catch { fail(`${node.id}: нелегальный ход ученика ${uci}`); }
    }
    const mainBoard = new Chess(node.fen);
    try { if (!mainBoard.move(uciToMove(node.move))) continue; } catch { continue; }
    for (const response of node.responses || []) {
      const reply = new Chess(mainBoard.fen());
      try {
        if (!uciToMove(response.uci) || !reply.move(uciToMove(response.uci))) { fail(`${node.id}: нелегальный ответ ${response.uci || '—'}`); continue; }
      } catch { fail(`${node.id}: нелегальный ответ ${response.uci || '—'}`); continue; }
      if (response.next) {
        const next = nodes.get(response.next);
        if (!next) fail(`${node.id}: не найден следующий узел ${response.next}`);
        else if (next.fen !== reply.fen()) fail(`${node.id}: FEN перехода к ${response.next} не совпадает`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateCourses(courses, Chess) {
  const results = (courses || []).map((course) => ({ id: course?.id || 'unknown-course', ...validateCourse(course, Chess) }));
  return { valid: results.every((result) => result.valid), results, errors: results.flatMap((result) => result.errors) };
}
