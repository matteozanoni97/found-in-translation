import { actingPlayer, canDrawJoker, canUndo } from '../core/game.js';
import { CATEGORIES, LEVELS, MAX_POINTS, QUICK_FIRE_BONUS, scoreFor } from '../core/rules.js';

const paths = {
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  undo: 'M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10h-3',
  time: 'M9 2h6m-3 8v4l2 2m4-10 2 2M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  joker: 'm12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z',
  play: 'm9 5 11 7-11 7V5Z',
};
const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;

const escapeText = text => String(text).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const bdi = text => `<bdi>${escapeText(text)}</bdi>`;
const playerName = (game, index) => bdi(game.players[index].name);
const heading = text => `<h1 tabindex="-1">${text}</h1>`;
const button = (action, label, style = 'primary') =>
  `<button type="button" class="${style}" data-action="${action}">${label}</button>`;

const wavePath = 'M-42 28 L1 24 C37 3 58 46 101 23 C144 0 165 3 212 21 L251 20';
const wave = `<svg class="wave" viewBox="0 0 196 44" preserveAspectRatio="none" aria-hidden="true" fill="none">
  <path d="${wavePath}" stroke="var(--wave)" stroke-width="15.7"/>
  <path d="${wavePath}" stroke="#111" stroke-width="1" stroke-dasharray="1 5.5"/>
</svg>`;

function ribbon(level) {
  const dots = LEVELS.map((_, index) =>
    `<i class="${index <= LEVELS.indexOf(level) ? 'filled' : ''}"></i>`).join('');
  return `<span class="ribbon"><span>${level}</span><span class="dots" aria-hidden="true">${dots}</span></span>`;
}

function progress(game) {
  const turn = game.players[game.active].played + 1;
  return game.extra ? `Tiebreak · round ${game.extra}` : `Turn ${turn} of ${game.turns}`;
}

function scores(game) {
  const labels = game.players.map((player, index) => `<div class="score-row">
    <dt><span class="score-dot ${player.level.toLowerCase()}" aria-hidden="true"></span>${playerName(game, index)}</dt>
    <dd>${player.score}<span class="sr-only"> points</span></dd>
  </div>`).join('');
  return `<section class="standings" aria-label="Scoreboard">
    <div class="standings-header"><h2>Scoreboard</h2>
      ${canUndo(game) ? button('undo', `${icon('undo')} Undo`, 'text-button') : ''}
    </div>
    <dl>${labels}</dl>
  </section>`;
}

function previousTurn(game, catalog) {
  if (!game.last) return '';
  const { active, score, together, joker, lost, passed } = game.last;
  const points = `${score} ${score === 1 ? 'point' : 'points'}`;
  const name = playerName(game, active);
  const summary = passed ? `${name} passed · 0 points` :
    together ? `Both players earned ${points}` : `${name} earned ${points}`;
  return `<p class="turn-summary" role="status">${summary}${lost ? ` · ${catalog.jokers[joker].title} lost` : ''}</p>`;
}

function handoff(game, catalog) {
  const { level } = game.players[game.active];
  return `<div class="turn-meta"><span>${progress(game)}</span><span>${level}</span></div>
    <section class="handoff">
      <div class="mini-deck ${level.toLowerCase()}" aria-hidden="true">
        <img src="./assets/wordmark.svg" alt="" width="58" height="58">
      </div>
      ${heading(`Pass the phone to ${playerName(game, game.active)}`)}
      <p>Read your card silently when you’re ready.</p>
      ${button('draw', `Draw ${icon('arrow')}`)}
    </section>
    ${previousTurn(game, catalog)}${scores(game)}
    ${button('new-game', 'End game', 'text-button end-game')}`;
}

const displayCategory = category => category.replace(' ', '<br>');

export function secondsLeft(turn, now = Date.now()) {
  return turn.deadline === null ? turn.seconds : Math.max(0, Math.ceil((turn.deadline - now) / 1000));
}

export function paintClock(container, game) {
  const timer = container.querySelector('[data-clock]');
  if (!timer) return;
  const seconds = secondsLeft(game.turn);
  if (timer.textContent !== String(seconds)) timer.textContent = seconds;
}

function prompt(game, catalog) {
  const { turn, phase, active } = game;
  const card = catalog.cards[turn.id];
  const rule = CATEGORIES[card.category];
  const timed = turn.seconds !== null;
  const running = phase === 'running';
  const player = game.players[active];
  const joker = catalog.jokers[turn.joker];
  const mainAction = timed && !running ? button('start', `${icon('play')} Start timer`) : button('done', 'Done');
  const more = canDrawJoker(game)
    ? button('joker', `${icon('joker')} Draw joker <span class="count">${player.jokers} left</span>`, 'outline')
    : joker ? button('view-joker', `${icon('joker')} View joker${turn.lost ? ' · lost' : ''}`, 'outline') : '';
  let instruction = `${playerName(game, actingPlayer(game))} answers`;
  if (turn.retry) instruction = `${playerName(game, active)} retries`;
  if (turn.joker === 'together') instruction = 'You both answer';

  return `<div class="turn-meta"><span>${progress(game)}</span><span>${instruction}</span></div>
    <article class="challenge" style="--card: ${rule.color}; --wave: ${rule.wave ?? '#ff792e'}">
      ${ribbon(card.level)}
      ${heading(displayCategory(card.category))}
      <p class="card-prompt">${escapeText(card.text)}</p>
      ${card.note ? `<p class="card-note">${escapeText(card.note)}</p>` : ''}
      <div class="card-base">
        <div class="timer${running ? ' ticking' : ''}" aria-label="${timed ? 'Timer' : 'No timer'}">
          ${icon('time')}${timed ? `<span data-clock>${secondsLeft(turn)}</span> <span>sec</span>` : 'No timer'}
        </div>
      </div>
      ${wave}
    </article>
    <div class="turn-actions">${mainAction}${more}${button('pass', 'Pass for 0 points', 'text-button')}</div>`;
}

