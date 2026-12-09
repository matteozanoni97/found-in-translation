import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { actingPlayer, canDrawJoker, canUndo, makeCatalog, newGame, step } from '../js/core/game.js';
import { CATEGORIES, DEFAULTS, scoreFor } from '../js/core/rules.js';
import { restoreGame, storeGame, STORAGE_KEY } from '../js/core/storage.js';

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const cards = load('cards');
const jokers = load('jokers');
const catalog = makeCatalog(cards, jokers);
const random = () => 0.1;
const now = 1000;
const go = (game, type, value, time = now) => step(game, { type, value }, catalog, { random, now: time });

function arrange({ turns = 2, card = 'card-001', joker, players } = {}) {
  const game = newGame({ turns, players }, catalog, random);
  const level = catalog.cards[card].level;
  game.players[0].level = level;
  game.decks[level] = [card, ...catalog.levels[level].filter(id => id !== card)];
  if (joker) game.jokerDeck = [joker, ...catalog.jokerIds.filter(id => id !== joker)];
  return game;
}

function play(game, value = 0) {
  if (game.phase === 'handoff') game = go(game, 'draw');
  if (game.turn.seconds !== null) game = go(game, 'start');
  return go(go(go(game, 'done'), 'draft', value), 'score');
}

test('the physical deck has all 130 unique cards, seven categories and ten jokers', () => {
  assert.deepEqual(Object.values(catalog.levels).map(pile => pile.length), [27, 55, 48]);
  assert.equal(Object.keys(catalog.cards).length, 130);
  assert.equal(Object.keys(catalog.jokers).length, 10);
  assert.deepEqual(new Set(cards.map(card => card.category)), new Set(Object.keys(CATEGORIES)));
  assert.ok(cards.every(card => card.text.length > 10));
});

test('defaults allow an immediate game and supplied levels control the draw', () => {
  const game = newGame({}, catalog, random);
  assert.equal(game.turns, DEFAULTS.turns);
  assert.deepEqual(game.players.map(({ name, level, jokers }) => [name, level, jokers]),
    [['Player 1', 'EASY', DEFAULTS.jokers], ['Player 2', 'EASY', DEFAULTS.jokers]]);
  const custom = newGame({ turns: 3, jokers: 0, players: [
    { name: '  A  ', level: 'HARD' }, { name: 'B', level: 'MEDIUM' },
  ] }, catalog, random);
  assert.equal(custom.players[0].name, 'A');
  assert.equal(custom.turns, 3);
  assert.equal(custom.turn, null);
  const first = go(custom, 'draw');
  assert.equal(canDrawJoker(first), false);
  assert.equal(catalog.cards[first.turn.id].level, 'HARD');
  assert.equal(catalog.cards[go(go(first, 'pass'), 'draw').turn.id].level, 'MEDIUM');
});

test('sharing a level shares a no-repeat pile until it is exhausted', () => {
  let game = newGame({ turns: 80 }, catalog, random);
  for (let cycle = 0; cycle < 2; cycle++) {
    const seen = new Set();
    for (let i = 0; i < catalog.levels.EASY.length; i++) {
      game = go(game, 'draw');
      assert.equal(seen.has(game.turn.id), false);
      seen.add(game.turn.id);
      game = go(game, 'pass');
      assert.equal(game.active, (cycle * catalog.levels.EASY.length + i + 1) % 2);
    }
    assert.equal(game.decks.EASY.length, 0);
  }
});

test('scoring only accepts the values defined for each category', () => {
  const accepted = {
    'NAME IT': [0, 1, 2, 3, 4, 5],
    'QUICK FIRE': [0, 1, 2, 5, null, null],
    'EXPLAIN IT': [0, null, null, null, null, 5],
    'SURVIVE IT': [0, 1, 2, 3, 4, 5],
    'LOVE IT': [0, 1, 2, 3, 4, 5],
    'CULTURE CLASH': [0, 1, 2, 3, 4, 5],
    'WHAT IF?': [0, 1, 2, 3, 4, 5],
  };
  for (const [category, expected] of Object.entries(accepted)) {
    assert.deepEqual(expected.map((_, index) => scoreFor(category, index)), expected);
    for (const bad of [-1, 1.5, '2', 6, NaN]) assert.equal(scoreFor(category, bad), null);
  }
});

test('a timed card requires Start and expires according to the deadline', () => {
  const card = go(arrange(), 'draw');
  assert.equal(go(card, 'done'), card);
  const running = go(card, 'start');
  assert.equal(running.turn.deadline, now + 30_000);
  assert.equal(go(running, 'joker'), running);
  assert.equal(go(running, 'expire', null, running.turn.deadline - 1), running);
  const score = go(running, 'expire', null, running.turn.deadline);
  assert.equal(score.phase, 'score');
  assert.equal(go(score, 'draft', 6), score);
  assert.deepEqual(go(go(score, 'draft', 4), 'score').players.map(p => p.score), [4, 0]);
});

test('untimed challenges use Done and Pass ends a turn with zero', () => {
  const card = go(arrange({ card: 'card-061' }), 'draw');
  assert.equal(card.turn.seconds, null);
  assert.equal(go(card, 'start'), card);
  assert.equal(go(card, 'done').phase, 'score');
  const passed = go(card, 'pass');
  assert.equal(passed.last.passed, true);
  assert.equal(passed.last.score, 0);
  assert.equal(passed.active, 1);
});

