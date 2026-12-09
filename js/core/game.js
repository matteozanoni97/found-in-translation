import { CATEGORIES, DEFAULTS, EXTRA_TIME, LEVELS, LIMITS, scoreFor } from './rules.js';

export const SCHEMA = 1;

function shuffle(values, random) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function makeCatalog(cards, jokers) {
  return {
    cards: Object.fromEntries(cards.map(card => [card.id, card])),
    jokers: Object.fromEntries(jokers.map(joker => [joker.id, joker])),
    levels: Object.fromEntries(LEVELS.map(level => [
      level, cards.filter(card => card.level === level).map(card => card.id),
    ])),
    jokerIds: jokers.map(joker => joker.id),
  };
}

function bounded(value, min, max, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : fallback;
}

export function newGame(config, catalog, random = Math.random) {
  const jokers = bounded(config.jokers, 0, LIMITS.jokers, DEFAULTS.jokers);
  return {
    schema: SCHEMA,
    players: [0, 1].map(index => {
      const player = config.players?.[index];
      return {
        name: player?.name?.trim().slice(0, LIMITS.name) || `Player ${index + 1}`,
        level: LEVELS.includes(player?.level) ? player.level : LEVELS[0],
        score: 0,
        played: 0,
        jokers,
      };
    }),
    turns: bounded(config.turns, 1, LIMITS.turns, DEFAULTS.turns),
    extra: 0,
    active: 0,
    phase: 'handoff',
    decks: Object.fromEntries(LEVELS.map(level => [level, shuffle(catalog.levels[level], random)])),
    jokerDeck: shuffle(catalog.jokerIds, random),
    turn: null,
    beforeTurn: null,
    undo: null,
    last: null,
  };
}

function snapshot(game) {
  const { undo, beforeTurn, ...state } = game;
  return state;
}

function drawCard(game, catalog, random) {
  const { level } = game.players[game.active];
  const pile = game.decks[level].length ? game.decks[level] : shuffle(catalog.levels[level], random);
  const [id, ...rest] = pile;
  return {
    ...game,
    decks: { ...game.decks, [level]: rest },
    turn: {
      id, joker: null, lost: false, retry: false, deadline: null, draft: 0,
      seconds: CATEGORIES[catalog.cards[id].category].seconds,
    },
  };
}

export function canDrawJoker(game) {
  return game.phase === 'card' && !game.turn.joker && game.players[game.active].jokers > 0;
}

function drawJoker(game, catalog, random) {
  const pile = game.jokerDeck.length ? game.jokerDeck : shuffle(catalog.jokerIds, random);
  const [joker, ...jokerDeck] = pile;
  const players = game.players.map((player, index) =>
    index === game.active ? { ...player, jokers: player.jokers - 1 } : player);
  let next = { ...game, players, jokerDeck };

  if (joker === 'not-today') next = drawCard(next, catalog, random);
  const turn = { ...next.turn, joker };

  if (joker === 'time-machine') {
    if (turn.seconds === null) turn.lost = true;
    else turn.seconds += EXTRA_TIME;
  }
  return { ...next, turn };
}

export function actingPlayer(game) {
  return game.turn?.joker === 'switch' ? 1 - game.active : game.active;
}

export function canUndo(game) {
  return !!game.undo && ['handoff', 'tie', 'result'].includes(game.phase);
}

function finishTurn(game, baseScore, passed = false) {
  const { active, turn } = game;
  const joker = turn.joker;
  const score = joker === 'double-trouble' ? baseScore * 2 : baseScore;
  const players = game.players.map((player, index) => ({
    ...player,
    score: player.score + (index === active || joker === 'together' ? score : 0),
    played: player.played + Number(index === active),
  }));
  const complete = players.every(player => player.played >= game.turns + game.extra);
  const phase = complete ? (players[0].score === players[1].score ? 'tie' : 'result') : 'handoff';
  return {
    ...game, players, active: 1 - active, phase, turn: null,
    undo: game.beforeTurn, beforeTurn: null,
    last: {
      active, score, together: joker === 'together' && score > 0,
      lost: turn.lost || Boolean(joker === 'second-chance' && !turn.retry && (passed || baseScore > 0)),
      joker, passed,
    },
  };
}

export function step(game, action, catalog, { now = Date.now(), random = Math.random } = {}) {
  const { phase, turn } = game;
  switch (action.type) {
    case 'draw': {
      if (phase !== 'handoff') return game;
      const level = game.players[game.active].level;
      const prepared = game.decks[level].length ? game : {
        ...game, decks: { ...game.decks, [level]: shuffle(catalog.levels[level], random) },
      };
      return { ...drawCard(prepared, catalog, random), phase: 'card', beforeTurn: snapshot(prepared) };
    }
    case 'joker':
      return canDrawJoker(game) ? drawJoker(game, catalog, random) : game;
    case 'start':
      return phase === 'card' && turn.seconds !== null
        ? { ...game, phase: 'running', turn: { ...turn, deadline: now + turn.seconds * 1000 } }
        : game;
    case 'expire':
      return phase === 'running' && now >= turn.deadline
        ? { ...game, phase: 'score', turn: { ...turn, deadline: null } }
        : game;
    case 'done':
      return phase === 'running' || (phase === 'card' && turn.seconds === null)
        ? { ...game, phase: 'score', turn: { ...turn, deadline: null } }
        : game;
    case 'pass':
      return ['card', 'running'].includes(phase) ? finishTurn(game, 0, true) : game;
    case 'draft':
      return phase === 'score' && scoreFor(catalog.cards[turn.id].category, action.value) !== null
        ? { ...game, turn: { ...turn, draft: action.value } }
        : game;
    case 'score': {
      if (phase !== 'score') return game;
      const score = scoreFor(catalog.cards[turn.id].category, turn.draft);
      if (score === null) return game;
      return turn.joker === 'second-chance' && score === 0 && !turn.retry
        ? { ...game, phase: 'retry' }
        : finishTurn(game, score);
    }
    case 'retry':
      return phase === 'retry'
        ? { ...game, phase: 'card', turn: { ...turn, retry: true, draft: 0 } }
        : game;
    case 'keep-zero':
      return phase === 'retry' ? finishTurn(game, 0) : game;
    case 'undo':
      return canUndo(game) ? { ...game.undo, undo: null, beforeTurn: null } : game;
    case 'extra':
      return phase === 'tie' ? { ...game, phase: 'handoff', extra: game.extra + 1 } : game;
    case 'share':
      return phase === 'tie' ? { ...game, phase: 'result' } : game;
    default:
      return game;
  }
}
