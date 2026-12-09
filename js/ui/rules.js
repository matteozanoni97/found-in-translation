import { CATEGORIES, MAX_POINTS, QUICK_FIRE_BONUS } from '../core/rules.js';

const instructions = {
  'NAME IT': `Name ${CATEGORIES['NAME IT'].items} valid items. One point for each.`,
  'QUICK FIRE': `Name ${CATEGORIES['QUICK FIRE'].items} valid items. One point each, plus ${QUICK_FIRE_BONUS} if you get all three. Initial letters apply to the target language.`,
  'EXPLAIN IT': `Keep the card hidden. Describe the word without saying it or miming. Your partner guesses in their native language. Score ${MAX_POINTS} if guessed, or zero otherwise.`,
  'SURVIVE IT': 'Act out the situation. Your partner replies in their native language.',
  'LOVE IT': 'Answer the prompt. Aim for at least one complete sentence.',
  'CULTURE CLASH': 'Aim for at least one complete sentence. You can quote an expression in its original language and explain it in your target language.',
  'WHAT IF?': 'Improvise an answer to the scenario.',
};

export function renderRules(list) {
  for (const [category, rule] of Object.entries(CATEGORIES)) {
    const title = document.createElement('dt');
    const text = document.createElement('dd');
    title.textContent = category;
    title.style.setProperty('--category', rule.color);
    text.textContent = `${rule.seconds === null ? 'No timer.' : `${rule.seconds} seconds.`} ${instructions[category]}`;
    list.append(title, text);
  }
}
