// Five sky-pirate blockade captains, their routes, hull totals, tells, and named AI functions.
import { suitCounterOf } from './suits.js';

/** Sort comparator for picking the highest raw value card (tie-break by suit order / id). */
function pickHighestValue(cards) {
  let best = cards[0];
  for (let i = 1; i < cards.length; i += 1) {
    if (cards[i].value > best.value) best = cards[i];
  }
  return best;
}

/** Sort comparator for picking the cheapest card (lowest cost, then lowest raw value). */
function pickCheapest(cards) {
  let best = cards[0];
  for (let i = 1; i < cards.length; i += 1) {
    if (
      cards[i].cost < best.cost ||
      (cards[i].cost === best.cost && cards[i].value < best.value)
    ) {
      best = cards[i];
    }
  }
  return best;
}

/** Find the player's most-played suit across their play history (including current card). */
export function mostPlayedSuit(playerHistory = [], currentCard = null) {
  const counts = {};
  const sequence = currentCard ? [...playerHistory, currentCard] : playerHistory;
  if (sequence.length === 0) return null;
  let marked = sequence[0].suit;
  let bestCount = 0;
  for (const card of sequence) {
    counts[card.suit] = (counts[card.suit] || 0) + 1;
    // Tie-break in favor of the most recently played suit.
    if (counts[card.suit] >= bestCount) {
      bestCount = counts[card.suit];
      marked = card.suit;
    }
  }
  return marked;
}

/**
 * 1. Captain Vex (Black Gull Pass):
 * Answers your suit when he holds it (highest value of that suit), else plays his highest value card.
 */
export function vexAnswersSuit(rivalHand, context = {}) {
  if (!rivalHand || rivalHand.length === 0) return null;
  const targetSuit = context.playerCard?.suit;
  const matching = targetSuit ? rivalHand.filter((c) => c.suit === targetSuit) : [];
  if (matching.length > 0) {
    const card = pickHighestValue(matching);
    return {
      card,
      tellTriggered: true,
      tellNote: `VEX ANSWERED ${targetSuit}`,
    };
  }
  const card = pickHighestValue(rivalHand);
  return {
    card,
    tellTriggered: false,
    tellNote: `VEX HAD NO ${targetSuit || 'MATCH'} · PLAYED HIGH`,
  };
}

/**
 * 2. The Twins (Broken Cloud):
 * Plays your just-played suit if held (highest value of that suit), else mirrors closest raw value.
 */
export function twinsCopySuit(rivalHand, context = {}) {
  if (!rivalHand || rivalHand.length === 0) return null;
  const targetSuit = context.playerCard?.suit;
  const matching = targetSuit ? rivalHand.filter((c) => c.suit === targetSuit) : [];
  if (matching.length > 0) {
    const card = pickHighestValue(matching);
    return {
      card,
      tellTriggered: true,
      tellNote: `TWINS COPIED ${targetSuit}`,
    };
  }
  const targetValue = context.playerCard?.value ?? 5;
  let closest = rivalHand[0];
  let bestDiff = Math.abs(closest.value - targetValue);
  for (let i = 1; i < rivalHand.length; i += 1) {
    const diff = Math.abs(rivalHand[i].value - targetValue);
    if (diff < bestDiff || (diff === bestDiff && rivalHand[i].value > closest.value)) {
      closest = rivalHand[i];
      bestDiff = diff;
    }
  }
  return {
    card: closest,
    tellTriggered: false,
    tellNote: `TWINS MIRRORED VALUE ${closest.value}`,
  };
}

/**
 * 3. Admiral Sable (Iron Atoll):
 * Plays her cheapest card (lowest cost, then lowest value), hoarding cost-3 heavy cards.
 */
export function sablePlaysCheapest(rivalHand) {
  if (!rivalHand || rivalHand.length === 0) return null;
  const nonHeavy = rivalHand.filter((c) => c.cost < 3);
  if (nonHeavy.length > 0) {
    const card = pickCheapest(nonHeavy);
    const hoarded = rivalHand.some((c) => c.cost === 3);
    return {
      card,
      tellTriggered: true,
      tellNote: hoarded ? 'SABLE HOARDED COST-3' : `SABLE PLAYED CHEAPEST (${card.cost})`,
    };
  }
  const card = pickCheapest(rivalHand);
  return {
    card,
    tellTriggered: true,
    tellNote: 'SABLE UNLEASHED HEAVY',
  };
}

