export const LEVELS = ['EASY', 'MEDIUM', 'HARD'];

export const DEFAULTS = { turns: 10, jokers: 2 };
export const LIMITS = { turns: 99, jokers: 10, name: 32 };
export const MAX_POINTS = 5;
export const EXTRA_TIME = 30;
export const QUICK_FIRE_BONUS = 2;

export const CATEGORIES = {
  'NAME IT': { seconds: 30, kind: 'items', items: 5, color: '#f4a0f0' },
  'QUICK FIRE': { seconds: 20, kind: 'items', items: 3, color: '#ffd93c' },
  'EXPLAIN IT': { seconds: 60, kind: 'guess', color: '#b9c3f5' },
  'SURVIVE IT': { seconds: 90, kind: 'ideas', color: '#ff792e', wave: '#f4a0f0' },
  'LOVE IT': { seconds: null, kind: 'ideas', color: '#ff6f90' },
  'CULTURE CLASH': { seconds: null, kind: 'ideas', color: '#b699f0' },
  'WHAT IF?': { seconds: 60, kind: 'ideas', color: '#c6ed6a' },
};

export function scoreFor(category, count) {
  const rule = CATEGORIES[category];
  const max = rule?.items ?? MAX_POINTS;
  if (!rule || !Number.isInteger(count) || count < 0 || count > max) return null;
  if (rule.kind === 'guess' && count !== 0 && count !== MAX_POINTS) return null;
  if (category === 'QUICK FIRE' && count === max) return count + QUICK_FIRE_BONUS;
  return count;
}
