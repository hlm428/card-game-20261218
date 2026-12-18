// Automated logic & consistency tests for LAST FLIGHT (runs directly in Node 22).
import assert from 'node:assert/strict';
import { DECK_SIZE, buildDeck, cardCost, createRng, shuffle } from './game/src/cards.js';
import { detectCombos } from './game/src/combos.js';
import {
  SCREEN_CAMPAIGN_LOSS,
  SCREEN_CAMPAIGN_WIN,
  SCREEN_DUEL_LOSS,
  SCREEN_DUEL_WIN,
  SCREEN_PLAY,
  SCREEN_TELL,
  SCREEN_TITLE,
  SCREEN_WINLOSS_SPLIT,
  canAffordCard,
  createCampaignState,
  playCard,
  resolveTrick,
  startDuel,
  ventFuel,
} from './game/src/duel.js';
import {
  RIVALS,
  collectorMarksSuit,
  sablePlaysCheapest,
  stormJackRepeatsLast,
  twinsCopySuit,
  vexAnswersSuit,
} from './game/src/rivals.js';
import { stageShot } from './game/src/shots.js';
import {
  SUIT_CRATE,
  SUIT_FLARE,
  SUIT_GEAR,
  SUIT_WING,
  suitBeats,
} from './game/src/suits.js';

function card(suit, value) {
  return { id: `${suit}-${value}`, suit, value, cost: cardCost(value) };
}

// 1. Deck: 36 unique cards across 4 suits x values 1-9
const deck = buildDeck();
assert.equal(deck.length, DECK_SIZE, 'Deck must have 36 cards');
assert.equal(new Set(deck.map((c) => c.id)).size, 36, 'All 36 card IDs must be unique');

// Deterministic shuffle check
const s1 = shuffle(deck, createRng(42)).map((c) => c.id);
const s2 = shuffle(deck, createRng(42)).map((c) => c.id);
assert.deepEqual(s1, s2, 'Seeded shuffle must be deterministic');

// 2. Fuel cost tiers: 1-3 -> 1, 4-6 -> 2, 7-9 -> 3
for (let v = 1; v <= 3; v += 1) assert.equal(cardCost(v), 1);
for (let v = 4; v <= 6; v += 1) assert.equal(cardCost(v), 2);
for (let v = 7; v <= 9; v += 1) assert.equal(cardCost(v), 3);

// 3. Suit counter wheel: WING > CRATE > GEAR > FLARE > WING
assert.equal(suitBeats(SUIT_WING, SUIT_CRATE), true);
assert.equal(suitBeats(SUIT_CRATE, SUIT_GEAR), true);
assert.equal(suitBeats(SUIT_GEAR, SUIT_FLARE), true);
assert.equal(suitBeats(SUIT_FLARE, SUIT_WING), true);
assert.equal(suitBeats(SUIT_CRATE, SUIT_WING), false);
assert.equal(suitBeats(SUIT_WING, SUIT_GEAR), false);

// 4. Suit special rules in resolveTrick
// WING speed upset (+2 when rival raw value is higher)
const wingUpset = resolveTrick({
  playerCard: card(SUIT_WING, 4),
  rivalCard: card(SUIT_GEAR, 6),
});
assert.equal(wingUpset.playerEffective, 6, 'WING 4 vs raw 6 gets +2 speed upset -> 6');

// CRATE cargo pair (+3 when previous suit was CRATE)
const cratePair = resolveTrick({
  playerCard: card(SUIT_CRATE, 5),
  rivalCard: card(SUIT_CRATE, 7),
  playerHistory: [card(SUIT_CRATE, 2)],
});
assert.equal(cratePair.playerEffective, 8, 'CRATE 5 after CRATE gets +3 cargo pair -> 8');

// GEAR grants next card discount
const gearTrick = resolveTrick({
  playerCard: card(SUIT_GEAR, 5),
  rivalCard: card(SUIT_WING, 5),
});
assert.equal(gearTrick.grantsPlayerDiscount, true, 'GEAR must grant next-card cost -1');

// FLARE reduces rival effective by 2
const flareTrick = resolveTrick({
  playerCard: card(SUIT_FLARE, 4),
  rivalCard: card(SUIT_CRATE, 6),
});
assert.equal(flareTrick.rivalEffective, 4, 'FLARE must reduce rival effective by 2');

// 5. All 4 combos trigger cleanly
const specialist = detectCombos(card(SUIT_WING, 6), card(SUIT_GEAR, 2), [card(SUIT_WING, 3)]);
assert.ok(specialist.some((c) => c.id === 'SPECIALIST' && c.amount === 3), 'SPECIALIST should trigger');

const deliveryChain = detectCombos(card(SUIT_CRATE, 6), card(SUIT_GEAR, 2), [card(SUIT_WING, 5)]);
assert.ok(deliveryChain.some((c) => c.id === 'DELIVERY_CHAIN' && c.amount === 2), 'DELIVERY CHAIN should trigger');

const versatile = detectCombos(card(SUIT_GEAR, 4), card(SUIT_FLARE, 9), [
  card(SUIT_WING, 2),
  card(SUIT_CRATE, 7),
]);
assert.ok(versatile.some((c) => c.id === 'VERSATILE_CREW' && c.amount === 3), 'VERSATILE CREW should trigger');

const interception = detectCombos(card(SUIT_WING, 5), card(SUIT_CRATE, 5), []);
assert.ok(interception.some((c) => c.id === 'INTERCEPTION' && c.amount === 3), 'INTERCEPTION should trigger');

