// Complete duel and 5-route campaign state machine for LAST FLIGHT (DOM-free).
import { buildDeck, createRng, drawCards, shuffle } from './cards.js';
import { detectCombos } from './combos.js';
import { RIVALS } from './rivals.js';
import {
  SUIT_CRATE,
  SUIT_FLARE,
  SUIT_GEAR,
  SUIT_WING,
  WHEEL_BONUS,
  suitBeats,
} from './suits.js';

export const PLAYER_MAX_HULL = 20;
export const STARTING_CRATES = 3;
export const PLAYER_HAND_SIZE = 5;
export const RIVAL_HAND_SIZE = 3;
export const FUEL_START = 3;
export const FUEL_PER_TURN = 2;
export const FUEL_MAX = 5;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_TELL = 'tell';
export const SCREEN_DUEL_WIN = 'duel_win';
export const SCREEN_DUEL_LOSS = 'duel_loss';
export const SCREEN_CAMPAIGN_WIN = 'campaign_win';
export const SCREEN_CAMPAIGN_LOSS = 'campaign_loss';
export const SCREEN_WINLOSS_SPLIT = 'winloss';

/** Effective fuel cost of a card for the player, applying any active GEAR discount. */
export function effectiveCardCost(card, nextCardDiscount = 0) {
  return Math.max(0, card.cost - nextCardDiscount);
}

/** True if the player currently has enough fuel to play `card`. */
export function canAffordCard(state, card) {
  return effectiveCardCost(card, state.nextCardDiscount) <= state.fuel;
}

/** True if the player has at least one affordable card in hand. */
export function hasPlayableCard(state) {
  return state.playerHand.some((card) => canAffordCard(state, card));
}

/** Create a brand-new campaign starting at the title screen (or Route 1 ready to play). */
export function createCampaignState(seed = 7) {
  const numericSeed = (Number(seed) >>> 0) || 7;
  const state = {
    seed: numericSeed,
    rng: createRng(numericSeed),
    screen: SCREEN_TITLE,
    helpOpen: false,
    routeIndex: 0,
    crates: STARTING_CRATES,
    stamps: RIVALS.map(() => false),
    rival: RIVALS[0],
    turn: 1,
    playerHull: PLAYER_MAX_HULL,
    playerMaxHull: PLAYER_MAX_HULL,
    rivalHull: RIVALS[0].hull,
    rivalMaxHull: RIVALS[0].hull,
    fuel: FUEL_START,
    nextCardDiscount: 0,
    drawPile: [],
    discardPile: [],
    playerHand: [],
    rivalHand: [],
    playerHistory: [],
    rivalHistory: [],
    lastResolution: null,
    splitPair: null,
  };
  dealFreshDuel(state, 0);
  state.screen = SCREEN_TITLE;
  return state;
}

/** Reset and deal a fresh duel against RIVALS[routeIndex], preserving crates and stamps. */
export function dealFreshDuel(state, routeIndex = state.routeIndex, customSetup = null) {
  const rival = RIVALS[routeIndex] || RIVALS[0];
  state.routeIndex = rival.index;
  state.rival = rival;
  state.turn = 1;
  state.playerHull = PLAYER_MAX_HULL;
  state.playerMaxHull = PLAYER_MAX_HULL;
  state.rivalHull = rival.hull;
  state.rivalMaxHull = rival.hull;
  state.fuel = FUEL_START;
  state.nextCardDiscount = 0;
  state.playerHistory = [];
  state.rivalHistory = [];
  state.lastResolution = null;
  state.discardPile = [];

  if (customSetup) {
    state.playerHand = customSetup.playerHand.slice();
    state.rivalHand = customSetup.rivalHand.slice();
    state.drawPile = customSetup.drawPile.slice();
  } else {
    const deck = shuffle(buildDeck(), state.rng);
    state.drawPile = deck;
    state.playerHand = drawCards(state.drawPile, state.discardPile, PLAYER_HAND_SIZE, state.rng);
    state.rivalHand = drawCards(state.drawPile, state.discardPile, RIVAL_HAND_SIZE, state.rng);
  }
  state.screen = SCREEN_PLAY;
  return state;
}

/** Start the campaign from Title screen into Route 1 duel. */
export function startDuel(state) {
  state.screen = SCREEN_PLAY;
  return state;
}

/**
 * Pure trick resolver: computes effective values, suit rules, combos, and hull changes
 * without mutating `state`.
 */
