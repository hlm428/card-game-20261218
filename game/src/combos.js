// Combo detection from player play history and rival clash for LAST FLIGHT.
// 1. SPECIALIST: same suit twice in a row -> +3 damage
// 2. DELIVERY CHAIN: consecutive values -> +2 damage
// 3. VERSATILE CREW: three different suits in last 3 plays -> heal 3 hull
// 4. INTERCEPTION: matching value with rival card -> cancel 3 incoming damage (shield)

export const COMBO_RULES = [
  {
    id: 'SPECIALIST',
    name: 'SPECIALIST',
    trigger: 'Same suit twice in a row',
    effect: '+3 damage',
    kind: 'damage',
    amount: 3,
  },
  {
    id: 'DELIVERY_CHAIN',
    name: 'DELIVERY CHAIN',
    trigger: 'Consecutive values (e.g. 5 then 6 or 6 then 5)',
    effect: '+2 damage',
    kind: 'damage',
    amount: 2,
  },
  {
    id: 'VERSATILE_CREW',
    name: 'VERSATILE CREW',
    trigger: '3 different suits in your last 3 plays',
    effect: 'Heal 3 hull',
    kind: 'heal',
    amount: 3,
  },
  {
    id: 'INTERCEPTION',
    name: 'INTERCEPTION',
    trigger: 'Matching value with rival card',
    effect: 'Cancel 3 incoming damage',
    kind: 'shield',
    amount: 3,
  },
];

/** True when player played the same suit twice in a row. */
export function isSpecialist(playerCard, playerHistory) {
  if (!playerCard || !playerHistory || playerHistory.length === 0) return false;
  const prev = playerHistory[playerHistory.length - 1];
  return prev.suit === playerCard.suit;
}

/** True when player played consecutive values (ascending or descending by 1). */
export function isDeliveryChain(playerCard, playerHistory) {
  if (!playerCard || !playerHistory || playerHistory.length === 0) return false;
  const prev = playerHistory[playerHistory.length - 1];
  return Math.abs(playerCard.value - prev.value) === 1;
}

/** True when the last 3 player plays (previous 2 + current) are 3 distinct suits. */
export function isVersatileCrew(playerCard, playerHistory) {
  if (!playerCard || !playerHistory || playerHistory.length < 2) return false;
  const prev1 = playerHistory[playerHistory.length - 1];
  const prev2 = playerHistory[playerHistory.length - 2];
  return (
    playerCard.suit !== prev1.suit &&
    playerCard.suit !== prev2.suit &&
    prev1.suit !== prev2.suit
  );
}

/** True when player card raw value matches rival card raw value. */
export function isInterception(playerCard, rivalCard) {
  if (!playerCard || !rivalCard) return false;
  return playerCard.value === rivalCard.value;
}

/**
 * Evaluate all 4 combos for the current play.
 * `playerHistory` is the list of player cards played BEFORE `playerCard` in this duel.
 */
export function detectCombos(playerCard, rivalCard, playerHistory = []) {
  const triggered = [];
  if (isSpecialist(playerCard, playerHistory)) {
    triggered.push({
      id: 'SPECIALIST',
      name: 'SPECIALIST',
      kind: 'damage',
      amount: 3,
      badge: 'SPECIALIST +3 DMG',
    });
  }
  if (isDeliveryChain(playerCard, playerHistory)) {
    triggered.push({
      id: 'DELIVERY_CHAIN',
      name: 'DELIVERY CHAIN',
      kind: 'damage',
      amount: 2,
      badge: 'DELIVERY CHAIN +2 DMG',
    });
  }
  if (isVersatileCrew(playerCard, playerHistory)) {
    triggered.push({
      id: 'VERSATILE_CREW',
      name: 'VERSATILE CREW',
      kind: 'heal',
      amount: 3,
      badge: 'VERSATILE CREW +3 HULL',
    });
  }
  if (isInterception(playerCard, rivalCard)) {
    triggered.push({
      id: 'INTERCEPTION',
      name: 'INTERCEPTION',
      kind: 'shield',
      amount: 3,
      badge: 'INTERCEPTION −3 INCOMING',
    });
  }
  return triggered;
}