// 6. All 5 named rival AI functions pick expected cards
assert.equal(RIVALS.length, 5, 'Must have 5 rivals');

// Captain Vex: answers suit when held, else highest value
const vexHand = [card(SUIT_WING, 3), card(SUIT_CRATE, 9), card(SUIT_GEAR, 5)];
assert.equal(vexAnswersSuit(vexHand, { playerCard: card(SUIT_WING, 7) }).card.id, 'WING-3');
assert.equal(vexAnswersSuit(vexHand, { playerCard: card(SUIT_FLARE, 2) }).card.id, 'CRATE-9');

// The Twins: plays just-played suit if held
const twinsHand = [card(SUIT_CRATE, 8), card(SUIT_WING, 5), card(SUIT_GEAR, 2)];
assert.equal(twinsCopySuit(twinsHand, { playerCard: card(SUIT_CRATE, 4) }).card.id, 'CRATE-8');

// Admiral Sable: plays cheapest, hoards cost-3
const sableHand = [card(SUIT_WING, 9), card(SUIT_CRATE, 5), card(SUIT_FLARE, 2)];
assert.equal(sablePlaysCheapest(sableHand).card.id, 'FLARE-2');

// The Collector: marks most-played suit and plays its counter if held
const collectorHand = [card(SUIT_WING, 4), card(SUIT_GEAR, 8), card(SUIT_FLARE, 6)];
const collectorPick = collectorMarksSuit(collectorHand, {
  playerHistory: [card(SUIT_CRATE, 3), card(SUIT_CRATE, 5)],
  playerCard: card(SUIT_GEAR, 2),
});
// Most-played is CRATE; counter to CRATE is WING -> picks WING-4
assert.equal(collectorPick.card.id, 'WING-4');

// Storm Jack: replays suit played last turn if held
const jackHand = [card(SUIT_FLARE, 4), card(SUIT_CRATE, 9), card(SUIT_GEAR, 3)];
assert.equal(stormJackRepeatsLast(jackHand, { playerPrevSuit: SUIT_FLARE }).card.id, 'FLARE-4');
assert.equal(stormJackRepeatsLast(jackHand, { playerPrevSuit: SUIT_WING }).card.id, 'CRATE-9');

// 7. Full simulated duel reaches hull 0 (player or rival)
const sim = createCampaignState(99);
startDuel(sim);
let safety = 0;
while (sim.screen === SCREEN_PLAY && safety < 100) {
  safety += 1;
  const playableIdx = sim.playerHand.findIndex((c) => canAffordCard(sim, c));
  if (playableIdx === -1) {
    ventFuel(sim);
  } else {
    playCard(sim, playableIdx);
  }
}
assert.ok(safety < 100, 'Simulated duel should finish well within 100 turns');
assert.ok(
  sim.playerHull === 0 || sim.rivalHull === 0,
  `Simulated duel must reach hull 0 (got player=${sim.playerHull}, rival=${sim.rivalHull})`,
);
assert.ok(
  [SCREEN_DUEL_WIN, SCREEN_DUEL_LOSS, SCREEN_CAMPAIGN_WIN, SCREEN_CAMPAIGN_LOSS].includes(sim.screen),
  `Simulated duel ended in valid terminal state (${sim.screen})`,
);

// 8. Verify all 4 deterministic screenshot states are internally consistent
const cover = stageShot('cover', 7);
assert.equal(cover.screen, SCREEN_PLAY);
assert.equal(cover.rival.shortName, 'VEX');
assert.equal(cover.rivalHull, 9);
assert.equal(cover.playerHull, 14);
assert.equal(cover.crates, 2);
assert.equal(cover.fuel, 3);
assert.equal(cover.playerHand.length, 5);
assert.equal(cover.rivalHand.length, 3);
assert.equal(cover.lastResolution.headline, 'WING 8 BEATS CRATE 6');
const coverVisibleIds = [
  ...cover.playerHand.map((c) => c.id),
  ...cover.rivalHand.map((c) => c.id),
  cover.lastResolution.playerCard.id,
  cover.lastResolution.rivalCard.id,
];
assert.equal(new Set(coverVisibleIds).size, 10, 'All 10 visible cards on cover must be unique');

const title = stageShot('title', 7);
assert.equal(title.screen, SCREEN_TITLE);

const tell = stageShot('tell', 7);
assert.equal(tell.screen, SCREEN_TELL);
assert.equal(tell.rival.shortName, 'TWINS');
assert.equal(tell.rivalHull, 16);
assert.equal(tell.playerHull, 14);
assert.deepEqual(tell.lastResolution.tellLines, [
  'CRATE 8 BEATS CRATE 4',
  'TWINS COPIED CRATE',
  'HULL 20 → 14',
]);

const winloss = stageShot('winloss', 7);
assert.equal(winloss.screen, SCREEN_WINLOSS_SPLIT);
assert.equal(winloss.splitPair.loss.screen, SCREEN_CAMPAIGN_LOSS);
assert.equal(winloss.splitPair.loss.playerHull, 0);
assert.equal(winloss.splitPair.loss.crates, 0);
assert.equal(winloss.splitPair.win.screen, SCREEN_CAMPAIGN_WIN);
assert.equal(winloss.splitPair.win.rivalHull, 0);
assert.equal(winloss.splitPair.win.stamps.filter(Boolean).length, 5);

console.log(
  `PASS: 36-card deck, costs, wheel, suit rules, 4 combos, 5 rival AIs, full duel (${safety} turns -> ${sim.screen}), and all 4 deterministic shot states verified.`,
);