export function resolveTrick({
  playerCard,
  rivalCard,
  playerHistory = [],
  rivalHistory = [],
  playerHull = PLAYER_MAX_HULL,
  rivalHull = 14,
  rivalShortName = 'VEX',
  tellNote = '',
  tellTriggered = false,
}) {
  const playerPrevSuit = playerHistory.length > 0 ? playerHistory[playerHistory.length - 1].suit : null;
  const rivalPrevSuit = rivalHistory.length > 0 ? rivalHistory[rivalHistory.length - 1].suit : null;

  let playerEff = playerCard.value;
  let rivalEff = rivalCard.value;
  const playerMods = [];
  const rivalMods = [];

  // 1. Suit counter wheel (+2 effective)
  const playerWinsWheel = suitBeats(playerCard.suit, rivalCard.suit);
  const rivalWinsWheel = suitBeats(rivalCard.suit, playerCard.suit);
  if (playerWinsWheel) {
    playerEff += WHEEL_BONUS;
    playerMods.push('WHEEL +2');
  }
  if (rivalWinsWheel) {
    rivalEff += WHEEL_BONUS;
    rivalMods.push('WHEEL +2');
  }

  // 2. Suit special rules
  // WING: +2 effective if opposing raw value is higher (speed upset)
  if (playerCard.suit === SUIT_WING && rivalCard.value > playerCard.value) {
    playerEff += 2;
    playerMods.push('SPEED UPSET +2');
  }
  if (rivalCard.suit === SUIT_WING && playerCard.value > rivalCard.value) {
    rivalEff += 2;
    rivalMods.push('SPEED UPSET +2');
  }

  // CRATE: +3 effective if previous played suit was CRATE (cargo pair)
  if (playerCard.suit === SUIT_CRATE && playerPrevSuit === SUIT_CRATE) {
    playerEff += 3;
    playerMods.push('CARGO PAIR +3');
  }
  if (rivalCard.suit === SUIT_CRATE && rivalPrevSuit === SUIT_CRATE) {
    rivalEff += 3;
    rivalMods.push('CARGO PAIR +3');
  }

  // FLARE: reduces opposing effective value by 2
  if (playerCard.suit === SUIT_FLARE) {
    rivalEff = Math.max(0, rivalEff - 2);
    playerMods.push('FLARE −2 RIVAL');
  }
  if (rivalCard.suit === SUIT_FLARE) {
    playerEff = Math.max(0, playerEff - 2);
    rivalMods.push('FLARE −2 YOU');
  }

  // GEAR: grants next-card fuel discount of 1 (min 0)
  const grantsPlayerDiscount = playerCard.suit === SUIT_GEAR;
  if (grantsPlayerDiscount) {
    playerMods.push('NEXT COST −1');
  }

  // 3. Player combos from play history + rival value match
  const combos = detectCombos(playerCard, rivalCard, playerHistory);
  const comboDamage = combos
    .filter((c) => c.kind === 'damage')
    .reduce((sum, c) => sum + c.amount, 0);
  const comboHeal = combos
    .filter((c) => c.kind === 'heal')
    .reduce((sum, c) => sum + c.amount, 0);
  const comboShield = combos
    .filter((c) => c.kind === 'shield')
    .reduce((sum, c) => sum + c.amount, 0);

  // 4. Determine winner and hull damage
  let winner = 'tie';
  let baseRivalDamage = 0;
  let basePlayerDamage = 0;
  if (playerEff > rivalEff) {
    winner = 'player';
    baseRivalDamage = (playerEff - rivalEff) + 2;
  } else if (rivalEff > playerEff) {
    winner = 'rival';
    basePlayerDamage = (rivalEff - playerEff) + 2;
  } else {
    winner = 'tie';
    baseRivalDamage = 1;
    basePlayerDamage = 1;
  }

  const rivalDamage = baseRivalDamage + comboDamage;
  const blockedDamage = Math.min(basePlayerDamage, comboShield);
  const playerDamage = Math.max(0, basePlayerDamage - comboShield);

  const playerHullAfter = Math.max(
    0,
    Math.min(PLAYER_MAX_HULL, playerHull - playerDamage + comboHeal),
  );
  const rivalHullAfter = Math.max(0, rivalHull - rivalDamage);

  // 5. Build clear, consistent clash headline & 3-line tell resolution summary
  let headline = '';
  if (winner === 'player') {
    headline = `${playerCard.suit} ${playerCard.value} BEATS ${rivalCard.suit} ${rivalCard.value}`;
  } else if (winner === 'rival') {
    headline = `${rivalCard.suit} ${rivalCard.value} BEATS ${playerCard.suit} ${playerCard.value}`;
  } else {
    headline = `CLASH TIE · ${playerCard.suit} ${playerCard.value} VS ${rivalCard.suit} ${rivalCard.value}`;
  }

  let hullLine = `HULL ${playerHull} → ${playerHullAfter}`;
  if (winner === 'player' && playerDamage === 0 && comboHeal === 0) {
    hullLine = `${rivalShortName} HULL ${rivalHull} → ${rivalHullAfter}`;
  } else if (winner === 'tie') {
    hullLine = `YOU ${playerHull}→${playerHullAfter} · ${rivalShortName} ${rivalHull}→${rivalHullAfter}`;
  }

  const tellLine = tellNote || `${rivalShortName} PLAYED ${rivalCard.suit} ${rivalCard.value}`;

  return {
    playerCard,
    rivalCard,
    playerEffective: playerEff,
    rivalEffective: rivalEff,
    playerMods,
    rivalMods,
    combos,
    comboDamage,
    comboHeal,
    comboShield,
    blockedDamage,
    winner,
    rivalDamage,
    playerDamage,
    playerHullBefore: playerHull,
    playerHullAfter,
    rivalHullBefore: rivalHull,
    rivalHullAfter,
    grantsPlayerDiscount,
    tellTriggered,
    tellNote: tellLine,
    headline,
    tellLines: [headline, tellLine, hullLine],
  };
}