/**
 * 4. The Collector (Wreckwind):
 * Marks your most-played suit and plays a counter-suit card to beat it if held, else highest value.
 */
export function collectorMarksSuit(rivalHand, context = {}) {
  if (!rivalHand || rivalHand.length === 0) return null;
  const marked = mostPlayedSuit(context.playerHistory || [], context.playerCard || null);
  const counterSuit = marked ? suitCounterOf(marked) : null;
  const counters = counterSuit ? rivalHand.filter((c) => c.suit === counterSuit) : [];
  if (counters.length > 0) {
    const card = pickHighestValue(counters);
    return {
      card,
      tellTriggered: true,
      tellNote: `COLLECTOR COUNTERED ${marked}`,
      markedSuit: marked,
    };
  }
  const card = pickHighestValue(rivalHand);
  return {
    card,
    tellTriggered: false,
    tellNote: marked ? `COLLECTOR MARKED ${marked}` : 'COLLECTOR PLAYED HIGH',
    markedSuit: marked,
  };
}

/**
 * 5. Storm Jack (Crown of Storms):
 * Replays the suit you played last turn if held, else plays his highest raw value card.
 */
export function stormJackRepeatsLast(rivalHand, context = {}) {
  if (!rivalHand || rivalHand.length === 0) return null;
  const prevSuit = context.playerPrevSuit || null;
  const matching = prevSuit ? rivalHand.filter((c) => c.suit === prevSuit) : [];
  if (matching.length > 0) {
    const card = pickHighestValue(matching);
    return {
      card,
      tellTriggered: true,
      tellNote: `JACK REPEATED ${prevSuit}`,
    };
  }
  const card = pickHighestValue(rivalHand);
  return {
    card,
    tellTriggered: false,
    tellNote: prevSuit ? `JACK HAD NO ${prevSuit} · PLAYED HIGH` : 'JACK STRUCK HIGH',
  };
}

export const RIVALS = [
  {
    id: 'vex',
    index: 0,
    name: 'Captain Vex',
    shortName: 'VEX',
    route: 'Black Gull Pass',
    stampCode: 'BGP-01',
    hull: 14,
    tell: 'VEX ANSWERS YOUR SUIT',
    aiName: 'vexAnswersSuit',
    chooseCard: vexAnswersSuit,
  },
  {
    id: 'twins',
    index: 1,
    name: 'The Twins',
    shortName: 'TWINS',
    route: 'Broken Cloud',
    stampCode: 'BRC-02',
    hull: 16,
    tell: 'TWINS COPY YOUR SUIT',
    aiName: 'twinsCopySuit',
    chooseCard: twinsCopySuit,
  },
  {
    id: 'sable',
    index: 2,
    name: 'Admiral Sable',
    shortName: 'SABLE',
    route: 'Iron Atoll',
    stampCode: 'IRA-03',
    hull: 18,
    tell: 'SABLE HOARDS BIG CARDS',
    aiName: 'sablePlaysCheapest',
    chooseCard: sablePlaysCheapest,
  },
  {
    id: 'collector',
    index: 3,
    name: 'The Collector',
    shortName: 'COLLECTOR',
    route: 'Wreckwind',
    stampCode: 'WRK-04',
    hull: 20,
    tell: 'COLLECTOR MARKS YOUR SUIT',
    aiName: 'collectorMarksSuit',
    chooseCard: collectorMarksSuit,
  },
  {
    id: 'jack',
    index: 4,
    name: 'Storm Jack',
    shortName: 'JACK',
    route: 'Crown of Storms',
    stampCode: 'COS-05',
    hull: 22,
    tell: 'STORM JACK REPEATS YOUR LAST',
    aiName: 'stormJackRepeatsLast',
    chooseCard: stormJackRepeatsLast,
  },
];