function judge(game, catalog, expired) {
  const card = catalog.cards[game.turn.id];
  const rule = CATEGORIES[card.category];
  const countdownEnded = expired ? '<p class="time-up" role="status">Time’s up</p>' : '';
  const instruction = {
    items: 'Check one box for each valid answer.',
    guess: 'Did you guess the word?',
    ideas: 'How many distinct, relevant ideas did you hear?',
  }[rule.kind];

  let choices;
  if (rule.kind === 'items') {
    choices = Array.from({ length: rule.items }, (_, index) =>
      `<label class="score-choice"><input type="checkbox" name="valid-answer" ${index < game.turn.draft ? 'checked' : ''}>
        <span aria-hidden="true">${index + 1}</span><span class="sr-only">Answer ${index + 1}</span>
      </label>`).join('');
  } else {
    const values = rule.kind === 'guess' ? [0, MAX_POINTS] : Array.from({ length: MAX_POINTS + 1 }, (_, index) => index);
    choices = values.map(value =>
      `<label class="score-choice"><input type="radio" name="points" value="${value}" ${value === game.turn.draft ? 'checked' : ''}>
        <span>${rule.kind === 'guess' ? (value ? 'Guessed' : 'Not guessed') : value}</span>
      </label>`).join('');
  }

  return `<div class="turn-meta"><span>${progress(game)}</span><span class="category-label" style="--category: ${rule.color}">${card.category}</span></div>
    <section class="judge-panel">
      ${countdownEnded}
      ${heading(`Pass the phone to ${playerName(game, 1 - actingPlayer(game))}`)}
      <fieldset class="score-picker">
        <legend>${instruction}</legend>
        <div class="score-choices ${rule.kind}">${choices}</div>
      </fieldset>
      <p class="score-preview" aria-live="polite"></p>
      ${button('score', `Save score ${icon('arrow')}`)}
    </section>`;
}

export function paintScore(container, game, catalog) {
  const preview = container.querySelector('.score-preview');
  if (!preview) return;
  const category = catalog.cards[game.turn.id].category;
  const base = scoreFor(category, game.turn.draft);
  const double = game.turn.joker === 'double-trouble';
  const score = double ? base * 2 : base;
  let note = '';
  if (category === 'QUICK FIRE' && game.turn.draft === CATEGORIES[category].items) note = ` · +${QUICK_FIRE_BONUS} bonus included`;
  if (double) note += ' · Double Trouble applied';
  if (game.turn.joker === 'together') note += ' each';
  preview.textContent = `${score} ${score === 1 ? 'point' : 'points'}${note}`;
}

function outcome(game, catalog) {
  const tied = game.players[0].score === game.players[1].score;
  const winner = game.players[0].score > game.players[1].score ? 0 : 1;
  const title = game.phase === 'tie' ? 'It’s a tie!' : tied ? 'You both win!' : `${playerName(game, winner)} wins!`;
  const actions = game.phase === 'tie'
    ? `${button('extra', 'Play one extra turn each')}${button('share', 'Share the victory', 'outline')}`
    : button('new-game', `New game ${icon('arrow')}`);
  return `<section class="outcome">${heading(title)}${wave}</section>
    ${previousTurn(game, catalog)}${scores(game)}
    <div class="turn-actions">${actions}</div>`;
}

export function renderGame(container, game, catalog, expired = false) {
  switch (game.phase) {
    case 'handoff': container.innerHTML = handoff(game, catalog); break;
    case 'card':
    case 'running': container.innerHTML = prompt(game, catalog); break;
    case 'score': container.innerHTML = judge(game, catalog, expired); break;
    case 'retry':
      container.innerHTML = `<div class="turn-meta"><span>${progress(game)}</span><span>SECOND CHANCE</span></div>
        <section class="judge-panel">
          ${heading(`Pass the phone to ${playerName(game, game.active)}`)}
          <p>Retry the same card with the original time limit, or keep the zero.</p>
          <div class="turn-actions">${button('retry', 'Retry challenge')}${button('keep-zero', 'Keep zero', 'outline')}</div>
        </section>`;
      break;
    default: container.innerHTML = outcome(game, catalog);
  }
  paintScore(container, game, catalog);
}

export function showJoker(dialog, game, catalog) {
  const { turn } = game;
  const joker = catalog.jokers[turn.joker];
  dialog.innerHTML = `<article class="joker-card" style="--joker: ${joker.color}; --wave: ${joker.color}">
    <span class="ribbon">Joker</span>
    <h2 tabindex="-1" id="joker-title">${escapeText(joker.title)}</h2>
    <p>${escapeText(joker.text)}</p>
    <span class="use-once">Use once</span>
    ${wave}
  </article>
  ${turn.lost ? '<p class="joker-lost" role="status">Joker lost. This challenge has no timer.</p>' : ''}
  <form class="joker-close" method="dialog"><button class="primary">Back to challenge</button></form>`;
  dialog.showModal();
  dialog.querySelector('h2').focus();
}