/**
 * Play the card at `handIndex` from the player's hand:
 * pays fuel, runs the active rival's named AI on its 3 face-up cards, resolves damage/combos,
 * checks duel/campaign victory or loss, and draws back up + refills fuel.
 */
export function playCard(state, handIndex) {
  if (state.screen !== SCREEN_PLAY && state.screen !== SCREEN_TELL) {
    return null;
  }
  const card = state.playerHand[handIndex];
  if (!card) return null;

  const cost = effectiveCardCost(card, state.nextCardDiscount);
  if (cost > state.fuel) return null;
  if (state.rivalHand.length === 0) return null;

  // Pay fuel and remove played card from player hand
  state.fuel -= cost;
  state.playerHand.splice(handIndex, 1);

  // Rival AI picks from its 3 face-up cards
  const playerPrevSuit =
    state.playerHistory.length > 0
      ? state.playerHistory[state.playerHistory.length - 1].suit
      : null;
  const aiPick = state.rival.chooseCard(state.rivalHand, {
    playerCard: card,
    playerHistory: state.playerHistory,
    playerPrevSuit,
    turn: state.turn,
  });
  const rivalCard = aiPick ? aiPick.card : state.rivalHand[0];
  const rivalIndex = state.rivalHand.findIndex((c) => c.id === rivalCard.id);
  if (rivalIndex !== -1) state.rivalHand.splice(rivalIndex, 1);

  // Resolve trick rules + combos
  const resolution = resolveTrick({
    playerCard: card,
    rivalCard,
    playerHistory: state.playerHistory,
    rivalHistory: state.rivalHistory,
    playerHull: state.playerHull,
    rivalHull: state.rivalHull,
    rivalShortName: state.rival.shortName,
    tellNote: aiPick?.tellNote || '',
    tellTriggered: Boolean(aiPick?.tellTriggered),
  });

  // Update hulls, history, discount, discards
  state.playerHull = resolution.playerHullAfter;
  state.rivalHull = resolution.rivalHullAfter;
  state.playerHistory.push(card);
  state.rivalHistory.push(rivalCard);
  state.discardPile.push(card, rivalCard);
  state.nextCardDiscount = resolution.grantsPlayerDiscount ? 1 : 0;
  state.lastResolution = {
    ...resolution,
    turn: state.turn,
    costPaid: cost,
  };

  // Check duel outcome before drawing for next turn
  if (state.playerHull <= 0) {
    state.crates = Math.max(0, state.crates - 1);
    state.screen = state.crates === 0 ? SCREEN_CAMPAIGN_LOSS : SCREEN_DUEL_LOSS;
    return state.lastResolution;
  }

  if (state.rivalHull <= 0) {
    state.stamps[state.routeIndex] = true;
    const allStamped = state.routeIndex >= RIVALS.length - 1;
    state.screen = allStamped ? SCREEN_CAMPAIGN_WIN : SCREEN_DUEL_WIN;
    return state.lastResolution;
  }

  // Draw back up (player to 5, rival to 3) and add +2 fuel (max 5)
  const playerNeed = Math.max(0, PLAYER_HAND_SIZE - state.playerHand.length);
  const rivalNeed = Math.max(0, RIVAL_HAND_SIZE - state.rivalHand.length);
  if (playerNeed > 0) {
    state.playerHand.push(...drawCards(state.drawPile, state.discardPile, playerNeed, state.rng));
  }
  if (rivalNeed > 0) {
    state.rivalHand.push(...drawCards(state.drawPile, state.discardPile, rivalNeed, state.rng));
  }
  state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_PER_TURN);
  state.turn += 1;
  state.screen = SCREEN_PLAY;
  return state.lastResolution;
}

/** Fallback action when every card in the player's hand costs more than available fuel. */
export function ventFuel(state) {
  if (state.screen !== SCREEN_PLAY || hasPlayableCard(state)) return false;
  state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_PER_TURN);
  state.turn += 1;
  return true;
}

/** Advance to the next captain after winning a duel (hull refills to 20). */
export function advanceAfterDuel(state) {
  if (state.screen !== SCREEN_DUEL_WIN) return state;
  const nextIndex = Math.min(RIVALS.length - 1, state.routeIndex + 1);
  return dealFreshDuel(state, nextIndex);
}

/** Retry the same captain after losing a crate (hull refills, crates preserved). */
export function retryDuel(state) {
  if (state.screen !== SCREEN_DUEL_LOSS) return state;
  return dealFreshDuel(state, state.routeIndex);
}

/** Restart the entire 5-route campaign fresh (3 crates, Route 1, seed preserved). */
export function restartCampaign(state, newSeed = state.seed) {
  const fresh = createCampaignState(newSeed);
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
  return state;
}
