import { makeCatalog, newGame, step } from './core/game.js';
import { DEFAULTS, LIMITS } from './core/rules.js';
import { restoreGame, storeGame } from './core/storage.js';
import { manageWakeLock, timeUp, unlockSound } from './ui/feedback.js';
import { renderRules } from './ui/rules.js';
import { paintClock, paintScore, renderGame, showJoker } from './ui/view.js';

const byId = id => document.getElementById(id);
const setup = byId('setup');
const form = byId('setup-form');
const gameView = byId('game');
const storageNotice = byId('storage-notice');
const jokerDialog = byId('joker-dialog');

let catalog;
let game;
let interval;
let jokerTrigger;

function dialogFor(buttonId, dialogId) {
  const dialog = byId(dialogId);
  byId(buttonId).addEventListener('click', () => {
    dialog.showModal();
    dialog.querySelector('h2').focus();
  });
}

dialogFor('open-rules', 'rules-dialog');
renderRules(byId('category-rules'));

function buildForm() {
  const players = byId('player-fields');
  for (const index of [1, 2]) {
    const label = `Player ${index}`;
    const field = byId('player-field').content.cloneNode(true);
    field.querySelector('legend').textContent = label;
    const nameLabel = field.querySelector('label');
    nameLabel.htmlFor = `player-${index}`;
    nameLabel.textContent = `${label} name`;
    const name = field.querySelector('input[type="text"]');
    name.name = name.id = nameLabel.htmlFor;
    name.placeholder = label;
    name.maxLength = LIMITS.name;
    const levelPicker = field.querySelector('.level-picker');
    levelPicker.setAttribute('aria-label', `${label} difficulty`);
    for (const input of levelPicker.querySelectorAll('input')) input.name = `level-${index}`;
    players.append(field);
  }
  for (const key of ['turns', 'jokers']) {
    const input = byId(key);
    input.min = key === 'turns' ? 1 : 0;
    input.max = LIMITS[key];
    input.defaultValue = DEFAULTS[key];
  }
}

function persist() {
  storageNotice.hidden = storeGame(game);
}

function showGame(moveFocus = true, expired = false) {
  setup.hidden = !!game;
  gameView.hidden = !game;
  if (game) renderGame(gameView, game, catalog, expired);
  if (moveFocus) {
    window.scrollTo(0, 0);
    (game ? gameView.querySelector('h1') : form.querySelector('h2')).focus({ preventScroll: true });
  }
  manageWakeLock(!!game && !['tie', 'result'].includes(game.phase));
  if (game?.phase === 'running') {
    interval ??= setInterval(tick, 150);
  } else {
    clearInterval(interval);
    interval = undefined;
  }
}

function apply(type, value) {
  const updated = step(game, { type, value }, catalog);
  if (updated === game) return;
  game = updated;
  persist();
  if (type === 'draft') {
    paintScore(gameView, game, catalog);
    return;
  }
  showGame(type !== 'joker', type === 'expire');
  if (type === 'joker') openJoker('view-joker');
}

function tick() {
  if (game?.phase !== 'running') return;
  if (Date.now() >= game.turn.deadline) {
    timeUp();
    if (jokerDialog.open) jokerDialog.close();
    apply('expire');
  } else {
    paintClock(gameView, game);
  }
}

function openJoker(trigger) {
  jokerTrigger = trigger;
  showJoker(jokerDialog, game, catalog);
}

jokerDialog.addEventListener('close', () => {
  gameView.querySelector(`[data-action="${jokerTrigger}"]`)?.focus();
});

gameView.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || !game) return;
  const action = button.dataset.action;
  if (action === 'new-game') {
    if (game.phase !== 'result' && !window.confirm('End this game? The score will be cleared.')) return;
    game = null;
    persist();
    showGame();
    return;
  }
  if (action === 'view-joker') {
    openJoker(action);
    return;
  }
  if (action === 'start') unlockSound();
  apply(action);
});

gameView.addEventListener('change', event => {
  const control = event.target;
  const count = control.name === 'valid-answer'
    ? gameView.querySelectorAll('[name="valid-answer"]:checked').length
    : Number(control.value);
  apply('draft', count);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!catalog) return;
  const values = new FormData(form);
  game = newGame({
    players: [1, 2].map(index => ({
      name: values.get(`player-${index}`),
      level: values.get(`level-${index}`),
    })),
    turns: values.get('turns'),
    jokers: values.get('jokers'),
  }, catalog);
  persist();
  showGame();
});

document.addEventListener('visibilitychange', () => {
  tick();
  manageWakeLock(!!game && !['tie', 'result'].includes(game.phase));
});

function offerInstall() {
  const button = byId('open-install');
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installed) return;
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
  });
  window.addEventListener('appinstalled', () => { button.hidden = true; });
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (deferredPrompt) {
      const offer = deferredPrompt;
      deferredPrompt = null;
      await offer.prompt().catch(() => {});
      return;
    }
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    byId('install-instructions').textContent = apple
      ? 'Open the game in Safari. Tap Share, then Add to Home Screen.'
      : 'Open your browser menu and choose Install app or Add to Home screen when the option is available.';
    byId('install-dialog').showModal();
    byId('install-title').focus();
  });
}

async function start() {
  buildForm();
  offerInstall();
  const status = byId('load-status');
  try {
    const datasets = await Promise.all(['cards', 'jokers'].map(async name => {
      const response = await fetch(new URL(`../data/${name}.json`, import.meta.url));
      if (!response.ok) throw new Error(`Could not load ${name}`);
      return response.json();
    }));
    catalog = makeCatalog(...datasets);
    game = restoreGame(catalog);
    status.hidden = true;
    byId('start-game').disabled = false;
    showGame(false);
    tick();
  } catch {
    status.textContent = 'The cards couldn’t load. Open the game online and reload to try again.';
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
start();
