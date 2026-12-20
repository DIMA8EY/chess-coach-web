import { Chess } from './vendor/chessjs/dist/esm/chess.js';

// Each line ends at the move the learner should find. Earlier moves establish context.
const lines = [
  ['Мат после раннего выхода ферзя', 'Мат в 1', 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#', 'Проверь, что ферзь на f7 защищён слоном.'],
  ['Детский мат за чёрных', 'Мат в 1', 'f3 e5 g4 Qh4#', 'Пешки открыли диагональ e1–h4, королю некуда уйти.'],
  ['Мат на h4 с перестановкой ходов', 'Мат в 1', 'g4 e5 f3 Qh4#', 'Ферзь использует ослабленную диагональ к королю.'],
  ['Мат у короля белых', 'Мат в 1', 'e4 e5 f3 Nc6 g4 Qh4#', 'Ферзь даёт шах по открытой диагонали.'],
  ['Мат на последней горизонтали', 'Мат в 1', '4r1k1/5ppp/8/8/8/8/5PPP/4R1K1 b - - 0 1', 'Проверь доступные поля короля.', 'e8e1'],
  ['Ладья на последней горизонтали', 'Мат в 1', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Ладья может вторгнуться на последнюю горизонталь.', 'd1d8'],
  ['Ферзь у края доски', 'Мат в 1', '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', 'Король поддерживает ферзя и закрывает поля отхода.', 'g6g7'],
  ['Мат двумя ладьями', 'Мат в 1', '6k1/8/8/8/8/8/R7/5R1K w - - 0 1', 'Ладьи могут перекрыть королю последнюю горизонталь.', 'f1f8'],
  ['Мат ферзём и королём', 'Мат в 1', '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1', 'Король поддерживает ферзя на g7.', 'g5g7'],
  ['Мат Легаля · жертва коня', 'Ловушка', 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5', 'Конь уходит со связки с угрозами на f7 и d7. Жертва работает при неточной игре чёрных.'],
  ['Мат Легаля · последний удар', 'Мат в 1', 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', 'Конь d5 закрывает последние поля короля.'],
  ['Мат Легаля · шах слоном', 'Ловушка', 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1 Bxf7+', 'После взятия ферзя слон даёт шах, а конь готовит Nd5#.'],
  ['Мат Легаля · атака f7', 'Мат в 1', 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1', 'Слон c4 берёт f7 с шахом. После ответа короля ищи мат конём.', 'c4f7'],
  ['Атака на f7', 'Ловушка', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7', 'Конь берёт f7 с вилкой на ферзя и ладью. У чёрных есть сильная защита, поэтому жертву нужно рассчитывать.'],
  ['Удар слоном на f7', 'Ловушка', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 Nxe4 Bxf7+', 'Слон берёт f7 с шахом. Проверь ответы короля и дальнейшие угрозы.'],
  ['Мат после отвлечения ферзя', 'Мат в 1', 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#', 'Конь даёт мат с f3. Поля отхода короля перекрыты.'],
  ['Вилка на ладью', 'Вилка', 'r3k3/8/8/3N4/8/8/8/6K1 w - - 0 1', 'Конь шахует короля e8 и одновременно нападает на ладью a8.', 'd5c7'],
  ['Вилка на ферзя', 'Вилка', '2q3k1/8/8/5N2/8/8/8/6K1 w - - 0 1', 'Конь с e7 атакует короля g8 и ферзя c8.', 'f5e7'],
  ['Конь у края', 'Вилка', '3q3k/8/8/6N1/8/8/8/6K1 w - - 0 1', 'На f7 конь даёт шах и атакует ферзя d8.', 'g5f7'],
  ['Связка по диагонали', 'Связка', '4k3/8/2n5/8/2B5/8/8/6K1 w - - 0 1', 'Слон на b5 связывает коня c6 с королём e8.', 'c4b5'],
  ['Открытый шах', 'Открытый шах', '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1', 'Слон уходит с линии ладьи. На b5 он также шахует короля по диагонали.', 'e2b5']
];

export function tacticPositions() {
  const result = [];
  for (const [title, theme, source, explanation, uci] of lines) {
    try {
      const board = new Chess(uci ? source : undefined);
      let move;
      if (uci) {
        move = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: 'q' });
      } else {
        const san = source.split(' ');
        for (const part of san.slice(0, -1)) board.move(part);
        const fen = board.fen();
        move = board.move(san.at(-1));
        if (!move || (theme === 'Мат в 1' && !board.isCheckmate())) continue;
        result.push({ title, theme, fen, solution: move.from + move.to + (move.promotion || ''), san: move.san, explanation });
        continue;
      }
      if (!move || (theme === 'Мат в 1' && !board.isCheckmate())) continue;
      const before = new Chess(source);
      result.push({ title, theme, fen: before.fen(), solution: move.from + move.to + (move.promotion || ''), san: move.san, explanation });
    } catch { /* Invalid positions are excluded from the training set. */ }
  }
  const unique = [...new Map(result.map(task => [task.fen.split(' ').slice(0, 4).join(' '), task])).values()];
  // The same patterns from the opposite colour provide additional practice.
  const mirrored = [];
  for (const task of unique) {
    try {
      const [placement, turn, rights, ep] = task.fen.split(' ');
      const swap = s => s.replace(/[a-z]/gi, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
      const flipSquare = s => s === '-' ? s : s[0] + (9 - Number(s[1]));
      const castling = rights === '-' ? '-' : [...'KQkq'].filter(c => swap(rights).includes(c)).join('') || '-';
      const fen = [swap(placement.split('/').reverse().join('/')), turn === 'w' ? 'b' : 'w', castling, flipSquare(ep), '0', '1'].join(' ');
      const board = new Chess(fen);
      const from = flipSquare(task.solution.slice(0, 2)), to = flipSquare(task.solution.slice(2, 4));
      const promotion = task.solution[4];
      const move = board.move({ from, to, promotion });
      if (!move || (task.theme === 'Мат в 1' && !board.isCheckmate())) continue;
      const explanation = task.explanation.replace(/\b([a-h])([1-8])\b/g, (_, file, rank) => file + (9 - Number(rank)))
        .replace(/e1–h4/g, 'e8–h5').replace(/Nd5#/g, 'Nd4#');
      const title = task.title.replace(/([a-h])([1-8])/g, (_, file, rank) => file + (9 - Number(rank)));
      mirrored.push({ ...task, title: title + ' · другой цвет', fen, solution: from + to + (promotion || ''), san: move.san, explanation });
    } catch { /* Skip positions that cannot be mirrored legally. */ }
  }
  return [...unique, ...mirrored];
}
