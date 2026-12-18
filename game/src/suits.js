// Suit definitions, counter wheel, and inline vector silhouettes for LAST FLIGHT.
// Four suits: WING (cyan wing), CRATE (amber square crate), GEAR (orange cog), FLARE (magenta burst).
// Wheel: WING > CRATE > GEAR > FLARE > WING (+2 effective value).

export const SUIT_WING = 'WING';
export const SUIT_CRATE = 'CRATE';
export const SUIT_GEAR = 'GEAR';
export const SUIT_FLARE = 'FLARE';

export const SUIT_ORDER = [SUIT_WING, SUIT_CRATE, SUIT_GEAR, SUIT_FLARE];

export const WHEEL_BONUS = 2;

export const SUITS = {
  [SUIT_WING]: {
    id: SUIT_WING,
    name: 'WING',
    beats: SUIT_CRATE,
    beatenBy: SUIT_FLARE,
    color: '#0284c7',
    fill: '#06b6d4',
    stroke: '#0c4a6e',
    tint: '#e0f7fa',
    ruleShort: '+2 if rival raw > yours',
    ruleName: 'SPEED UPSET',
  },
  [SUIT_CRATE]: {
    id: SUIT_CRATE,
    name: 'CRATE',
    beats: SUIT_GEAR,
    beatenBy: SUIT_WING,
    color: '#b45309',
    fill: '#f59e0b',
    stroke: '#78350f',
    tint: '#fef3c7',
    ruleShort: '+3 if prev suit was CRATE',
    ruleName: 'CARGO PAIR',
  },
  [SUIT_GEAR]: {
    id: SUIT_GEAR,
    name: 'GEAR',
    beats: SUIT_FLARE,
    beatenBy: SUIT_CRATE,
    color: '#c2410c',
    fill: '#f97316',
    stroke: '#7c2d12',
    tint: '#ffedd5',
    ruleShort: 'Next card costs -1 fuel',
    ruleName: 'OVERDRIVE',
  },
  [SUIT_FLARE]: {
    id: SUIT_FLARE,
    name: 'FLARE',
    beats: SUIT_WING,
    beatenBy: SUIT_GEAR,
    color: '#a21caf',
    fill: '#e11d8a',
    stroke: '#701a75',
    tint: '#fce7f3',
    ruleShort: 'Rival effective -2',
    ruleName: 'SIGNAL BLIND',
  },
};

/** Returns true if attackerSuit beats defenderSuit on the counter wheel. */
export function suitBeats(attackerSuit, defenderSuit) {
  const info = SUITS[attackerSuit];
  return Boolean(info && info.beats === defenderSuit);
}

/** Returns the suit that counters targetSuit (beats targetSuit on the wheel). */
export function suitCounterOf(targetSuit) {
  const info = SUITS[targetSuit];
  return info ? info.beatenBy : SUIT_WING;
}

/** Returns the suit that targetSuit beats on the wheel. */
export function suitBeatenBy(targetSuit) {
  const info = SUITS[targetSuit];
  return info ? info.beats : SUIT_CRATE;
}

/** Returns inline SVG markup for a suit's unmistakable silhouette shape. */
export function suitSvg(suitId, className = 'suit-svg') {
  const suit = SUITS[suitId] || SUITS[SUIT_WING];
  if (suitId === SUIT_WING) {
    return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 44 C14 22 32 10 56 10 C49 21 43 27 35 31 L50 31 C42 40 31 44 19 45 L33 49 C24 53 15 53 8 44 Z"
        fill="${suit.fill}" stroke="${suit.stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M18 39 C26 28 36 21 48 16" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  if (suitId === SUIT_CRATE) {
    return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="10" width="44" height="44" rx="5" fill="${suit.fill}" stroke="${suit.stroke}" stroke-width="3.5"/>
      <rect x="18" y="18" width="28" height="28" fill="${suit.tint}" stroke="${suit.stroke}" stroke-width="3"/>
      <line x1="18" y1="18" x2="46" y2="46" stroke="${suit.stroke}" stroke-width="3.5"/>
      <line x1="46" y1="18" x2="18" y2="46" stroke="${suit.stroke}" stroke-width="3.5"/>
      <rect x="10" y="10" width="44" height="44" rx="5" fill="none" stroke="${suit.stroke}" stroke-width="3.5"/>
    </svg>`;
  }
  if (suitId === SUIT_GEAR) {
    return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M27 7 H37 L39 14 A19 19 0 0 1 44 16 L50 12 L57 19 L53 25 A19 19 0 0 1 55 30 L61 32 V42 L54 44 A19 19 0 0 1 52 48 L56 54 L49 60 L43 56 A19 19 0 0 1 38 58 L36 62 H26 L24 56 A19 19 0 0 1 19 54 L13 58 L7 51 L11 45 A19 19 0 0 1 9 40 L3 38 V28 L10 26 A19 19 0 0 1 12 21 L8 15 L15 9 L21 13 A19 19 0 0 1 26 11 Z"
        transform="translate(0 -2) scale(0.96 0.96) translate(1.3 1.3)"
        fill="${suit.fill}" stroke="${suit.stroke}" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="32" cy="32" r="10" fill="${suit.tint}" stroke="${suit.stroke}" stroke-width="3.5"/>
      <circle cx="32" cy="32" r="4" fill="${suit.stroke}"/>
    </svg>`;
  }
  return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,5 39,22 57,15 44,30 60,40 41,42 45,59 32,46 19,59 23,42 4,40 20,30 7,15 25,22"
      fill="${suit.fill}" stroke="${suit.stroke}" stroke-width="3.2" stroke-linejoin="round"/>
    <circle cx="32" cy="33" r="8" fill="#ffffff" stroke="${suit.stroke}" stroke-width="3"/>
  </svg>`;
}
