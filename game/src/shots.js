// Deterministic screenshot scene builders for ?shot=cover|title|tell|winloss.
// Every shot executes real duel.js playCard() calls so all hulls, fuel, crates, and cards are 100% consistent.
import { buildDeck, createRng, shuffle } from './cards.js';
import {
  SCREEN_TELL,
  SCREEN_TITLE,
  SCREEN_WINLOSS_SPLIT,
  createCampaignState,
  dealFreshDuel,
  playCard,
} from './duel.js';

/** Build a deck-partitioned custom setup guaranteeing all 36 cards remain unique. */
function makeCustomSetup(playerIds, rivalIds, topDrawIds, seed = 7) {
  const byId = new Map(buildDeck().map((c) => [c.id, c]));
  const take = (id) => {
    const card = byId.get(id);
    if (!card) throw new Error(`Missing card ${id}`);
    byId.delete(id);
    return card;
  };
  const playerHand = playerIds.map(take);
  const rivalHand = rivalIds.map(take);
  // drawCards pops from the end of drawPile, so reverse topDrawIds to place first-drawn at the end.
  const topDraws = topDrawIds.map(take).reverse();
  const rest = shuffle([...byId.values()], createRng(seed));
  return {
    playerHand,
    rivalHand,
    drawPile: [...rest, ...topDraws],
  };
}

/**
 * ?shot=cover: Mid-action duel vs Captain Vex (Black Gull Pass), 2 of 3 crates remaining.
 * Executes 3 real playCard() turns resulting in VEX 9, YOU 14, FUEL 3, WING 8 BEATS CRATE 6.
 */
export function buildCoverShot(seed = 7) {
  const state = createCampaignState(seed);
  state.crates = 2; // 1 crate previously lost -> 2 OF 3 CRATES (one cracked)
  const setup = makeCustomSetup(
    ['WING-3', 'GEAR-9', 'WING-8', 'CRATE-4', 'FLARE-7'],
    ['FLARE-3', 'CRATE-2', 'FLARE-1'],
    // Draw order (player then rival each turn):
    // Turn 1 draws: player GEAR-5, rival CRATE-8
    // Turn 2 draws: player WING-2, rival CRATE-6
    // Turn 3 draws: player WING-6, rival GEAR-7
    ['GEAR-5', 'CRATE-8', 'WING-2', 'CRATE-6', 'WING-6', 'GEAR-7'],
    seed,
  );
  dealFreshDuel(state, 0, setup);
  // Turn 1: WING 3 vs FLARE 3 (Interception cancels 3 -> YOU 20->17, VEX 14, FUEL 4)
  playCard(state, 0);
  // Turn 2: GEAR 9 vs CRATE 8 (CRATE beats GEAR -> YOU 17->14, VEX 14, FUEL 3, GEAR -1)
  playCard(state, 0);
  // Turn 3: WING 8 vs CRATE 6 (WING beats CRATE + Delivery Chain -> VEX 14->9, YOU 14, FUEL 3)
  playCard(state, 0);
  return state;
}

/** ?shot=title: Full title screen showing stakes, 5 captains with tells, 3 crates, and 5 route stamps. */
export function buildTitleShot(seed = 7) {
  const state = createCampaignState(seed);
  state.screen = SCREEN_TITLE;
  return state;
}

/**
 * ?shot=tell: Rival tell close-up against The Twins (Broken Cloud).
 * Player plays CRATE 4; Twins copy CRATE with CRATE 8 -> CRATE 8 BEATS CRATE 4 / TWINS COPIED CRATE / HULL 20 -> 14.
 */
export function buildTellShot(seed = 7) {
  const state = createCampaignState(seed);
  state.stamps[0] = true;
  state.crates = 3;
  const setup = makeCustomSetup(
    ['CRATE-4', 'WING-7', 'GEAR-5', 'FLARE-6', 'WING-2'],
    ['CRATE-8', 'WING-5', 'GEAR-3'],
    ['FLARE-9', 'FLARE-2'],
    seed,
  );
  dealFreshDuel(state, 1, setup);
  playCard(state, 0);
  state.screen = SCREEN_TELL;
  return state;
}

/**
 * ?shot=winloss: Vertical split comparing a real campaign loss state (ISLAND DARK, 0 of 3 crates)
 * on the left and a real campaign win state (STAMPED, 5 of 5 routes, Storm Jack hull 0) on the right.
 */
export function buildWinLossShot(seed = 7) {
  // Real campaign loss state: 1 crate left vs Admiral Sable, fatal blow drops hull to 0 and crates to 0.
  const lossState = createCampaignState(seed);
  lossState.crates = 1;
  lossState.stamps = [true, true, false, false, false];
  const lossSetup = makeCustomSetup(
    ['GEAR-1', 'WING-4', 'CRATE-2', 'FLARE-2', 'WING-5'],
    ['CRATE-3', 'WING-7', 'FLARE-8'],
    ['GEAR-6', 'CRATE-5'],
    seed + 11,
  );
  dealFreshDuel(lossState, 2, lossSetup);
  lossState.playerHull = 4;
  lossState.rivalHull = 11;
  // Player plays GEAR 1 vs Sable's cheapest CRATE 3 (+2 wheel -> eff 5 vs 1 -> diff 4 + 2 = 6 dmg -> hull 0, crates 0)
  playCard(lossState, 0);

  // Real campaign win state: Route 5 vs Storm Jack, 4 routes stamped, final blow drops Jack's hull to 0.
  const winState = createCampaignState(seed);
  winState.crates = 2;
  winState.stamps = [true, true, true, true, false];
  const winSetup = makeCustomSetup(
    ['WING-9', 'CRATE-6', 'GEAR-4', 'FLARE-7', 'WING-3'],
    ['CRATE-5', 'GEAR-3', 'FLARE-2'],
    ['CRATE-8', 'WING-4'],
    seed + 23,
  );
  dealFreshDuel(winState, 4, winSetup);
  winState.playerHull = 12;
  winState.rivalHull = 6;
  // Player plays WING 9 (+2 wheel -> eff 11) vs Jack's highest CRATE 5 (eff 5) -> 8 dmg -> Jack hull 0, 5 of 5 routes!
  playCard(winState, 0);

  const host = createCampaignState(seed);
  host.screen = SCREEN_WINLOSS_SPLIT;
  host.splitPair = { loss: lossState, win: winState };
  return host;
}

/** Stage a named screenshot state (cover, title, tell, winloss) deterministically. */
export function stageShot(shotName, seed = 7) {
  if (shotName === 'cover') return buildCoverShot(seed);
  if (shotName === 'title') return buildTitleShot(seed);
  if (shotName === 'tell') return buildTellShot(seed);
  if (shotName === 'winloss') return buildWinLossShot(seed);
  return buildTitleShot(seed);
}