for (const joker of ['sos-english', 'help-me-darling', 'charades', 'dictionary-pass']) {
  test(`${joker} displays its instruction and spends exactly one joker`, () => {
    const card = go(go(arrange({ joker }), 'draw'), 'joker');
    assert.equal(card.turn.joker, joker);
    assert.ok(catalog.jokers[joker].text.length > 20);
    assert.equal(card.players[0].jokers, 1);
    assert.equal(canDrawJoker(card), false);
    assert.equal(go(card, 'joker'), card);
    assert.equal(play(card, 3).players[0].score, 3);
  });
}

test('Switch changes who answers while the original player keeps the points and turn', () => {
  const card = go(go(arrange({ joker: 'switch' }), 'draw'), 'joker');
  assert.equal(actingPlayer(card), 1);
  const end = play(card, 5);
  assert.deepEqual(end.players.map(p => [p.score, p.played]), [[5, 1], [0, 0]]);
  assert.equal(end.active, 1);
});

test('Double Trouble doubles the Quick Fire bonus as part of the score', () => {
  const card = go(go(arrange({ card: 'card-081', joker: 'double-trouble' }), 'draw'), 'joker');
  assert.equal(play(card, 3).players[0].score, 10);
});

test('Time Machine adds 30 seconds or is lost on an untimed challenge', () => {
  const timed = go(go(arrange({ joker: 'time-machine' }), 'draw'), 'joker');
  assert.equal(timed.turn.seconds, 60);
  assert.equal(go(timed, 'start').turn.deadline, now + 60_000);
  const untimed = go(go(arrange({ card: 'card-061', joker: 'time-machine' }), 'draw'), 'joker');
  assert.equal(untimed.turn.seconds, null);
  assert.equal(untimed.turn.lost, true);
  assert.equal(play(untimed, 3).last.lost, true);
});

test('Not Today draws a fresh challenge from the same level without spending the turn', () => {
  const before = go(arrange({ joker: 'not-today' }), 'draw');
  const changed = go(before, 'joker');
  assert.notEqual(changed.turn.id, before.turn.id);
  assert.equal(catalog.cards[changed.turn.id].level, catalog.cards[before.turn.id].level);
  assert.equal(changed.active, 0);
  assert.equal(changed.players[0].played, 0);
  assert.equal(go(changed, 'joker'), changed);
});

test('Second Chance offers one retry at zero, keeps the time and replaces the score', () => {
  const card = go(go(arrange({ joker: 'second-chance' }), 'draw'), 'joker');
  assert.equal(play(card, 1).last.lost, true);
  assert.equal(go(card, 'pass').last.lost, true);
  const zero = play(card);
  assert.equal(zero.phase, 'retry');
  assert.equal(zero.players[0].played, 0);
  assert.equal(go(zero, 'keep-zero').last.score, 0);
  const retry = go(zero, 'retry');
  assert.equal(retry.turn.id, card.turn.id);
  assert.equal(retry.turn.seconds, card.turn.seconds);
  assert.equal(canDrawJoker(retry), false);
  assert.equal(play(retry, 4).players[0].score, 4);
  assert.equal(play(retry).phase, 'handoff');
});

test('Together awards both players the points and Undo restores both, including the joker and draw', () => {
  const handoff = arrange({ joker: 'together' });
  const card = go(go(handoff, 'draw'), 'joker');
  const end = play(card, 3);
  assert.deepEqual(end.players.map(p => [p.score, p.played]), [[3, 1], [3, 0]]);
  assert.equal(end.last.together, true);
  assert.equal(canUndo(end), true);
  const undone = go(end, 'undo');
  assert.deepEqual(undone, handoff);
  assert.equal(go(go(undone, 'draw'), 'joker').turn.id, card.turn.id);
  assert.equal(canUndo(undone), false);
});

test('all ten jokers are drawn before reshuffling', () => {
  let game = newGame({ turns: 15, jokers: 10 }, catalog, random);
  for (let cycle = 0; cycle < 2; cycle++) {
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      game = go(go(game, 'draw'), 'joker');
      assert.equal(seen.has(game.turn.joker), false);
      seen.add(game.turn.joker);
      game = go(game, 'pass');
    }
    assert.equal(game.jokerDeck.length, 0);
  }
});

test('a tie can be shared or extended in pairs of turns until a winner emerges', () => {
  const first = play(arrange({ turns: 1 }), 1);
  const tie = play(first, 1);
  assert.equal(tie.phase, 'tie');
  assert.equal(go(tie, 'share').phase, 'result');
  const extra = go(tie, 'extra');
  assert.equal(extra.extra, 1);
  const tieAgain = play(play(extra, 1), 1);
  assert.equal(tieAgain.phase, 'tie');
  const next = go(tieAgain, 'extra');
  const half = play(next, 1);
  assert.equal(half.phase, 'handoff');
  const win = play(half, 0);
  assert.equal(win.phase, 'result');
  assert.deepEqual(win.players.map(p => [p.score, p.played]), [[3, 3], [2, 3]]);
  assert.equal(go(win, 'undo').phase, 'handoff');
});

test('saving round-trips the state, including deadline, score draft and Undo snapshot', () => {
  const data = new Map();
  const storage = () => ({ getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) });
  const handoff = play(arrange({ joker: 'together' }), 3);
  const running = go(go(handoff, 'draw'), 'start');
  const score = go(go(running, 'done'), 'draft', 3);
  for (const state of [handoff, running, score]) {
    assert.equal(storeGame(state, storage), true);
    assert.deepEqual(restoreGame(catalog, storage), state);
  }
  data.set(STORAGE_KEY, '{broken');
  assert.equal(restoreGame(catalog, storage), null);
  storeGame(null, storage);
  assert.equal(data.has(STORAGE_KEY), false);
  const denied = () => { throw new Error('denied'); };
  assert.equal(storeGame(handoff, denied), false);
  assert.equal(restoreGame(catalog, denied), null);
});
