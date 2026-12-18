// LAST FLIGHT entry point: boot, viewport scaling, click + keyboard input, shot staging, and WebAudio blips.
import {
  SCREEN_CAMPAIGN_LOSS,
  SCREEN_CAMPAIGN_WIN,
  SCREEN_DUEL_LOSS,
  SCREEN_DUEL_WIN,
  SCREEN_PLAY,
  SCREEN_TELL,
  SCREEN_TITLE,
  advanceAfterDuel,
  createCampaignState,
  playCard,
  restartCampaign,
  retryDuel,
  startDuel,
  ventFuel,
} from './duel.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';

const STAGE_W = 1280;
const STAGE_H = 720;

let audioCtx = null;

/** Lazily create WebAudio context on first user gesture and synthesize a short blip. */
function playBlip(kind, muted) {
  if (muted) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (kind === 'play') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'win') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.08);
      osc.frequency.setValueAtTime(659, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (kind === 'lose') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(280, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch {
    // Ignore audio errors in restricted or headless environments.
  }
}

/** Keep the 1280x720 stage scaled proportionally inside any desktop viewport without clipping. */
function syncStageScale() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  document.documentElement.style.setProperty('--stage-scale', String(Math.max(0.2, scale)));
}

function boot() {
  const rootEl = document.getElementById('app');
  if (!rootEl) return;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = Number(params.get('seed'));
  const seed = Number.isFinite(seedRaw) && seedRaw > 0 ? Math.floor(seedRaw) : 7;

  const state = shot ? stageShot(shot, seed) : createCampaignState(seed);
  state.muted = false;

  const render = () => {
    syncStageScale();
    renderGame(rootEl, state);
  };

  function handlePlayCard(handIndex) {
    const res = playCard(state, handIndex);
    if (!res) return;
    if (state.screen === SCREEN_DUEL_WIN || state.screen === SCREEN_CAMPAIGN_WIN) {
      playBlip('win', state.muted);
    } else if (state.screen === SCREEN_DUEL_LOSS || state.screen === SCREEN_CAMPAIGN_LOSS) {
      playBlip('lose', state.muted);
    } else if (res.winner === 'player') {
      playBlip('win', state.muted);
    } else if (res.winner === 'rival') {
      playBlip('lose', state.muted);
    } else {
      playBlip('play', state.muted);
    }
    render();
  }

  rootEl.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    if (action === 'close-help-backdrop' && event.target !== target) return;

    if (action === 'start-game') {
      startDuel(state);
      playBlip('play', state.muted);
      render();
    } else if (action === 'play-card') {
      const idx = Number(target.getAttribute('data-index'));
      if (Number.isInteger(idx)) handlePlayCard(idx);
    } else if (action === 'vent-fuel') {
      if (ventFuel(state)) {
        playBlip('click', state.muted);
        render();
      }
    } else if (action === 'next-captain') {
      advanceAfterDuel(state);
      playBlip('play', state.muted);
      render();
    } else if (action === 'retry-duel') {
      retryDuel(state);
      playBlip('play', state.muted);
      render();
    } else if (action === 'restart-campaign') {
      restartCampaign(state, seed);
      playBlip('play', state.muted);
      render();
    } else if (action === 'toggle-help' || action === 'close-help-backdrop') {
      state.helpOpen = !state.helpOpen;
      playBlip('click', state.muted);
      render();
    } else if (action === 'toggle-mute') {
      state.muted = !state.muted;
      render();
    } else if (action === 'open-tell') {
      if (state.lastResolution) {
        state.screen = SCREEN_TELL;
        playBlip('click', state.muted);
        render();
      }
    } else if (action === 'close-tell') {
      state.screen = SCREEN_PLAY;
      playBlip('click', state.muted);
      render();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();

    if (key === 'h') {
      state.helpOpen = !state.helpOpen;
      playBlip('click', state.muted);
      render();
      return;
    }
    if (key === 'escape' && state.helpOpen) {
      state.helpOpen = false;
      render();
      return;
    }
    if (key === 'm') {
      state.muted = !state.muted;
      render();
      return;
    }
    if (key === 'r') {
      restartCampaign(state, seed);
      playBlip('play', state.muted);
      render();
      return;
    }
    if (state.helpOpen) return;

    if (key === 'enter' || key === ' ') {
      if (state.screen === SCREEN_TITLE) {
        event.preventDefault();
        startDuel(state);
        playBlip('play', state.muted);
        render();
      } else if (state.screen === SCREEN_DUEL_WIN) {
        event.preventDefault();
        advanceAfterDuel(state);
        playBlip('play', state.muted);
        render();
      } else if (state.screen === SCREEN_DUEL_LOSS) {
        event.preventDefault();
        retryDuel(state);
        playBlip('play', state.muted);
        render();
      } else if (state.screen === SCREEN_TELL) {
        event.preventDefault();
        state.screen = SCREEN_PLAY;
        render();
      }
      return;
    }

    if (key >= '1' && key <= '5' && (state.screen === SCREEN_PLAY || state.screen === SCREEN_TELL)) {
      const idx = Number(key) - 1;
      handlePlayCard(idx);
    }
  });

  window.addEventListener('resize', syncStageScale);
  render();
}

boot();
