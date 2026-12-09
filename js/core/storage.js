import { SCHEMA } from './game.js';
import { LEVELS, scoreFor } from './rules.js';

export const STORAGE_KEY = 'found-in-translation:game';

export function storeGame(game, getStorage = () => globalThis.localStorage) {
  try {
    const storage = getStorage();
    if (game) storage.setItem(STORAGE_KEY, JSON.stringify(game));
    else storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function validPile(pile, ids) {
  return Array.isArray(pile) && new Set(pile).size === pile.length && pile.every(id => ids.includes(id));
}

function nonnegative(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validState(game, catalog) {
  if (game?.schema !== SCHEMA || ![0, 1].includes(game.active)) return false;
  if (!Number.isSafeInteger(game.turns) || game.turns < 1 || !nonnegative(game.extra)) return false;
  if (!Array.isArray(game.players) || game.players.length !== 2) return false;
  if (!game.players.every(player => player && typeof player.name === 'string' &&
    LEVELS.includes(player.level) && [player.score, player.played, player.jokers].every(nonnegative))) return false;
  if (!LEVELS.every(level => validPile(game.decks?.[level], catalog.levels[level])) ||
    !validPile(game.jokerDeck, catalog.jokerIds)) return false;

  if (game.last && (!nonnegative(game.last.score) || ![0, 1].includes(game.last.active) ||
    (game.last.joker && !catalog.jokers[game.last.joker]))) return false;
  if (['handoff', 'tie', 'result'].includes(game.phase)) return game.turn === null;
  if (!['card', 'running', 'score', 'retry'].includes(game.phase)) return false;

  const turn = game.turn;
  const card = turn && Object.hasOwn(catalog.cards, turn.id) && catalog.cards[turn.id];
  if (!card || (turn.joker !== null && !Object.hasOwn(catalog.jokers, turn.joker))) return false;
  if (turn.seconds !== null && (!Number.isFinite(turn.seconds) || turn.seconds <= 0)) return false;
  if (game.phase === 'running' && (turn.seconds === null || !Number.isFinite(turn.deadline))) return false;
  return scoreFor(card.category, turn.draft) !== null;
}

export function restoreGame(catalog, getStorage = () => globalThis.localStorage) {
  try {
    const game = JSON.parse(getStorage().getItem(STORAGE_KEY));
    if (!validState(game, catalog)) return null;
    const validSnapshot = state => state?.phase === 'handoff' && validState(state, catalog);
    if (game.undo && !validSnapshot(game.undo)) return null;
    if (game.turn && !validSnapshot(game.beforeTurn)) return null;
    return game;
  } catch {
    return null;
  }
}
