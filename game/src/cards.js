// 36-card airship courier deck: 4 suits x values 1-9, fuel costs, and deterministic seeded shuffle.
import { SUIT_ORDER } from './suits.js';

export const VALUES_MIN = 1;
export const VALUES_MAX = 9;
export const DECK_SIZE = 36;

/** Mulberry32 deterministic PRNG returning floats in [0, 1). */
export function createRng(seed = 1) {
  let state = (Number(seed) >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fuel cost by raw value: 1-3 cost 1, 4-6 cost 2, 7-9 cost 3. */
export function cardCost(value) {
  if (value <= 3) return 1;
  if (value <= 6) return 2;
  return 3;
}

/** Stable card identifier, e.g. WING-8. */
export function cardId(suit, value) {
  return `${suit}-${value}`;
}

/** Build the complete 36-card deck (4 suits x values 1..9). */
export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_ORDER) {
    for (let value = VALUES_MIN; value <= VALUES_MAX; value += 1) {
      deck.push({
        id: cardId(suit, value),
        suit,
        value,
        cost: cardCost(value),
      });
    }
  }
  return deck;
}

/** Fisher-Yates shuffle returning a new array without mutating input. */
export function shuffle(cards, rng = createRng(1)) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Draw up to `count` cards from `drawPile`, reshuffling `discardPile` into `drawPile` if needed.
 * Mutates `drawPile` and `discardPile` in place and returns drawn cards.
 */
export function drawCards(drawPile, discardPile, count, rng) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      const recycled = shuffle(discardPile, rng);
      discardPile.length = 0;
      drawPile.push(...recycled);
    }
    const card = drawPile.pop();
    if (card) drawn.push(card);
  }
  return drawn;
}
