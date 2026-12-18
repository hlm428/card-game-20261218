// DOM renderer for LAST FLIGHT: Title, Duel Table (Cover), Tell Close-Up, Win/Loss Split, and Help.
import { COMBO_RULES } from './combos.js';
import {
  FUEL_MAX,
  SCREEN_CAMPAIGN_LOSS,
  SCREEN_CAMPAIGN_WIN,
  SCREEN_DUEL_LOSS,
  SCREEN_DUEL_WIN,
  SCREEN_PLAY,
  SCREEN_TELL,
  SCREEN_TITLE,
  SCREEN_WINLOSS_SPLIT,
  STARTING_CRATES,
  canAffordCard,
  effectiveCardCost,
  hasPlayableCard,
} from './duel.js';
import { RIVALS } from './rivals.js';
import { SUITS, SUIT_ORDER, suitSvg } from './suits.js';

/** Inline SVG for an intact, cracked, or shattered wooden airship delivery crate. */
function crateIconSvg(mode = 'intact', className = 'crate-svg') {
  if (mode === 'shattered') {
    return `<svg class="${className}" viewBox="0 0 110 110" aria-hidden="true">
      <polygon points="10,44 48,28 52,58 14,74" fill="#d97706" stroke="#451a03" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="58,20 98,34 86,62 52,50" fill="#f59e0b" stroke="#451a03" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="24,78 66,64 96,88 38,98" fill="#b45309" stroke="#451a03" stroke-width="4" stroke-linejoin="round"/>
      <line x1="16" y1="54" x2="46" y2="42" stroke="#451a03" stroke-width="3"/>
      <line x1="64" y1="30" x2="88" y2="44" stroke="#451a03" stroke-width="3"/>
      <path d="M52 8 L46 28 L64 46 L42 66 L60 98" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="8,24 22,18 18,30" fill="#fbbf24" stroke="#451a03" stroke-width="2.5"/>
      <polygon points="90,14 104,20 94,28" fill="#fbbf24" stroke="#451a03" stroke-width="2.5"/>
      <polygon points="94,68 106,74 96,82" fill="#d97706" stroke="#451a03" stroke-width="2.5"/>
    </svg>`;
  }
  if (mode === 'cracked') {
    return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="6" fill="#94a3b8" stroke="#334155" stroke-width="4"/>
      <rect x="14" y="14" width="36" height="36" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/>
      <line x1="14" y1="14" x2="50" y2="50" stroke="#64748b" stroke-width="2.5"/>
      <line x1="50" y1="14" x2="14" y2="50" stroke="#64748b" stroke-width="2.5"/>
      <path d="M36 4 L27 24 L39 34 L24 60" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="6" y="6" width="52" height="52" rx="6" fill="#f59e0b" stroke="#78350f" stroke-width="4"/>
    <rect x="14" y="14" width="36" height="36" fill="#fef3c7" stroke="#92400e" stroke-width="3"/>
    <line x1="14" y1="14" x2="50" y2="50" stroke="#92400e" stroke-width="3.5"/>
    <line x1="50" y1="14" x2="14" y2="50" stroke="#92400e" stroke-width="3.5"/>
    <rect x="6" y="6" width="52" height="52" rx="6" fill="none" stroke="#78350f" stroke-width="4"/>
  </svg>`;
}

/** Render 3 crate icons matching `remaining` crates out of 3. */
function renderCrateIcons(remaining, shatterLast = false) {
  const parts = [];
  for (let i = 0; i < STARTING_CRATES; i += 1) {
    let mode = 'intact';
    if (i >= remaining) {
      mode = shatterLast && i === 0 && remaining === 0 ? 'shattered' : 'cracked';
    }
    parts.push(crateIconSvg(mode, `crate-svg crate-${mode}`));
  }
  return parts.join('');
}

/** Render a single game card (interactive button for player hand, static face-up card otherwise). */
function renderCard(card, options = {}) {
  const {
    size = 'player',
    interactive = false,
    handIndex = -1,
    affordable = true,
    effectiveCost = card.cost,
    discounted = false,
    tag = '',
    extraClass = '',
  } = options;

  const suit = SUITS[card.suit];
  const costDisplay = effectiveCost;
  const keyHint = interactive && handIndex >= 0 ? `<span class="card-key">${handIndex + 1}</span>` : '';
  const tagHtml = tag ? `<span class="card-tag">${tag}</span>` : '';
  const costClass = discounted ? 'card-cost discounted' : 'card-cost';
  const dimClass = interactive && !affordable ? ' unaffordable' : '';
  const classes = `card card-${size} suit-${card.suit.toLowerCase()}${dimClass}${extraClass ? ` ${extraClass}` : ''}`;

  const inner = `
    ${tagHtml}
    ${keyHint}
    <div class="card-top">
      <span class="card-value">${card.value}</span>
      <span class="${costClass}" title="Fuel cost ${costDisplay}">${costDisplay}</span>
    </div>
    <div class="card-emblem">
      ${suitSvg(card.suit, 'card-suit-svg')}
      <span class="card-suit-name">${suit.name}</span>
    </div>
  `;

  if (interactive) {
    return `<button type="button" class="${classes}" data-action="play-card" data-index="${handIndex}" ${
      affordable ? '' : 'disabled'
    } aria-label="Play ${suit.name} ${card.value}, cost ${costDisplay} fuel">${inner}</button>`;
  }
  return `<div class="${classes}" aria-label="${suit.name} ${card.value}, cost ${costDisplay} fuel">${inner}</div>`;
}

/** Render the 5 route stamps strip. */
function renderStampsStrip(stamps, activeIndex = -1, compact = false) {
  return `<div class="stamps-row${compact ? ' compact' : ''}">
    ${RIVALS.map((rival, idx) => {
      const done = Boolean(stamps[idx]);
      const current = idx === activeIndex && !done;
      const cls = done ? 'stamp-chip stamped' : current ? 'stamp-chip active' : 'stamp-chip';
      return `<div class="${cls}" title="${rival.route} — ${rival.name}">
        <span class="stamp-num">${idx + 1}</span>
        <span class="stamp-code">${rival.stampCode}</span>
      </div>`;
    }).join('')}
  </div>`;
}

/** Render a compact suit counter wheel SVG (WING > CRATE > GEAR > FLARE > WING). */
function renderMiniWheel() {
  return `<div class="mini-wheel" aria-label="Suit counter wheel: Wing beats Crate beats Gear beats Flare beats Wing">
    <div class="mini-wheel-title">WHEEL +2</div>
    <div class="mini-wheel-grid">
      <span class="wheel-pill pill-wing">W</span>
      <span class="wheel-arrow">→</span>
      <span class="wheel-pill pill-crate">C</span>
      <span class="wheel-arrow">↓</span>
      <span class="wheel-pill pill-flare">F</span>
      <span class="wheel-arrow">←</span>
      <span class="wheel-pill pill-gear">G</span>
      <span class="wheel-arrow">↑</span>
    </div>
  </div>`;
}

/** Render the Title screen (?shot=title and initial boot). */
function renderTitleScreen(state) {
  return `<section class="screen screen-title">
    <header class="title-header">
      <div class="title-kicker">THE LAST MAIL AIRSHIP</div>
      <h1 class="title-main">LAST FLIGHT</h1>
      <div class="title-spec">36 CARDS · 4 SUITS · 5 CAPTAINS · 5 ROUTES</div>
    </header>

    <div class="title-stakes-bar">
      <div class="title-crates">
        ${renderCrateIcons(STARTING_CRATES)}
        <span class="title-crates-label">3 CRATES</span>
      </div>
      <p class="title-stakes">Lose a duel, lose a crate. Lose 3 and the island goes dark.</p>
      <div class="title-stamps-wrap">
        <span class="title-stamps-label">5 ROUTE STAMPS</span>
        ${renderStampsStrip([false, false, false, false, false], 0, true)}
      </div>
    </div>

    <div class="captain-grid">
      ${RIVALS.map(
        (rival) => `<article class="captain-chip">
          <div class="captain-chip-top">
            <span class="captain-route">R${rival.index + 1} · ${rival.route.toUpperCase()}</span>
            <span class="captain-hull">${rival.hull} HULL</span>
          </div>
          <div class="captain-name">${rival.name.toUpperCase()}</div>
          <div class="captain-tell">${rival.tell}</div>
        </article>`,
      ).join('')}
    </div>

    <footer class="title-actions">
      <button type="button" class="btn-play" data-action="start-game">PLAY</button>
      <div class="title-secondary">
        <div class="title-suits-strip">
          ${SUIT_ORDER.map(
            (id) => `<span class="title-suit-badge suit-${id.toLowerCase()}">
              ${suitSvg(id, 'title-suit-svg')}
              <strong>${id}</strong>
            </span>`,
          ).join('')}
        </div>
        <button type="button" class="btn-util" data-action="toggle-help">RULES [H]</button>
      </div>
    </footer>
  </section>`;
}

/** Render the active Duel Table (used for live play and ?shot=cover). */
function renderPlayScreen(state) {
  const res = state.lastResolution;
  const playable = hasPlayableCard(state);
  const fuelCells = Array.from({ length: FUEL_MAX }, (_, i) => {
    const filled = i < state.fuel;
    return `<span class="fuel-pip${filled ? ' filled' : ''}"></span>`;
  }).join('');

  const centerArenaHtml = res
    ? `<div class="clash-stage">
        <div class="flight-wrap">
          <div class="flight-trail" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          ${renderCard(res.playerCard, {
            size: 'clash',
            effectiveCost: res.playerCard.cost,
            extraClass: 'card-flight-player',
            tag: 'YOU',
          })}
        </div>

        <div class="clash-center">
          <div class="clash-banner">${res.headline}</div>
          <div class="clash-subrow">
            <span class="clash-chip chip-tell">${res.tellNote}</span>
            ${
              res.combos.length > 0
                ? res.combos.map((c) => `<span class="clash-chip chip-combo">${c.badge}</span>`).join('')
                : ''
            }
            ${
              res.winner === 'player'
                ? `<span class="clash-chip chip-dmg">${state.rival.shortName} −${res.rivalDamage} HULL</span>`
                : res.winner === 'rival'
                  ? `<span class="clash-chip chip-hurt">YOU −${res.playerDamage} HULL</span>`
                  : `<span class="clash-chip chip-tie">TIE −1 HULL</span>`
            }
          </div>
        </div>

        <div class="rival-clash-wrap">
          ${renderCard(res.rivalCard, {
            size: 'clash',
            effectiveCost: res.rivalCard.cost,
            extraClass: 'card-clash-rival',
            tag: state.rival.shortName,
          })}
        </div>
      </div>`
    : `<div class="clash-stage clash-idle">
        <div class="clash-center">
          <div class="clash-banner">PLAY A CARD TO BREAK THE BLOCKADE</div>
          <div class="clash-subrow">
            <span class="clash-chip chip-tell">${state.rival.tell}</span>
            <span class="clash-chip chip-route">CLICK A CARD OR PRESS 1–5</span>
          </div>
        </div>
      </div>`;

  // Duel victory / duel defeat inline overlay banner (when between captains)
  let overlayHtml = '';
  if (state.screen === SCREEN_DUEL_WIN) {
    overlayHtml = `<div class="duel-overlay duel-overlay-win">
      <div class="duel-overlay-card">
        <div class="overlay-stamp-badge">ROUTE STAMPED · ${state.rival.route.toUpperCase()}</div>
        <h2>${state.rival.name.toUpperCase()} DEFEATED</h2>
        <p>Mail delivered. Hull repaired to 20 for the next leg.</p>
        <button type="button" class="btn-play" data-action="next-captain">NEXT CAPTAIN [ENTER]</button>
      </div>
    </div>`;
  } else if (state.screen === SCREEN_DUEL_LOSS) {
    overlayHtml = `<div class="duel-overlay duel-overlay-loss">
      <div class="duel-overlay-card">
        <div class="overlay-loss-badge">CRATE LOST · ${state.crates} OF ${STARTING_CRATES} LEFT</div>
        <h2>HULL BREACHED AT ${state.rival.route.toUpperCase()}</h2>
        <p>One delivery crate jettisoned. Patch hull and run the blockade again.</p>
        <button type="button" class="btn-play" data-action="retry-duel">RETRY ${state.rival.shortName} [ENTER]</button>
      </div>
    </div>`;
  }

  return `<section class="screen screen-play">
    <header class="hud-top">
      <div class="hud-hull hud-rival">
        <span class="hud-name">${state.rival.shortName}</span>
        <span class="hud-num">${state.rivalHull}</span>
      </div>

      <div class="hud-crates">
        <div class="hud-crates-icons">${renderCrateIcons(state.crates)}</div>
        <div class="hud-crates-text">${state.crates} OF ${STARTING_CRATES} CRATES</div>
      </div>

      <div class="hud-hull hud-you">
        <span class="hud-name">YOU</span>
        <span class="hud-num">${state.playerHull}</span>
      </div>
    </header>

    <section class="rival-zone">
      <aside class="flank-panel flank-left">
        <div class="route-kicker">ROUTE ${state.routeIndex + 1} OF ${RIVALS.length}</div>
        <div class="route-name">${state.rival.route.toUpperCase()}</div>
        ${renderStampsStrip(state.stamps, state.routeIndex, true)}
      </aside>

      <div class="rival-hand" aria-label="Opponent face-up hand">
        ${state.rivalHand
          .map((card) => renderCard(card, { size: 'rival', effectiveCost: card.cost }))
          .join('')}
      </div>

      <aside class="flank-panel flank-right">
        <div class="tell-kicker">CAPTAIN TELL</div>
        <div class="tell-callout">${state.rival.tell}</div>
        ${
          res
            ? `<button type="button" class="btn-tell-view" data-action="open-tell">TELL CLOSE-UP</button>`
            : `<div class="tell-hint">3 FACE-UP CARDS</div>`
        }
      </aside>
    </section>

    <section class="arena-zone">
      ${centerArenaHtml}
    </section>

    <footer class="player-zone">
      <div class="fuel-panel">
        <div class="fuel-label">FUEL</div>
        <div class="fuel-num">${state.fuel}</div>
        <div class="fuel-pips">${fuelCells}</div>
        ${
          state.nextCardDiscount > 0
            ? `<div class="gear-discount-badge">GEAR: NEXT COST −1</div>`
            : `<div class="fuel-rate">+2 / TURN · MAX 5</div>`
        }
        ${
          !playable && state.screen === SCREEN_PLAY
            ? `<button type="button" class="btn-vent" data-action="vent-fuel">VENT +2 FUEL</button>`
            : ''
        }
      </div>

      <div class="player-hand" aria-label="Your hand">
        ${state.playerHand
          .map((card, idx) => {
            const effCost = effectiveCardCost(card, state.nextCardDiscount);
            return renderCard(card, {
              size: 'player',
              interactive: state.screen === SCREEN_PLAY,
              handIndex: idx,
              affordable: canAffordCard(state, card),
              effectiveCost: effCost,
              discounted: effCost < card.cost,
            });
          })
          .join('')}
      </div>

      <div class="controls-panel">
        ${renderMiniWheel()}
        <div class="util-buttons">
          <button type="button" class="btn-util" data-action="toggle-help">HELP [H]</button>
          <button type="button" class="btn-util" data-action="toggle-mute">${state.muted ? 'UNMUTE' : 'MUTE'} [M]</button>
          <button type="button" class="btn-util" data-action="restart-campaign">RESET [R]</button>
        </div>
      </div>
    </footer>

    ${overlayHtml}
  </section>`;
}

/** Render the Rival Tell Close-Up screen (?shot=tell or live inspection). */
function renderTellScreen(state) {
  const res = state.lastResolution;
  const lines = res ? res.tellLines : [state.rival.tell, 'PLAY A CARD', `YOU ${state.playerHull}`];

  return `<section class="screen screen-tell">
    <header class="tell-top">
      <div class="hud-hull hud-rival">
        <span class="hud-name">${state.rival.shortName}</span>
        <span class="hud-num">${state.rivalHull}</span>
      </div>

      <div class="tell-hero-banner">${state.rival.tell}</div>

      <div class="hud-hull hud-you">
        <span class="hud-name">YOU</span>
        <span class="hud-num">${state.playerHull}</span>
      </div>
    </header>

    <section class="tell-clash-focus">
      <div class="tell-card-slot">
        ${
          res
            ? renderCard(res.playerCard, {
                size: 'tell',
                effectiveCost: res.playerCard.cost,
                tag: 'YOUR PLAY',
              })
            : ''
        }
      </div>

      <div class="tell-lines">
        <div class="tell-line tell-line-1">${lines[0]}</div>
        <div class="tell-line tell-line-2">${lines[1]}</div>
        <div class="tell-line tell-line-3">${lines[2]}</div>
      </div>

      <div class="tell-card-slot">
        ${
          res
            ? renderCard(res.rivalCard, {
                size: 'tell',
                effectiveCost: res.rivalCard.cost,
                tag: `${state.rival.shortName} PLAY`,
              })
            : ''
        }
      </div>
    </section>

    <footer class="tell-hands-bar">
      <div class="tell-hand-group">
        <div class="tell-hand-label">${state.rival.shortName} HAND · ${state.rival.route.toUpperCase()}</div>
        <div class="tell-hand-cards">
          ${state.rivalHand
            .map((card) => renderCard(card, { size: 'mini', effectiveCost: card.cost }))
            .join('')}
        </div>
      </div>

      <div class="tell-mid-controls">
        <div class="tell-fuel-pill">FUEL ${state.fuel}</div>
        <button type="button" class="btn-util btn-resume" data-action="close-tell">TABLE VIEW</button>
      </div>

      <div class="tell-hand-group">
        <div class="tell-hand-label">YOUR HAND (5)</div>
        <div class="tell-hand-cards">
          ${state.playerHand
            .map((card, idx) =>
              renderCard(card, {
                size: 'mini',
                interactive: true,
                handIndex: idx,
                affordable: canAffordCard(state, card),
                effectiveCost: effectiveCardCost(card, state.nextCardDiscount),
              }),
            )
            .join('')}
        </div>
      </div>
    </footer>
  </section>`;
}

/** Render the Campaign Loss panel (shared by full-screen loss and ?shot=winloss left half). */
function renderLossPanel(lossState, isSplit = false) {
  return `<div class="outcome-panel outcome-loss${isSplit ? ' split-half' : ' full-outcome'}">
    <div class="outcome-word outcome-word-loss">LOSS</div>
    <h2 class="outcome-title">ISLAND DARK</h2>

    <div class="loss-crates-showcase">
      ${crateIconSvg('cracked', 'crate-svg crate-cracked')}
      ${crateIconSvg('cracked', 'crate-svg crate-cracked')}
      ${crateIconSvg('shattered', 'crate-svg crate-shattered-hero')}
    </div>

    <div class="outcome-stats">
      <div class="stat-pill stat-pill-dark">HULL ${lossState.playerHull}</div>
      <div class="stat-pill stat-pill-crimson">CRATES ${lossState.crates} OF ${STARTING_CRATES}</div>
    </div>

    <p class="outcome-note">Third crate shattered at ${lossState.rival.route.toUpperCase()}. License revoked.</p>

    <button type="button" class="btn-outcome btn-outcome-loss" data-action="restart-campaign">RESTART [R]</button>
  </div>`;
}

/** Render the Campaign Win panel (shared by full-screen win and ?shot=winloss right half). */
function renderWinPanel(winState, isSplit = false) {
  const stampedCount = winState.stamps.filter(Boolean).length;
  return `<div class="outcome-panel outcome-win${isSplit ? ' split-half' : ' full-outcome'}">
    <div class="outcome-word outcome-word-win">WIN</div>
    <h2 class="outcome-title">STAMPED</h2>

    <div class="win-stamp-slam" aria-label="Official Route Stamp Delivered">
      <div class="stamp-ring">
        <span class="stamp-ring-top">LAST FLIGHT · OFFICIAL MAIL</span>
        <span class="stamp-ring-main">DELIVERED</span>
        <span class="stamp-ring-bot">CROWN OF STORMS · ${stampedCount}/${RIVALS.length}</span>
      </div>
    </div>

    <div class="outcome-stats">
      <div class="stat-pill stat-pill-gold">${winState.rival.shortName} HULL ${winState.rivalHull}</div>
      <div class="stat-pill stat-pill-emerald">${stampedCount} OF ${RIVALS.length} ROUTES</div>
    </div>

    ${renderStampsStrip(winState.stamps, -1, true)}

    <button type="button" class="btn-outcome btn-outcome-win" data-action="restart-campaign">PLAY AGAIN [R]</button>
  </div>`;
}

/** Render the Help / Rules modal (toggled by key H or button). */
function renderHelpModal(state) {
  if (!state.helpOpen) return '';
  return `<div class="help-backdrop" data-action="close-help-backdrop">
    <div class="help-modal" role="dialog" aria-modal="true" aria-label="LAST FLIGHT Rules">
      <header class="help-header">
        <h2>LAST FLIGHT — COURIER MANUAL</h2>
        <button type="button" class="btn-util" data-action="toggle-help">CLOSE [H]</button>
      </header>

      <div class="help-grid">
        <section class="help-box">
          <h3>SUITS &amp; COUNTER WHEEL (+2 EFFECTIVE)</h3>
          <p class="help-wheel-line"><strong>WING</strong> &gt; <strong>CRATE</strong> &gt; <strong>GEAR</strong> &gt; <strong>FLARE</strong> &gt; <strong>WING</strong></p>
          <ul class="help-list">
            ${SUIT_ORDER.map((id) => {
              const s = SUITS[id];
              return `<li><strong>${s.name}</strong> (${s.ruleName}): ${s.ruleShort}</li>`;
            }).join('')}
          </ul>
          <p class="help-sub">Costs: 1–3 = 1 fuel · 4–6 = 2 fuel · 7–9 = 3 fuel. Start 3 fuel, +2/turn, max 5.</p>
        </section>

        <section class="help-box">
          <h3>4 COMBOS (FROM YOUR PLAY HISTORY)</h3>
          <ul class="help-list">
            ${COMBO_RULES.map(
              (c) => `<li><strong>${c.name}</strong>: ${c.trigger} → <strong>${c.effect}</strong></li>`,
            ).join('')}
          </ul>
          <p class="help-sub">Higher effective value deals (diff + 2) damage + combo damage. Tie = both take 1.</p>
        </section>

        <section class="help-box help-box-wide">
          <h3>5 SKY-PIRATE CAPTAINS &amp; VISIBLE TELLS</h3>
          <div class="help-rivals">
            ${RIVALS.map(
              (r) => `<div class="help-rival-row">
                <strong>R${r.index + 1} ${r.name}</strong> (${r.route}, ${r.hull} Hull) — <span>${r.tell}</span>
              </div>`,
            ).join('')}
          </div>
          <p class="help-sub">Controls: Click cards or keys <strong>1–5</strong> · <strong>H</strong> Rules · <strong>R</strong> Restart · <strong>M</strong> Mute</p>
        </section>
      </div>
    </div>
  </div>`;
}

/** Main render entry point: renders the entire game state into `rootEl`. */
export function renderGame(rootEl, state) {
  let body = '';
  if (state.screen === SCREEN_TITLE) {
    body = renderTitleScreen(state);
  } else if (state.screen === SCREEN_TELL) {
    body = renderTellScreen(state);
  } else if (state.screen === SCREEN_CAMPAIGN_LOSS) {
    body = `<section class="screen screen-outcome">${renderLossPanel(state, false)}</section>`;
  } else if (state.screen === SCREEN_CAMPAIGN_WIN) {
    body = `<section class="screen screen-outcome">${renderWinPanel(state, false)}</section>`;
  } else if (state.screen === SCREEN_WINLOSS_SPLIT && state.splitPair) {
    body = `<section class="screen screen-winloss-split">
      ${renderLossPanel(state.splitPair.loss, true)}
      <div class="split-divider" aria-hidden="true"></div>
      ${renderWinPanel(state.splitPair.win, true)}
    </section>`;
  } else {
    body = renderPlayScreen(state);
  }

  rootEl.innerHTML = `<div class="stage-viewport">
    <main class="stage">${body}${renderHelpModal(state)}</main>
  </div>`;
}
