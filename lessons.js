/* Offline lesson data for the local chess trainer. No network/runtime dependency. */
(function (global) {
  "use strict";

  const content = {
    schemaVersion: 1,
    locale: "ru",
    pieceValuesCp: { pawn: 100, knight: 320, bishop: 330, rook: 500, queen: 900 },

    kingGambit: {
      id: "kings-gambit",
      title: "Королевский гамбит",
      eco: "C30–C39",
      startPgn: "1. e4 e5 2. f4",
      summary: "Белые отдают или предлагают пешку f4 ради темпа, открытой линии f и быстрого давления на f7.",
      principles: [
        "Компенсация существует только при быстром развитии: Nf3, Bc4, O-O и давление по линии f.",
        "После …exf4 ход Nf3 обычно важен: он развивает фигуру и не допускает ранний …Qh4+.",
        "Не пытайся немедленно вернуть пешку f4 ценой новых ходов ферзём: сначала мобилизуй фигуры.",
        "Ход f4 ослабляет диагональ h4–e1 и короля, поэтому каждый шах …Qh4+ нужно видеть заранее.",
        "Цель гамбита — инициатива, а не безусловный материальный выигрыш. Если атаки нет, у чёрных лишняя пешка."
      ],
      typicalMistakes: [
        {
          id: "kg-queen-chase",
          title: "Охота ферзём за пешкой",
          explanation: "Ранние Qf3/Qg4 тратят темпы и позволяют чёрным развиваться с нападением на ферзя.",
          correction: "Развивай Nf3 и Bc4; возвращай f4 только когда это совпадает с развитием или угрозой."
        },
        {
          id: "kg-qh4-check",
          title: "Пропущенный …Qh4+",
          explanation: "После f2–f4 диагональ к e1 ослаблена. Если конь ещё не на f3, шах часто мешает рокировке.",
          correction: "Перед каждым ходом после …exf4 проверь …Qh4+; в главной схеме играй Nf3."
        },
        {
          id: "kg-slow-development",
          title: "Атака без развития",
          explanation: "Пешечные толчки g4/h4 сами по себе не создают атаку, если слоны и ладьи не участвуют.",
          correction: "Считай, сколько твоих фигур реально атакует короля; обычно нужны минимум три."
        },
        {
          id: "kg-auto-sacrifice",
          title: "Автоматическая жертва",
          explanation: "Королевский гамбит не требует отдавать новые фигуры. Каждая следующая жертва должна иметь рассчитанное продолжение.",
          correction: "Перед жертвой найди форсированную серию шахов, взятий или возврат материала."
        }
      ],
      branches: [
        {
          id: "kg-accepted",
          name: "Принятый гамбит",
          moves: ["e4", "e5", "f4", "exf4", "Nf3"],
          pgn: "1. e4 e5 2. f4 exf4 3. Nf3",
          idea: "Белые не торопятся возвращать пешку: перекрывают …Qh4+, развивают коня и готовят d4/Bc4/O-O.",
          blackPlans: ["…g5 удерживает пешку и берёт пространство", "…d5 сразу бьёт по центру", "…d6 — крепкая защита Фишера"],
          whitePlan: ["Bc4", "O-O", "d4", "Bxf4 при удобном случае"]
        },
        {
          id: "kg-classical",
          name: "Классическая защита …g5",
          moves: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5"],
          pgn: "1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5",
          idea: "h4 подрывает цепь g5–f4. После …g4 конь идёт на e5, сохраняя давление и развитие.",
          warning: "Не играй Nxg5 без расчёта: ферзь d8 часто берёт g5 после размена."
        },
        {
          id: "kg-fischer",
          name: "Защита Фишера …d6",
          moves: ["e4", "e5", "f4", "exf4", "Nf3", "d6", "d4"],
          pgn: "1. e4 e5 2. f4 exf4 3. Nf3 d6 4. d4",
          idea: "Белые занимают центр и развивают слона c1. Давление строится через Bxf4, Nc3 и Qd2.",
          warning: "Не толкай g3 автоматически: вскрытие диагоналей возле короля требует расчёта."
        },
        {
          id: "kg-modern",
          name: "Современная защита …d5",
          moves: ["e4", "e5", "f4", "exf4", "Nf3", "d5", "exd5"],
          pgn: "1. e4 e5 2. f4 exf4 3. Nf3 d5 4. exd5",
          idea: "На центральный удар отвечай в центре. После размена не давай чёрным спокойно закончить развитие.",
          warning: "Игнорирование …d5 позволяет чёрным построить сильный пешечный центр."
        },
        {
          id: "kg-declined-bc5",
          name: "Отклонённый гамбит …Bc5",
          moves: ["e4", "e5", "f4", "Bc5", "Nf3"],
          pgn: "1. e4 e5 2. f4 Bc5 3. Nf3",
          idea: "Чёрные не берут пешку и давят на f2. Белые развиваются, готовят c3 и d4.",
          warning: "Не играй fxe5 без проверки …Qh4+ и давления на e4."
        },
        {
          id: "kg-falkbeer",
          name: "Контргамбит Фалькбеера",
          moves: ["e4", "e5", "f4", "d5", "exd5", "e4"],
          pgn: "1. e4 e5 2. f4 d5 3. exd5 e4",
          idea: "Чёрные сами жертвуют пешку ради темпа на коня. Белым важно подорвать e4 и закончить развитие.",
          whitePlan: ["d3", "Nc3", "Qe2", "dxe4 при удобном случае"],
          warning: "Не цепляйся за пешку d5, если из-за этого отстаёшь в развитии."
        }
      ],
      drills: [
        {
          id: "kg-d1",
          title: "Предложить гамбит",
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "white",
          prompt: "Сыграй Королевский гамбит.",
          bestMoves: ["f2f4"],
          san: "f4",
          success: "2.f4 предлагает пешку и открывает линию f. Теперь развитие важнее возврата материала.",
          retry: "Королевский гамбит начинается ходом пешки f2–f4."
        },
        {
          id: "kg-d2",
          title: "После принятия",
          fen: "rnbqkbnr/pppp1ppp/8/8/4Pp2/8/PPPP2PP/RNBQKBNR w KQkq - 0 3",
          side: "white",
          prompt: "Чёрные приняли гамбит. Развивайся и останови …Qh4+.",
          bestMoves: ["g1f3"],
          acceptableMoves: ["f1c4"],
          san: "Nf3",
          success: "3.Nf3 — главный практический ход: развитие с защитой от …Qh4+.",
          retry: "Сначала проверь шах …Qh4+. Какая фигура может закрыть это поле и развиться?"
        },
        {
          id: "kg-d3",
          title: "Подрыв цепи",
          fen: "rnbqkbnr/pppp1p1p/8/6p1/4Pp2/5N2/PPPP2PP/RNBQKB1R w KQkq - 0 4",
          side: "white",
          prompt: "Чёрные удерживают лишнюю пешку ходом …g5. Подорви цепь.",
          bestMoves: ["h2h4"],
          san: "h4",
          success: "4.h4! атакует основание цепи g5 и готовит hxg5.",
          retry: "Ищи пешечный подрыв пешки g5, которая защищает f4."
        },
        {
          id: "kg-d4",
          title: "Коню нужно поле",
          fen: "rnbqkbnr/pppp1p1p/8/8/4PppP/5N2/PPPP2P1/RNBQKB1R w KQkq - 0 5",
          side: "white",
          prompt: "Пешка g4 напала на коня. Найди активное поле.",
          bestMoves: ["f3e5"],
          san: "Ne5",
          success: "5.Ne5 сохраняет активного коня в центре и давление на f7/g4.",
          retry: "Не возвращай коня пассивно. Проверь центральное поле e5."
        },
        {
          id: "kg-d5",
          title: "Отклонённый гамбит",
          fen: "rnbqk1nr/pppp1ppp/8/2b1p3/4PP2/8/PPPP2PP/RNBQKBNR w KQkq - 1 3",
          side: "white",
          prompt: "Чёрные сыграли …Bc5 и давят на f2. Развивай фигуру.",
          bestMoves: ["g1f3"],
          san: "Nf3",
          success: "3.Nf3 развивает коня, защищает h4 и готовит c3–d4.",
          retry: "Не двигай ферзя. Выведи королевского коня."
        },
        {
          id: "kg-d6",
          title: "Контрудар в центре",
          fen: "rnbqkbnr/ppp2ppp/8/3pp3/4PP2/8/PPPP2PP/RNBQKBNR w KQkq - 0 3",
          side: "white",
          prompt: "Чёрные ответили …d5. Сначала разреши напряжение в центре.",
          bestMoves: ["e4d5"],
          san: "exd5",
          success: "3.exd5 — принципиальный ответ. После …e4 готовь d3/Nc3 и подрыв пешки.",
          retry: "Когда соперник бьёт по центру, сначала рассчитай центральные взятия."
        }
      ]
    },

    courses: [
      {
        id: 'smith-morra', title: 'Сицилианская защита · гамбит Смитa—Морры', studentSide: 'white', eco: 'B21', summary: 'Белые жертвуют пешку ради быстрого развития, открытых линий и давления на c7.', initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ideas: ['Темп развития', 'Открытая линия d', 'Давление на c7'], typicalMistakes: ['Возврат пешки ферзём', 'Игра без развития'], defenses: ['Чёрные могут принять гамбит и развиваться ходом …d6.'], traps: [], combinations: [], trainingPositions: [],
        tree: { root: 'sm-e4', nodes: [
          { id: 'sm-e4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'e2e4', alternatives: [], responses: [{ uci: 'c7c5', next: 'sm-d4' }], comment: 'Белые приглашают Сицилианскую защиту.', hint: 'Займи центр.', mistake: 'Без e4 нет гамбита.', tags: ['center'], evaluation: 0.2, key: false },
          { id: 'sm-d4', fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', move: 'd2d4', alternatives: [], responses: [{ uci: 'c5d4', next: 'sm-c3' }], comment: 'd4 немедленно вскрывает центр.', hint: 'Предложи центральную пешку.', mistake: 'Медленный ход даст чёрным развитие.', tags: ['center'], evaluation: 0.1, key: true },
          { id: 'sm-c3', fen: 'rnbqkbnr/pp1ppppp/8/8/3pP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3', move: 'c2c3', alternatives: [], responses: [{ uci: 'd4c3', next: 'sm-nxc3' }], comment: 'Смит—Морра: пешка предлагается ради темпов.', hint: 'Поддержи центр пешкой c.', mistake: 'Не возвращай пешку ферзём.', tags: ['gambit'], evaluation: 0, key: true },
          { id: 'sm-nxc3', fen: 'rnbqkbnr/pp1ppppp/8/8/4P3/2p5/PP3PPP/RNBQKBNR w KQkq - 0 4', move: 'b1c3', alternatives: [], responses: [{ uci: 'd7d6', next: 'sm-finish' }], comment: 'Конь возвращает пешку развитием и усиливает давление на d5.', hint: 'Возьми пешку фигурой.', mistake: 'Не трать темп на ферзя.', tags: ['development'], evaluation: 0.1, key: false },
          { id: 'sm-finish', fen: 'rnbqkbnr/pp2pppp/3p4/8/4P3/2N5/PP3PPP/R1BQKBNR w KQkq - 0 5', move: 'g1f3', alternatives: [], responses: [], comment: 'Дальше — Bc4, рокировка и давление на c7.', hint: 'Продолжай развитие.', mistake: 'Не играй на материал вместо инициативы.', tags: ['development'], evaluation: 0.1, key: false }
        ] }
      },
      {
        id: 'slav-defense', title: 'Славянская защита', studentSide: 'black', eco: 'D10', summary: 'Чёрные поддерживают центр пешкой c6 и развивают фигуры без блокировки слона c8.', initialFen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1', ideas: ['Поддержка d5', 'Развитие слона c8', 'Здоровая пешечная структура'], typicalMistakes: ['Раннее взятие без развития'], defenses: ['Сначала укрепи центр ходом …c6.'], traps: [], combinations: [], trainingPositions: [],
        tree: { root: 'sl-d5', nodes: [
          { id: 'sl-d5', fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1', move: 'd7d5', alternatives: [], responses: [{ uci: 'c2c4', next: 'sl-c6' }], comment: 'Чёрные отвечают на центр своим центром.', hint: 'Займи d5.', mistake: 'Пассивность отдаёт пространство.', tags: ['center'], evaluation: 0, key: false },
          { id: 'sl-c6', fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2', move: 'c7c6', alternatives: [], responses: [{ uci: 'g1f3', next: 'sl-nf6' }], comment: '…c6 поддерживает d5 и оставляет слона c8 свободным.', hint: 'Поддержи центральную пешку.', mistake: '…e6 запирает слона раньше времени.', tags: ['structure'], evaluation: 0, key: true },
          { id: 'sl-nf6', fen: 'rnbqkbnr/pp2pppp/2p5/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3', move: 'g8f6', alternatives: [], responses: [{ uci: 'b1c3', next: 'sl-dxc4' }], comment: 'Конь развивает давление на центр.', hint: 'Развей королевского коня.', mistake: 'Не гоняй пешки вместо развития.', tags: ['development'], evaluation: 0, key: false },
          { id: 'sl-dxc4', fen: 'rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 3 4', move: 'd5c4', alternatives: [], responses: [{ uci: 'a2a4', next: 'sl-finish' }], comment: 'Взятие на c4 временно снимает напряжение в центре.', hint: 'Возьми пешку c4.', mistake: 'Не держи центр любой ценой без расчёта.', tags: ['center'], evaluation: 0, key: false },
          { id: 'sl-finish', fen: 'rnbqkb1r/pp2pppp/2p2n2/8/P1pP4/2N2N2/1P2PPPP/R1BQKB1R b KQkq - 0 5', move: 'b7b6', alternatives: [], responses: [], comment: '…b6 укрепляет пешку c4 и готовит развитие слона.', hint: 'Поддержи пешку c4.', mistake: 'Не отдавай пешку без необходимости.', tags: ['development'], evaluation: 0, key: false }
        ] }
      },
      {
        id: 'london-system', title: 'Лондонская система', studentSide: 'white', eco: 'D02', summary: 'Надёжное развитие с Bf4, контролем e5 и гибким планом атаки.', initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ideas: ['Слон вне пешечной цепи', 'Контроль e5', 'Гибкий центр'], typicalMistakes: ['Автоматическая расстановка без реакции на …Qb6'], defenses: ['Против …c5 и …Qb6 оцени давление на b2.'], traps: [], combinations: [], trainingPositions: [],
        tree: { root: 'lo-d4', nodes: [
          { id: 'lo-d4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'd2d4', alternatives: [], responses: [{ uci: 'd7d5', next: 'lo-nf3' }], comment: 'Лондон начинается с контроля центра.', hint: 'Займи d4.', mistake: 'Без центра нет пространства.', tags: ['center'], evaluation: 0.1, key: false },
          { id: 'lo-nf3', fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', move: 'g1f3', alternatives: [], responses: [{ uci: 'g8f6', next: 'lo-bf4' }], comment: 'Конь поддерживает e5 и готовит спокойное развитие.', hint: 'Развей коня.', mistake: 'Не спеши с пешечными толчками.', tags: ['development'], evaluation: 0.1, key: false },
          { id: 'lo-bf4', fen: 'rnbqkb1r/ppp1pppp/5n2/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - 2 3', move: 'c1f4', alternatives: [], responses: [{ uci: 'e7e6', next: 'lo-e3' }], comment: 'Слон выходит до закрытия диагонали пешкой e3.', hint: 'Выведи ферзевого слона.', mistake: 'e3 раньше Bf4 запирает слона.', tags: ['development'], evaluation: 0.1, key: true },
          { id: 'lo-e3', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R w KQkq - 0 4', move: 'e2e3', alternatives: [], responses: [{ uci: 'f8d6', next: 'lo-finish' }], comment: 'Теперь e3 укрепляет d4 и открывает путь слону f1.', hint: 'Поддержи центр.', mistake: 'Не повторяй схему автоматически против давления на b2.', tags: ['structure'], evaluation: 0.1, key: false },
          { id: 'lo-finish', fen: 'rnbqk2r/ppp2ppp/3bpn2/3p4/3P1B2/4PN2/PPP2PPP/RN1QKB1R w KQkq - 1 5', move: 'f1d3', alternatives: [], responses: [], comment: 'Заверши развитие и выбери план: рокировка, c3 или атака на короля.', hint: 'Развей слона.', mistake: 'Не игнорируй конкретные угрозы ради схемы.', tags: ['development'], evaluation: 0.1, key: false }
        ] }
      },
      {
        id: 'tennison-icbm', title: 'Теннисонский гамбит · ловушка ICBM', studentSide: 'white', eco: 'B01',
        summary: 'Ловушка возникает в Скандинавской защите после неточной игры чёрных. Это не гарантированный выигрыш.',
        initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        ideas: ['Развитие с темпом', 'Отвлечение короля', 'Выгрыш ферзя после Bg6+'],
        typicalMistakes: ['Раннее …h6 против коня g5', 'Принятие жертвы без проверки диагонали d3–g6'],
        defenses: ['После 3.Ng5 ход …e6 лишает белых тактического темпа и позволяет спокойно развиваться.'], traps: ['ICBM: Nxf7!, Bg6+, Qxd8'], combinations: [], trainingPositions: [],
        tree: { root: 'tn-e4', nodes: [
          { id: 'tn-e4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'e2e4', alternatives: [], responses: [{ uci: 'd7d5', next: 'tn-nf3' }], comment: 'Входим в Скандинавскую защиту.', hint: 'Займи центр.', mistake: 'Без центра у белых нет инициативы.', tags: ['center'], evaluation: 0.2, key: false },
          { id: 'tn-nf3', fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', move: 'g1f3', alternatives: [], responses: [{ uci: 'd5e4', next: 'tn-ng5' }], comment: 'Конь атакует e5 и готовит активную игру.', hint: 'Развей королевского коня.', mistake: 'Пассивная защита пешки отдаёт темп.', tags: ['development'], evaluation: 0.1, key: false },
          { id: 'tn-ng5', fen: 'rnbqkbnr/ppp1pppp/8/8/4p3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', move: 'f3g5', alternatives: [], responses: [{ uci: 'g8f6', next: 'tn-d3' }, { uci: 'e7e6', next: 'tn-nxe4' }], comment: 'Конь g5 создаёт угрозы и проверяет подготовку чёрных.', hint: 'Ищи активное поле для коня.', mistake: 'Слабый ход не использует отставание чёрных в развитии.', tags: ['initiative'], evaluation: 0, key: true },
          { id: 'tn-d3', fen: 'rnbqkb1r/ppp1pppp/5n2/6N1/4p3/8/PPPP1PPP/RNBQKB1R w KQkq - 2 4', move: 'd2d3', alternatives: [], responses: [{ uci: 'e4d3', next: 'tn-bxd3' }], comment: 'Открываем диагональ для слона и предлагаем чёрным ещё одну пешку.', hint: 'Подорви пешку e4.', mistake: 'Немедленный отход коня упускает темп.', tags: ['gambit'], evaluation: 0, key: true },
          { id: 'tn-bxd3', fen: 'rnbqkb1r/ppp1pppp/5n2/6N1/8/3p4/PPP2PPP/RNBQKB1R w KQkq - 0 5', move: 'f1d3', alternatives: [], responses: [{ uci: 'h7h6', next: 'tn-nxf7' }], comment: 'Слон выходит с темпом на будущую диагональ g6.', hint: 'Верни пешку развитием фигуры.', mistake: 'Ферзь на d3 здесь только потеряет темп.', tags: ['development', 'diagonal'], evaluation: 0.1, key: false },
          { id: 'tn-nxf7', fen: 'rnbqkb1r/ppp1ppp1/5n1p/6N1/8/3B4/PPP2PPP/RNBQK2R w KQkq - 0 6', move: 'g5f7', alternatives: [], responses: [{ uci: 'e8f7', next: 'tn-bg6' }], comment: 'Nxf7! отвлекает короля и вскрывает диагональ слона.', hint: 'Ищи форсированную жертву с темпом.', mistake: 'Обычный отход коня позволяет чёрным закрепиться.', tags: ['sacrifice', 'deflection'], evaluation: 1.2, key: true },
          { id: 'tn-bg6', fen: 'rnbq1b1r/ppp1pkp1/5n1p/8/8/3B4/PPP2PPP/RNBQK2R w KQ - 0 7', move: 'd3g6', alternatives: [], responses: [{ uci: 'f7g6', next: 'tn-qxd8' }], comment: 'Bg6+ вынуждает короля закрыть путь к собственной ферзю.', hint: 'Дай шах по диагонали.', mistake: 'Поспешный Qxd8 оставляет белых без тактической развязки.', tags: ['check', 'deflection'], evaluation: 2.5, key: true },
          { id: 'tn-qxd8', fen: 'rnbq1b1r/ppp1p1p1/5nkp/8/8/8/PPP2PPP/RNBQK2R w KQ - 0 8', move: 'd1d8', alternatives: [], responses: [], comment: 'Qxd8 выигрывает ферзя. Ловушка сработала, но только из-за неточных ходов чёрных.', hint: 'Забери оставленную ферзя.', mistake: 'Не забывай проверить, чем защищена ферзь.', tags: ['queen-win'], evaluation: 7, key: true },
          { id: 'tn-nxe4', fen: 'rnbqkbnr/ppp2ppp/4p3/6N1/4p3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4', move: 'g5e4', alternatives: [], responses: [{ uci: 'c8d7', next: 'tn-defense-end' }], comment: 'Чёрные выбрали правильную защиту …e6. Белые возвращают пешку и переходят к обычному развитию.', hint: 'Забери пешку e4.', mistake: 'Продолжение атаки без тактики даст чёрным лишний темп.', tags: ['defense'], evaluation: 0, key: false },
          { id: 'tn-defense-end', fen: 'rn1qkbnr/pppb1ppp/4p3/8/4N3/8/PPPP1PPP/RNBQKB1R w KQkq - 1 5', move: 'd2d4', alternatives: [], responses: [], comment: 'Ловушка не сработала — это нормально. Развивайся и борись за центр.', hint: 'Продолжай развитие через центр.', mistake: 'Не пытайся форсировать несуществующую тактику.', tags: ['defense', 'center'], evaluation: 0, key: false }
        ] }
      },
      {
        id: 'kings-gambit-tree', title: 'Королевский гамбит', studentSide: 'white', eco: 'C30–C39',
        summary: 'Перенесённый учебный вариант: принятый Королевский гамбит.',
        initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        ideas: ['Развитие с темпом', 'Давление на f7', 'Защита от …Qh4+'],
        typicalMistakes: ['Охота ферзём за пешкой', 'Игнорирование шаха …Qh4+'],
        defenses: ['После 2.f4 чёрные могут принять гамбит ходом …exf4.'], traps: [], combinations: ['kg-central-break'], trainingPositions: ['kg-d1', 'kg-d2'],
        tree: {
          root: 'kg-tree-e4',
          nodes: [
            { id: 'kg-tree-e4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'e2e4', alternatives: [], responses: [{ uci: 'e7e5', next: 'kg-tree-f4' }], comment: 'Белые занимают центр.', hint: 'Начни с пешки короля.', mistake: 'Без центра гамбит не имеет опоры.', tags: ['center'], evaluation: 0.2, key: false },
            { id: 'kg-tree-f4', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', move: 'f2f4', alternatives: [], responses: [{ uci: 'e5f4', next: 'kg-tree-nf3' }], comment: 'Королевский гамбит предлагает пешку ради темпа и открытой линии f.', hint: 'Подумай, какая пешка поддерживает e4.', mistake: 'Пассивный ход отдаёт инициативу чёрным.', tags: ['gambit', 'initiative'], evaluation: 0.1, key: true },
            { id: 'kg-tree-nf3', fen: 'rnbqkbnr/pppp1ppp/8/8/4Pp2/8/PPPP2PP/RNBQKBNR w KQkq - 0 3', move: 'g1f3', alternatives: ['f1c4'], responses: [{ uci: 'g7g5', next: 'kg-tree-h4' }], comment: 'Конь развивается и закрывает диагональ для …Qh4+.', hint: 'Развей фигуру с защитой короля.', mistake: 'Ранний поиск пешки f4 оставит короля в центре.', tags: ['development', 'king-safety'], evaluation: 0, key: true },
            { id: 'kg-tree-h4', fen: 'rnbqkbnr/pppp1p1p/8/6p1/4Pp2/5N2/PPPP2PP/RNBQKB1R w KQkq - 0 4', move: 'h2h4', alternatives: [], responses: [], comment: 'Подрыв h4 атакует основание пешечной цепи.', hint: 'Атакуй пешку g5.', mistake: 'Отступление коня сейчас потеряет темп.', tags: ['pawn-break'], evaluation: 0.1, key: true }
          ]
        }
      }
    ],

    combinationLessons: [
      {
        id: 'kg-central-break',
        opening: 'Королевский гамбит',
        title: 'Принятый гамбит: удар в центре',
        studentSide: 'white',
        initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        idea: 'Белые предлагают пешку f ради темпа и линий. Когда чёрные берут её, нельзя забывать о центре.',
        opponentMistake: '3…d5 без достаточного развития позволяет белым вскрыть центр с темпом.',
        correctDefense: 'После 3.Nf3 чёрным практичнее развиваться и беречь короля; центральный удар требует точного расчёта.',
        result: 'Тактическая развязка: 4.exd5 вскрывает центр и сохраняет инициативу белых.',
        moves: [
          { uci: 'e2e4', note: 'Белые занимают центр.' },
          { uci: 'e7e5', note: 'Чёрные отвечают симметрично.' },
          { uci: 'f2f4', note: 'Королевский гамбит: пешка предлагается ради инициативы.', key: true },
          { uci: 'e5f4', note: 'Гамбит принят — чёрные забирают пешку.' },
          { uci: 'g1f3', note: 'Развитие и защита от шаха …Qh4+.' },
          { uci: 'd7d5', note: 'Типовой центральный контрудар.' },
          { uci: 'e4d5', note: 'Ключевой ход: белые вскрывают центр.', key: true }
        ]
      },
      {
        id: 'legalls-mate',
        opening: 'Итальянская партия',
        title: 'Мат Легаля',
        studentSide: 'white',
        initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        idea: 'Белые развивают фигуры и используют связку коня f3 как приманку для чёрного слона.',
        opponentMistake: '5…Bh5 сохраняет слона на линии, а после 6.Nxe5! чёрные жадно берут ферзя и остаются без защиты короля.',
        correctDefense: 'После 6.Nxe5 чёрным нельзя брать ферзя: нужно защитить f7 и не открывать короля.',
        result: 'Мат: 8.Nd5# — конь, слон и пешка f7 перекрывают все поля короля.',
        moves: [
          { uci: 'e2e4', note: 'Белые занимают центр.' }, { uci: 'e7e5', note: 'Чёрные отвечают симметрично.' },
          { uci: 'g1f3', note: 'Конь развивает атаку на e5.' }, { uci: 'b8c6', note: 'Чёрные защищают пешку.' },
          { uci: 'f1c4', note: 'Слон смотрит на уязвимое поле f7.' }, { uci: 'd7d6', note: 'Чёрные ограничивают центр.' },
          { uci: 'b1c3', note: 'Вторая фигура подключается к атаке.' }, { uci: 'c8g4', note: 'Слон связывает коня с ферзём.' },
          { uci: 'h2h3', note: 'Белые спрашивают слона.' }, { uci: 'g4h5', note: 'Ошибка: слон остаётся на опасной диагонали.' },
          { uci: 'f3e5', note: 'Ключевая жертва: белые отвлекают защитника и открывают линии.', key: true },
          { uci: 'h5d1', note: 'Чёрные берут ферзя — решающая жадность.' },
          { uci: 'c4f7', note: 'Шах слоном вынуждает короля выйти.' }, { uci: 'e8e7', note: 'Единственное поле короля.' },
          { uci: 'c3d5', note: 'Мат Легаля: конь завершает сеть.', key: true }
        ]
      }
    ],

    gameLessons: [
      {
        id: "svT8D4iV",
        title: "dima8ey — Schachladze",
        source: "https://lichess.org/game/svT8D4iV",
        result: "0-1",
        playerColor: "white",
        theme: "Сначала ответь на угрозу соперника, затем проводи свой план",
        positions: [
          {
            moveNumber: 2,
            fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
            played: "d1h5",
            playedSan: "Qh5?!",
            bestMoves: ["g1f3", "b1c3", "f1c4"],
            bestSan: "Nf3",
            category: "development",
            prompt: "Начни развитие и создай угрозу пешке e5.",
            explanation: "Qh5 не проигрывает сразу, но заставляет снова ходить ферзём и не развивает фигуры. Nf3 естественно атакует e5.",
            rule: "В дебюте новый темп обычно трать на новую фигуру, если нет конкретной тактики."
          },
          {
            moveNumber: 7,
            fen: "rn2k2r/ppp1bppp/3pbn2/4p3/4P3/2N2N2/PPPP1PPP/R1B1KB1R w KQkq - 4 7",
            played: "f3g5",
            playedSan: "Ng5?!",
            bestMoves: ["d2d4", "f1b5", "h2h3"],
            bestSan: "d4",
            category: "center",
            prompt: "Укрепи центр вместо повторного хода развитой фигурой.",
            explanation: "Ng5 не создаёт реальной угрозы f7 и даёт чёрным темп на развитие. d4 занимает центр и вскрывает слона c1.",
            rule: "Ранняя атака одной фигурой работает только при конкретной форсированной угрозе."
          },
          {
            moveNumber: 11,
            fen: "2kr3r/pppnb1p1/3ppn1p/4p1B1/4P3/2NP4/PPP2PPP/R3KB1R w KQ - 0 11",
            played: "g5f6",
            playedSan: "Bxf6?!",
            bestMoves: ["g5d2", "g5e3", "g5c1"],
            bestSan: "Bd2",
            category: "bishop-pair",
            prompt: "Сохрани слона: размен не даёт конкретного выигрыша.",
            explanation: "Bxf6 отдаёт активного слона за коня и помогает чёрным открыть линию g. Удвоенные пешки здесь дают чёрным пространство и центр.",
            rule: "Не порти структуру соперника автоматически: оцени, кто получит открытые линии и пару слонов."
          },
          {
            moveNumber: 13,
            fen: "2kr3r/pppnb3/3pp2p/4pp2/4P3/2NP4/PPP2PPP/2KR1B1R w - - 0 13",
            played: "a2a3",
            playedSan: "a3?",
            bestMoves: ["e4f5"],
            acceptableMoves: ["g2g3", "f2f4"],
            bestSan: "exf5!",
            category: "missed-threat",
            prompt: "Чёрные сыграли …f5 и атаковали e4. Ответь в центре.",
            explanation: "a3 решает несуществующую проблему. После …f5 сначала нужно рассчитать exf5 и другие ответы на удар по e4.",
            rule: "Перед своим планом назови, что изменил последний ход соперника."
          },
          {
            moveNumber: 16,
            fen: "2kr3r/ppp1b3/4pn1p/3pp3/4P3/P1N2P2/1PP3PP/2KR1B1R w - - 0 16",
            played: "c3b5",
            playedSan: "Nb5?",
            bestMoves: ["e4d5"],
            acceptableMoves: ["g2g3", "c1b1"],
            bestSan: "exd5!",
            category: "center",
            prompt: "После …d5 центр снова атакован. Разреши напряжение.",
            explanation: "Nb5 уводит фигуру на фланг, пока чёрные вскрывают центр. exd5 сохраняет контроль и не отдаёт инициативу.",
            rule: "На пешечный прорыв в центре сначала проверь все взятия в центре."
          },
          {
            moveNumber: 20,
            fen: "2kr4/pp2b3/2p1p2p/4p3/4P1n1/P1N5/1PP3PP/2K2B1R w - - 2 20",
            played: "h2h3",
            playedSan: "h3?",
            bestMoves: ["f1c4", "f1e2"],
            bestSan: "Bc4!",
            category: "outpost",
            prompt: "Прежде чем прогонять коня, проверь его лучшее поле отхода.",
            explanation: "После h3 конь получает прекрасный форпост e3. Bc4 развивает последнюю фигуру и не улучшает коня соперника.",
            rule: "Атакуя фигуру пешкой, обязательно найди её сильнейшее поле отхода."
          },
          {
            moveNumber: 22,
            fen: "2kr4/pp6/2p1p2p/4p1b1/4P3/P1N1n2P/1PP1B1P1/2K4R w - - 3 22",
            played: "g2g4",
            playedSan: "g4?",
            bestMoves: ["c1b1"],
            acceptableMoves: ["h3h4", "e2f3"],
            bestSan: "Kb1!",
            category: "king-safety",
            prompt: "Заметь диагональ слон g5 — конь e3 — король c1.",
            explanation: "После g4? следует …Nxg4+: конь уходит с e3 и открывает шах слона по диагонали. Kb1 заранее снимает этот мотив.",
            rule: "Перед пешечным ходом у короля проверь, какую линию он открывает."
          },
          {
            moveNumber: 25,
            fen: "2kr4/pp6/2p1p2p/4p3/4Pb1P/P1N1n3/1PP1B3/1K5R w - - 1 25",
            played: "b2b4",
            playedSan: "b4?",
            bestMoves: ["h1g1"],
            acceptableMoves: ["e2d3", "h1e1"],
            bestSan: "Rg1!",
            category: "activation",
            prompt: "Активируй единственную ладью и создай встречную угрозу.",
            explanation: "b4 ослабляет короля и не создаёт угрозы. Rg1 включает ладью с идеей Rg8+ и заставляет чёрных реагировать.",
            rule: "В худшей позиции ищи активную контригру, а не новые пешечные слабости."
          },
          {
            moveNumber: 26,
            fen: "2k5/pp6/2p1p2p/4p3/1P2Pb1P/P1N1n3/2PrB3/1K5R w - - 1 26",
            played: "e2f3",
            playedSan: "Bf3?",
            bestMoves: ["h1c1"],
            acceptableMoves: ["e2d3", "e2d1"],
            bestSan: "Rc1!",
            category: "invasion",
            prompt: "Чёрная ладья ворвалась на второй ряд. Останови её активно.",
            explanation: "Bf3 оставляет c2 без защиты, после чего конь собирает пешки с шахами. Rc1 нападает на ладью d2 и ограничивает вторжение.",
            rule: "Вражескую ладью на второй горизонтали сначала ограничь, атакуй или размени."
          },
          {
            moveNumber: 40,
            fen: "8/8/3kp2p/pK2p2P/4PbB1/1p6/8/8 w - - 0 40",
            played: "b5a5",
            playedSan: "Kxa5??",
            bestMoves: ["g4d1", "g4e2"],
            bestSan: "Bd1!",
            category: "passed-pawn",
            prompt: "Пешка b3 близка к превращению. Построй блокаду до взятия пешек.",
            explanation: "Kxa5 позволяет …b2 и превращение уже не остановить. После Bd1! на …b2 следует Bc2, контролируя b1.",
            rule: "Сначала останови опасную проходную, потом собирай пешки на другом фланге."
          }
        ]
      }
    ],

    explanationRules: [
      {
        id: "mate-or-forced",
        priority: 100,
        triggerHint: "Ход допускает форсированный мат или сам упускает форсированный мат.",
        title: "Форсированная угроза",
        template: "После {played} соперник получает форсированную последовательность: {line}. Сначала проверяй все шахи, взятия и прямые угрозы.",
        coachQuestion: "Какие шахи есть у соперника после твоего хода?"
      },
      {
        id: "material-loss",
        priority: 90,
        triggerHint: "Потеря материала не менее пешки; отдельно отметить незашищённую или перегруженную фигуру.",
        title: "Потеря материала",
        template: "Ход {played} теряет {material}. Ключевой ответ — {reply}. Перед ходом проверь, сколько раз атакована и защищена каждая участвующая фигура.",
        coachQuestion: "Что останется без защиты после обменов?"
      },
      {
        id: "missed-threat",
        priority: 85,
        triggerHint: "Последний ход соперника создал атаку/угрозу, а сыгранный ход её игнорирует.",
        title: "Игнорирование угрозы",
        template: "Последний ход соперника изменил позицию: {threat}. Ход {played} этого не решает; практичнее {best}.",
        coachQuestion: "Что именно изменил последний ход соперника?"
      },
      {
        id: "king-safety",
        priority: 80,
        triggerHint: "Пешечный ход возле короля открывает линию/диагональ, убирает защитника или допускает шах с темпом.",
        title: "Безопасность короля",
        template: "Ход {played} ослабляет {squaresOrLine}. После {reply} король оказывается под атакой. Сначала сними тактический мотив ходом {best}.",
        coachQuestion: "Какую линию или клетку возле короля открывает этот пешечный ход?"
      },
      {
        id: "passed-pawn",
        priority: 78,
        triggerHint: "Проходная достигла 3-й/6-й горизонтали и ход не контролирует поле превращения.",
        title: "Опасная проходная",
        template: "Проходная {pawnSquare} находится в {steps} шагах от превращения. Ход {played} слишком медленный; сначала нужна блокада {best}.",
        coachQuestion: "Если соперник просто двинет проходную, успеешь ли ты её остановить?"
      },
      {
        id: "center-break",
        priority: 70,
        triggerHint: "Соперник ударил пешкой в центр, а игрок сделал фланговый или медленный ход без расчёта разменов.",
        title: "Удар по центру",
        template: "После {lastMove} центр требует немедленного решения. Ход {played} уходит на фланг; сначала рассчитай {best} и все центральные взятия.",
        coachQuestion: "Какие взятия в центре доступны прямо сейчас?"
      },
      {
        id: "outpost",
        priority: 68,
        triggerHint: "Пешка атакует фигуру, но отправляет её на защищённое продвинутое поле, откуда её нельзя выгнать пешкой.",
        title: "Подаренный форпост",
        template: "Ход {played} не прогоняет фигуру по-настоящему: она получает сильное поле {outpost}. Лучше {best}, сохраняя контроль этого поля.",
        coachQuestion: "Куда уйдёт атакованная фигура и сможешь ли ты потом её прогнать?"
      },
      {
        id: "development",
        priority: 60,
        triggerHint: "До рокировки повторный ход ферзём/развитой фигурой без конкретной выгоды; неразвиты две и более лёгкие фигуры.",
        title: "Отставание в развитии",
        template: "Ход {played} тратит темп, пока {undeveloped} ещё не участвуют в игре. Ход {best} развивает фигуру и решает задачу позиции.",
        coachQuestion: "Можно ли тем же ходом развить новую фигуру и создать угрозу?"
      },
      {
        id: "activation",
        priority: 55,
        triggerHint: "В плохой позиции игрок делает пешечный ход без угрозы, пока ладья/ферзь могут войти в игру с темпом.",
        title: "Недостаток активности",
        template: "Ход {played} не заставляет соперника отвечать. {best} активирует {piece} и создаёт конкретную угрозу {threat}.",
        coachQuestion: "Какой ход заставит соперника реагировать?"
      },
      {
        id: "engine-only",
        priority: 10,
        triggerHint: "Существенная потеря оценки, но ни одно конкретное правило не сработало.",
        title: "Неточность расчёта",
        template: "После {played} оценка меняется с {beforeEval} на {afterEval}. Сравни с {best}: {line}.",
        coachQuestion: "Какой ответ соперника ты не учёл?"
      }
    ],

    qualityBands: [
      { maxCentipawnLoss: 20, id: "best", label: "Лучший ход", tone: "positive" },
      { maxCentipawnLoss: 60, id: "good", label: "Хороший ход", tone: "positive" },
      { maxCentipawnLoss: 120, id: "inaccuracy", label: "Неточность", tone: "warning" },
      { maxCentipawnLoss: 250, id: "mistake", label: "Ошибка", tone: "danger" },
      { maxCentipawnLoss: 100000, id: "blunder", label: "Грубая ошибка", tone: "danger" }
    ],

    feedbackPolicy: {
      revealBestBeforeAttempt: false,
      showEvaluationBeforeAttempt: false,
      afterAttempt: ["quality", "evaluationSwing", "explanation", "bestMove", "principalVariation"],
      acceptableMoveMessage: "Ход играбельный. Сравни его идею с самым точным продолжением.",
      lostPositionNote: "В уже проигранной позиции оценка отдельных ходов нестабильна; важнее практическое сопротивление и создание проблем.",
      wonPositionNote: "В выигранной позиции приоритет — безопасность, ограничение контригры и простая реализация."
    }
  };

  content.courses.push(
    {
      id: 'white-e4-basics', title: '1.e4 · открытые дебюты', studentSide: 'white', eco: 'C20',
      summary: '1.e4 открывает линии ферзю и слону f1, занимает центр и сразу готовит быстрое развитие.',
      ideas: ['Контроль d5 и f5', 'Быстрое развитие', 'Рокировка'], typicalMistakes: ['Ранние ходы ферзём'], defenses: ['Сначала развивай фигуры, затем атакуй.'], traps: [], combinations: [], trainingPositions: [],
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      tree: { root: 'we4-e4', nodes: [
        { id: 'we4-e4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'e2e4', alternatives: [], responses: [{ uci: 'e7e5', next: 'we4-nf3' }], comment: 'e4 занимает центр, открывает диагонали ферзю и слону f1.', hint: 'Займи центр пешкой e.', mistake: 'Фланговый ход не использует преимущество первого темпа.', tags: ['center'], evaluation: 0.2, key: true },
        { id: 'we4-nf3', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', move: 'g1f3', alternatives: ['b1c3'], responses: [{ uci: 'b8c6', next: 'we4-bb5' }], comment: 'Nf3 развивает фигуру, атакует e5 и готовит рокировку.', hint: 'Развей коня с нападением на центр.', mistake: 'Не выводи ферзя раньше лёгких фигур.', tags: ['development'], evaluation: 0.2, key: false },
        { id: 'we4-bb5', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', move: 'f1b5', alternatives: [], responses: [{ uci: 'a7a6', next: 'we4-castle' }], comment: 'Bb5 связывает коня c6 и создаёт давление на центр.', hint: 'Выведи слона с темпом.', mistake: 'Не повторяй один и тот же ход без конкретной идеи.', tags: ['development'], evaluation: 0.2, key: false },
        { id: 'we4-castle', fen: 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', move: 'e1g1', alternatives: [], responses: [], comment: 'Рокировка убирает короля из центра и соединяет ладьи.', hint: 'Обеспечь безопасность короля.', mistake: 'Атака без рокировки часто оставляет короля в центре.', tags: ['king-safety'], evaluation: 0.2, key: true }
      ] }
    },
    {
      id: 'white-d4-basics', title: '1.d4 · ферзевый гамбит', studentSide: 'white', eco: 'D06',
      summary: '1.d4 строит устойчивый центр. После c4 белые давят на пешку d5 и развивают фигуры за центральным щитом.',
      ideas: ['Давление на d5', 'Пешечный центр', 'Развитие слона c1'], typicalMistakes: ['Закрыть слона c1 ходом e3 слишком рано'], defenses: ['Сначала реши, куда выводить слона c1.'], traps: [], combinations: [], trainingPositions: [],
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      tree: { root: 'wd4-d4', nodes: [
        { id: 'wd4-d4', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: 'd2d4', alternatives: [], responses: [{ uci: 'd7d5', next: 'wd4-c4' }], comment: 'd4 занимает центральное поле и открывает диагональ слону c1.', hint: 'Займи d4.', mistake: 'Без центра белые теряют инициативу первого хода.', tags: ['center'], evaluation: 0.15, key: true },
        { id: 'wd4-c4', fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', move: 'c2c4', alternatives: [], responses: [{ uci: 'e7e6', next: 'wd4-nc3' }], comment: 'c4 предлагает пешку ради давления на d5 — это идея ферзевого гамбита.', hint: 'Атакуй пешку d5.', mistake: 'Не защищай d4 пассивно, когда можно бороться за центр.', tags: ['center'], evaluation: 0.15, key: true },
        { id: 'wd4-nc3', fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3', move: 'b1c3', alternatives: ['g1f3'], responses: [{ uci: 'g8f6', next: 'wd4-bg5' }], comment: 'Nc3 усиливает центр и готовит развитие остальных фигур.', hint: 'Развей коня к центру.', mistake: 'Не торопись с ферзём: лёгкие фигуры должны выйти первыми.', tags: ['development'], evaluation: 0.15, key: false },
        { id: 'wd4-bg5', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4', move: 'c1g5', alternatives: [], responses: [{ uci: 'f8e7', next: 'wd4-e3' }], comment: 'Bg5 связывает коня f6 и развивает слона до закрытия центра.', hint: 'Развей слона с идеей.', mistake: 'Не запирай слона c1 ходом e3 до его развития.', tags: ['development'], evaluation: 0.15, key: true },
        { id: 'wd4-e3', fen: 'rnbqk2r/ppp1bppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR w KQkq - 4 5', move: 'e2e3', alternatives: [], responses: [], comment: 'e3 укрепляет d4 и открывает путь слону f1. Дальше — Nf3 и рокировка.', hint: 'Укрепи центр.', mistake: 'Не забывай о безопасности короля после развития.', tags: ['structure'], evaluation: 0.15, key: false }
      ] }
    },
    {
      id: 'black-e4-basics', title: 'Против 1.e4 · открытая игра', studentSide: 'black', eco: 'C20',
      summary: 'Ответ …e5 сразу борется за центр. Чёрные развивают коня, не отставая в темпах, и готовят рокировку.',
      ideas: ['Контроль центра', 'Развитие коня b8', 'Безопасность короля'], typicalMistakes: ['Защищать e5 только пешками'], defenses: ['Развивай фигуры и отвечай на угрозы по центру.'], traps: [], combinations: [], trainingPositions: [],
      initialFen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      tree: { root: 'be4-e5', nodes: [
        { id: 'be4-e5', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', move: 'e7e5', alternatives: [], responses: [{ uci: 'g1f3', next: 'be4-nc6' }], comment: '…e5 зеркально борется за центр и открывает диагонали фигурам.', hint: 'Ответь на e4 центральной пешкой.', mistake: 'Пассивная защита отдаёт белым пространство.', tags: ['center'], evaluation: 0, key: true },
        { id: 'be4-nc6', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', move: 'b8c6', alternatives: [], responses: [{ uci: 'f1b5', next: 'be4-a6' }], comment: '…Nc6 защищает e5 и выводит фигуру к центру.', hint: 'Развей ферзевого коня.', mistake: 'Не двигай одну пешку много раз вместо развития.', tags: ['development'], evaluation: 0, key: false },
        { id: 'be4-a6', fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', move: 'a7a6', alternatives: [], responses: [{ uci: 'b5a4', next: 'be4-nf6' }], comment: '…a6 спрашивает слона и готовит пространство на ферзевом фланге.', hint: 'Спроси слона b5.', mistake: 'Не позволяй связке длиться без плана.', tags: ['development'], evaluation: 0, key: false },
        { id: 'be4-nf6', fen: 'r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4', move: 'g8f6', alternatives: [], responses: [], comment: '…Nf6 завершает развитие лёгких фигур и усиливает давление на e4.', hint: 'Развей коня к центру.', mistake: 'Не начинай фланговую атаку, пока король в центре.', tags: ['development'], evaluation: 0, key: true }
      ] }
    },
    {
      id: 'black-d4-basics', title: 'Против 1.d4 · ферзевый гамбит', studentSide: 'black', eco: 'D06',
      summary: '…d5 удерживает равновесие в центре. На c4 чёрные поддерживают центр ходом …e6 и развивают коня f6.',
      ideas: ['Равный центр', 'Поддержка d5', 'Спокойное развитие'], typicalMistakes: ['Раннее взятие на c4 без плана'], defenses: ['Сначала закончи развитие, затем решай судьбу центра.'], traps: [], combinations: [], trainingPositions: [],
      initialFen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
      tree: { root: 'bd4-d5', nodes: [
        { id: 'bd4-d5', fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1', move: 'd7d5', alternatives: [], responses: [{ uci: 'c2c4', next: 'bd4-e6' }], comment: '…d5 занимает центр и не даёт белым построить его без сопротивления.', hint: 'Оспорь d4.', mistake: 'Пассивность даёт белым слишком много пространства.', tags: ['center'], evaluation: 0, key: true },
        { id: 'bd4-e6', fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2', move: 'e7e6', alternatives: [], responses: [{ uci: 'b1c3', next: 'bd4-nf6' }], comment: '…e6 поддерживает d5 и открывает диагональ ферзевому слону.', hint: 'Поддержи пешку d5.', mistake: 'Не бери c4 автоматически: сначала оцени развитие.', tags: ['structure'], evaluation: 0, key: true },
        { id: 'bd4-nf6', fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3', move: 'g8f6', alternatives: [], responses: [{ uci: 'c1g5', next: 'bd4-be7' }], comment: '…Nf6 развивает фигуру и усиливает контроль над e4.', hint: 'Развей коня f6.', mistake: 'Не выводи ферзя, пока лёгкие фигуры стоят дома.', tags: ['development'], evaluation: 0, key: false },
        { id: 'bd4-be7', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - 3 4', move: 'f8e7', alternatives: [], responses: [], comment: '…Be7 снимает связку и готовит рокировку. План — O-O и c5 в подходящий момент.', hint: 'Сними связку и приготовь рокировку.', mistake: 'Не отвечай на связку лишними пешечными ходами.', tags: ['king-safety'], evaluation: 0, key: true }
      ] }
    }
  );

  content.openingCatalog = [
    { side: 'white', title: 'Королевская пешка', moves: '1.e4', description: 'Самый прямой путь к открытым линиям, развитию и игре за центр.', plan: 'Nf3, Bc4/Bb5, рокировка; давить на e5.', courseId: 'white-e4-basics' },
    { side: 'white', title: 'Ферзевая пешка', moves: '1.d4', description: 'Структурная игра за центр с давлением на d5 и пространством.', plan: 'c4, Nc3/Nf3, развить слона и рокироваться.', courseId: 'white-d4-basics' },
    { side: 'white', title: 'Королевский гамбит', moves: '1.e4 e5 2.f4', description: 'Острый гамбит ради темпа, открытых линий и атаки на f7.', plan: 'Nf3, Bc4, рокировка и быстрый вывод фигур.', courseId: 'kings-gambit-tree' },
    { side: 'white', title: 'Гамбит Смитa—Морры', moves: '1.e4 c5 2.d4', description: 'Ответ против Сицилианской: белые отдают пешку за развитие.', plan: 'c3, Nxc3, Bc4 и давление на c7.', courseId: 'smith-morra' },
    { side: 'white', title: 'Лондонская система', moves: '1.d4, Bf4', description: 'Надёжная расстановка с понятным развитием и контролем e5.', plan: 'Nf3, Bf4, e3, Bd3, рокировка.', courseId: 'london-system' },
    { side: 'white', title: 'Английское начало', moves: '1.c4', description: 'Гибкий фланговый вход в ферзевые и сицилианские структуры.', plan: 'Контролировать d5 и выбирать структуру по ответу чёрных.' },
    { side: 'white', title: 'Дебют Рети', moves: '1.Nf3', description: 'Гибкое начало: белые не раскрывают пешечную структуру сразу.', plan: 'Подготовить c4 или d4 в зависимости от ответа чёрных.' },
    { side: 'black', title: 'Открытая игра против e4', moves: '1.e4 e5', description: 'Классический ответ: чёрные сразу оспаривают центр и развиваются.', plan: 'Nc6, Nf6, развить слона и рокироваться.', courseId: 'black-e4-basics' },
    { side: 'black', title: 'Сицилианская защита', moves: '1.e4 c5', description: 'Несимметричный ответ на e4: чёрные борются за d4 пешкой c.', plan: 'Давить на d4, развиваться и не отставать в центре.' },
    { side: 'black', title: 'Французская защита', moves: '1.e4 e6', description: 'Крепкая структура и контрудар …c5 или …f6 против центра белых.', plan: '…d5, подорвать центр и решить проблему слона c8.' },
    { side: 'black', title: 'Каро-Канн', moves: '1.e4 c6', description: 'Надёжная защита: …d5 с возможностью вывести слона до …e6.', plan: '…d5, …Bf5, развить фигуры без лишних слабостей.' },
    { side: 'black', title: 'Ферзевый гамбит', moves: '1.d4 d5', description: 'Прямой ответ на d4: равновесие в центре и спокойное развитие.', plan: '…e6, Nf6, Be7 и рокировка.', courseId: 'black-d4-basics' },
    { side: 'black', title: 'Славянская защита', moves: '1.d4 d5 2.c4 c6', description: 'Чёрные поддерживают d5 и сохраняют свободу слона c8.', plan: 'Nf6, Bf5/Bg4 или …dxc4 по ситуации.', courseId: 'slav-defense' },
    { side: 'black', title: 'Индийские защиты', moves: '1.d4 Nf6', description: 'Гибкая группа систем против d4: чёрные допускают центр, чтобы затем атаковать его.', plan: 'Выбрать …g6 или …e6 и бить по центру белых.' }
  ];

  global.ChessTrainerLessons = Object.freeze(content);
})(window);
