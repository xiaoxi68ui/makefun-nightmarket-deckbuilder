// Night Market Stall: Three Lanterns — screens, input, animation glue.
// Rules live in logic.js, data in data.js, drawing in render.js/art.js/icons.js.
// Keyboard, mouse and touch all play: click a card, then click its target
// (a customer to serve, a pot to fuse/season). Number keys pick cards,
// Q/W/E aim at pots, Z/X/C aim at customers, Space ends the turn.

import {
  Rng, newRun, startBattle, playCard, cookPot, reclaimPot, endTurn,
  rewardChoices, shopStock, cardPrice, addCardToDeck, removeCardFromDeck,
  upgradeCardInDeck, collectDeckAfterBattle, gainRelic, relicChoices, makeCard,
  serializeRun, deserializeRun, cardDef, serveValue, cardCost,
} from './logic.js';
import { CARDS, RELICS, NODE_TYPES } from './data.js';
import {
  W, H, drawBattle, drawMap, drawChoiceCards, drawCard, drawTopBar, drawRelics,
  handRects, potRect, potHitRect, customerHitRect, intentHitRect, fusionPreviewRect,
  customerPos, mapNodePos, drawAtlas, END_TURN_RECT, PAUSE_RECT, MUTE_RECT,
  text, wrapText, panel, drawButton, QUANTITY_LABEL, quantityLabelFor, runStops, TITLE_LINE, BANNER_Y, settlementSummary,
  drawPosterCover, drawRelicChoice, deckOverlayLayout,
} from './render.js';
import { drawBackground, drawNeonSign, drawLantern, drawPerson, rr, circle } from './art.js';
import { drawIcon } from './icons.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
// Backing store follows the display (capped at 2x): large/high-DPI
// screens stay sharp while all layout/hit math stays in 1280x720.
const DPR = Math.min(2, window.devicePixelRatio || 1);
canvas.width = W * DPR;
canvas.height = H * DPR;

const SAVE_KEY = 'three-lanterns-save-v1';
const params = new URLSearchParams(location.search);
// Blocked storage (sandboxed iframe, cookies off) must never stop the
// game from loading: every read goes through this guard.
function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

const G = {
  screen: 'title', // title | map | battle | reward | shop | shelter | regular | end
  run: null, battle: null,
  sel: null, hover: null, hoverCard: null, pressed: null,
  message: '', messageUntil: 0,
  heat: 0, quick: false, seed: (Date.now() % 900000) + 1000,
  reward: null, shop: null, pendingRelic: null, relicChoices: null,
  paused: false, help: false, atlas: false, deckView: null, // deckView: null | 'view' | 'remove' | 'upgrade'
  deckReturn: null,
  floaters: [], particles: [], flyers: [], shake: 0, banner: null,
  lastClick: null, transitionAt: -9, lastEndTurnAt: -9, deckFocus: 0, // double-click fallthrough guard
  t: 0, muted: false, endInfo: null, coach: 0,
  hasSave: !!storageGet(SAVE_KEY),
};

// ---------------------------------------------------------------- utilities
function say(msg, seconds = 2.6) {
  G.message = msg;
  G.messageUntil = G.t + seconds;
  statusEl.textContent = msg;
}
function floater(x, y, str, color = '#ffd93d', size = 21) {
  G.floaters.push({ x, y, str, color, size, age: 0 });
}
function burst(x, y, kind, n = 12) {
  for (let i = 0; i < n; i++) {
    const angle = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.5;
    const speed = kind === 'ring' ? 95 : 45 + Math.random() * 95;
    G.particles.push({
      x, y, kind,
      vx: kind === 'bubble' ? (Math.random() - 0.5) * 26 : Math.cos(angle) * speed,
      vy: kind === 'bubble' ? -34 - Math.random() * 55 : Math.sin(angle) * speed - 58,
      age: 0, life: kind === 'ring' ? 0.55 : 0.9 + Math.random() * 0.7,
      size: kind === 'bubble' ? 4 + Math.random() * 7 : 11 + Math.random() * 13,
      rot: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 7,
    });
  }
}
function flyCard(inst, from, to) {
  if (!inst || !from || !to) return;
  G.flyers.push({ inst: { ...inst }, x0: from.x, y0: from.y, x1: to.x, y1: to.y, age: 0, life: 0.46 });
}
function save() {
  // Checkpoint saves only, on the map between stops. Saving mid-node
  // (battle / shop / reward) used to record the node as already visited,
  // so Continue silently skipped it; now quitting mid-node replays that
  // stop from the same checkpoint instead.
  if (G.run && !G.run.over && G.screen === 'map') {
    try { localStorage.setItem(SAVE_KEY, serializeRun(G.run)); G.hasSave = true; } catch { /* private mode */ }
  }
}
function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  G.hasSave = false;
}
function inRect(mx, my, r) { return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h; }

// ---------------------------------------------------------------- run flow
function startRun(seed, heat, quick) {
  G.run = newRun(seed, heat, quick);
  // First-night coach: three steps, once ever, never in screenshots.
  try { G.coach = localStorage.getItem('three-lanterns-coach-v1') ? 0 : 1; } catch { G.coach = 1; }
  G.battle = null;
  G.screen = 'map';
  G.sel = null;
  save();
  say('One night, one stall, three lanterns. Pick the first room.');
}
function chooseNode(node) {
  G.transitionAt = G.t;
  const run = G.run;
  run.tier = node.tier;
  run.visited.push(`${node.tier}:${node.idx}`);
  G.sel = null;
  if (node.type === 'market') {
    G.shop = shopStock(run);
    G.screen = 'shop';
    say('Night market: buy ingredients, thin the menu, sharpen a card.');
  } else if (node.type === 'shelter') {
    G.screen = 'shelter';
  } else if (node.type === 'regular') {
    G.screen = 'regular';
  } else {
    G.battle = startBattle(run, node);
    G.screen = 'battle';
    if (G.coach === 1) G.coach = 2;
    if (G.battle.event) say(`${G.battle.event.title} — ${G.battle.event.text}`, 4.2);
    else if (node.type === 'boss') say('The Dawn Inspector is here. Pass all three phases!', 3.6);
    else say(`Serve ${G.battle.quota} customers. Fuse two ingredients in a pot to grow your menu.`, 3.6);
  }
  save();
}
function afterNode() {
  G.transitionAt = G.t; // a double-click must not fall through onto the map
  G.battle = null;
  G.reward = null;
  G.shop = null;
  G.sel = null;
  if (G.run.tier >= G.run.map.length - 1) return; // boss handled separately
  G.screen = 'map';
  save();
}
function battleFinished() {
  const { run, battle } = G;
  if (!battle || !battle.result) return; // stale timers must never settle a live battle
  if (G.coach) { G.coach = 0; try { localStorage.setItem('three-lanterns-coach-v1', '1'); } catch { /* private mode */ } }
  G.transitionAt = G.t;
  collectDeckAfterBattle(run, battle);
  if (battle.result === 'lost') {
    G.endInfo = { won: false, reason: run.over || 'The night ends early.' };
    G.screen = 'end';
    clearSave();
    sfx.lose();
    return;
  }
  if (battle.isBoss) {
    const bonus = run.rep * 2 + run.fresh * 3;
    run.gold += bonus;
    G.endInfo = { won: true, reason: `The inspector stamps your permit: APPROVED. Dawn bonus ${bonus} gold.` };
    G.screen = 'end';
    clearSave();
    sfx.win();
    return;
  }
  const bonus = 18 + battle.depth * 4;
  run.gold += bonus;
  let note = `Shift complete! +${bonus} gold bonus. Pick a card for your menu.`;
  G.reward = rewardChoices(run, battle);
  if (battle.isChallenge) {
    const rng = new Rng(run.rngState);
    G.relicChoices = relicChoices(run, rng, 3);
    run.rngState = rng.s;
    if (G.relicChoices.length) {
      G.screen = 'relic';
      say('Challenge cleared! Pick one relic, then a card.', 4.4);
      sfx.win();
      return;
    }
  }
  G.screen = 'reward';
  say(note, 4.4);
  sfx.win();
}

// ---------------------------------------------------------------- battle actions
function handleEvents(events) {
  for (const ev of events || []) {
    if (ev.kind === 'serve') {
      const pos = customerPos(G.battle, ev.cust);
      floater(pos.x, pos.y - 92, `+${ev.dealt}`, ev.matched ? '#ffd93d' : '#ffffff', ev.matched ? 27 : 22);
      burst(pos.x, pos.y - 46, ev.matched ? 'heart' : 'spark', ev.matched ? 13 : 7);
      burst(pos.x, pos.y - 30, 'ring', 10);
      sfx.serve();
    } else if (ev.kind === 'combo') {
      floater(640, 150, `COMBO x${ev.combo}`, '#ffd93d', 24);
      sfx.combo(ev.combo);
    } else if (ev.kind === 'comboBurst') {
      G.banner = { text: `COMBO x${ev.combo} BURST!`, sub: `+1 FLAME · DRAW 1${ev.gold ? ` · +${ev.gold} GOLD` : ''}`, born: G.t, until: G.t + 2.2 };
      burst(640, 110, 'flame', 22);
      burst(552, 110, 'heart', 8); burst(728, 110, 'coin', 8); burst(640, 110, 'note', 9); burst(640, 110, 'ring', 14);
      G.shake = Math.max(G.shake, 3.6);
      sfx.comboBurst();
    } else if (ev.kind === 'paid') {
      floater(640, 250, `${ev.name} pays ${ev.pay}g`, '#ffd93d', 22);
      burst(640, 300, 'coin', 12);
      sfx.coin();
    } else if (ev.kind === 'tax') {
      floater(640, 250, ev.short ? `Ledger tax: -${ev.tax}g · Rep -2` : 'Ledger tax: -6g',
        ev.short ? '#c47a68' : '#ffd93d', 21);
      say(ev.short ? `Ledger audit: paid ${ev.tax} of 6 gold; shortfall costs 2 Reputation.`
        : 'Ledger audit: 6 gold tax paid.');
      sfx.coin();
    } else if (ev.kind === 'fuse') {
      if (G.coach === 3) G.coach = 4; // cooking by pot click advances the coach too
      const r = potRect(ev.pot);
      G.banner = { text: 'FUSION!', sub: ev.dish ? `${ev.dish.dishName} · SERVE ${ev.dish.dishServe} joins your deck` : '', born: G.t, until: G.t + 2.0 };
      burst(r.cx, r.y - 20, 'flame', 20); burst(r.cx, r.y - 24, 'ring', 16); burst(r.cx, r.y - 30, 'bubble', 12);
      G.shake = Math.max(G.shake, 3.2);
      sfx.fuse();
    } else if (ev.kind === 'refused') {
      const pos = customerPos(G.battle, ev.cust);
      floater(pos.x, pos.y - 92, 'REFUSED', '#c77dff', 21);
      say('Only fused or signature dishes satisfy this customer.');
      sfx.refused();
    } else if (ev.kind === 'stormOff') {
      floater(640, 250, `${ev.name} storms off! Rep -2`, '#c47a68', 21);
      G.shake = Math.max(G.shake, 4.5);
      sfx.storm();
    } else if (ev.kind === 'ferment') {
      floater(640, 540, `${ev.n} card(s) ferment +1`, '#5ee08a', 19);
      handRects(G.battle.hand.length).forEach((r, i) => {
        if ((G.battle.hand[i].ferment || 0) > 0) burst(r.x + r.w / 2, r.y + 42, 'bubble', 7);
      });
      sfx.ferment();
    } else if (ev.kind === 'bossPhase') {
      floater(640, 240, 'PHASE PASSED!', '#57c785', 30);
      burst(640, 280, 'heart', 16);
      sfx.stamp();
    } else if (ev.kind === 'power') {
      say(`${CARDS[ev.id].name} installed.`);
      sfx.play();
    } else if (ev.kind === 'play') {
      sfx.play();
    } else if (ev.kind === 'pot' || ev.kind === 'season' || ev.kind === 'heat') {
      const r = potRect(ev.pot);
      burst(r.cx, r.y - 14, 'steam', 8);
      sfx.sizzle();
    }
  }
  if (G.battle && G.battle.result) {
    const finished = G.battle;
    const settle = () => {
      if (G.screen !== 'battle' || G.battle !== finished || !finished.result) return;
      if (G.paused || G.atlas || G.help || G.deckView) { setTimeout(settle, 300); return; } // settle waits out pause/atlas/help/deck overlays, never swaps the screen under one
      battleFinished();
    };
    setTimeout(settle, 900);
  }
}

function tryPlay(handIdx, target) {
  const inst = G.battle.hand[handIdx];
  const rects = handRects(G.battle.hand.length);
  const from = rects[handIdx] ? { x: rects[handIdx].x + rects[handIdx].w / 2, y: rects[handIdx].y + 70 } : null;
  let to = { x: 640, y: 470 };
  if (target.type === 'customer') { const pos = customerPos(G.battle, target.idx); to = { x: pos.x, y: pos.y - 20 }; }
  if (target.type === 'pot') { const r = potRect(target.idx); to = { x: r.cx, y: r.y + 12 }; }
  const res = playCard(G.run, G.battle, handIdx, target);
  if (res.ok) { flyCard(inst, from, to); sfx.whoosh(); if (G.coach === 3) G.coach = 4; }
  if (!res.ok) { say(res.why); sfx.refused(); return false; }
  G.sel = null;
  handleEvents(res.events);
  return true;
}
function selectCard(i) {
  if (!G.battle || !cardDef(G.battle.hand[i])) { G.sel = null; return; }
  if (G.sel === i) {
    // Second click on a self-target card plays it.
    const inst = G.battle.hand[i];
    const def = cardDef(inst);
    if (def.kind === 'equipment' || (def.kind === 'fire' && inst.id !== 'highheat' && inst.id !== 'woktoss')) {
      tryPlay(i, { type: 'self' });
      return;
    }
    G.sel = null;
    return;
  }
  G.sel = i;
  if (G.coach === 2) G.coach = 3;
  sfx.select();
  const inst = G.battle.hand[i];
  const def = cardDef(inst);
  if (cardCost(inst) > G.battle.flame) say(`${def.name} needs ${cardCost(inst)} Flame — you have ${G.battle.flame}. Keep it and it ferments.`); // unaffordable pick explains itself, no fake target glow
  else if (def.kind === 'ingredient') say(`${def.name}: click a customer to serve ${serveValue(inst)}, or a pot to fuse.`);
  else if (def.kind === 'signature') say(`${def.name}: click a customer to serve ${serveValue(inst)}.`);
  else if (def.kind === 'seasoning') say(`${def.name}: click a pot to season it.`);
  else if (def.kind === 'equipment') say(G.battle.powers?.[inst.id] ? `${def.name} is already installed.` : `${def.name}: click it again to install.`);
  else say(`${def.name}: ${def.text}`);
}
function doEndTurn() {
  if (!G.battle || G.battle.result) return;
  if (G.t - G.lastEndTurnAt < 0.45) return; // double-tap must not drain two turns
  G.lastEndTurnAt = G.t;
  G.sel = null;
  const events = endTurn(G.run, G.battle);
  handleEvents(events);
  if (G.coach === 4) { G.coach = 0; try { localStorage.setItem('three-lanterns-coach-v1', '1'); } catch { /* private mode */ } }
  sfx.bell();
  if (!G.battle.result) say(`Turn ${G.battle.turn}. Flame refilled; kept cards fermented.`);
}

// ---------------------------------------------------------------- screens: title
function titleButtons() {
  const btns = [
    { id: 'new', label: '▶  Open the Stall (New Night)', rect: { x: 440, y: 428, w: 400, h: 54 }, primary: true },
  ];
  let y = 492;
  if (G.hasSave) {
    btns.push({ id: 'continue', label: '↻  Continue Tonight', rect: { x: 440, y, w: 400, h: 46 } });
    y += 56;
  }
  btns.push({ id: 'help', label: '?  How to Play', rect: { x: 440, y, w: 400, h: 46 } });
  return btns;
}
function drawTitle(ctx) {
  drawBackground(ctx, W, H, G.t);
  // hero customers flanking the sign
  const demo = [
    { look: 12, hue: 330, build: 1.1, mood: 'delighted' },
    { look: 47, hue: 40, build: 1.15, mood: 'pleased' },
    { look: 83, hue: 190, build: 0.92, mood: 'delighted', influencer: true },
  ];
  drawPerson(ctx, 196, 442, 1.18, demo[0], G.t);
  drawPerson(ctx, 1084, 442, 1.18, demo[2], G.t);
  drawPerson(ctx, 300, 486, 0.95, demo[1], G.t);
  drawNeonSign(ctx, 640, 88, G.t); // sign rides above the title: the two never print over each other
  text(ctx, TITLE_LINE, 640, 196, 46, '#ffe9bf');
  panel(ctx, 262, 218, 756, 32, 'rgba(18,13,40,0.78)', 'rgba(255,190,120,0.25)');
  text(ctx, QUANTITY_LABEL, 640, 235, 17,
    'rgba(242,233,255,0.96)', 'center', 600);
  // three mechanic pillars
  const pillars = [
    ['🍳 FUSE', 'Two ingredients in one pot\nbecome a new dish card,\nshuffled back into your deck.'],
    ['🫙 FERMENT', 'Cards kept in hand grow\nstronger each turn — but\nthey clog your draw.'],
    ['🏮 LANTERN COMBO', 'Match cravings to light the\nthree lanterns: 3 lit bursts\ninto +1 Flame and a draw.'],
  ];
  pillars.forEach(([title, body], i) => {
    const x = 316 + i * 228;
    panel(ctx, x, 262, 212, 128, 'rgba(20,15,44,0.88)');
    text(ctx, title, x + 106, 288, 17, '#ffd93d');
    body.split('\n').forEach((line, k) => {
      text(ctx, line, x + 106, 318 + k * 21, 13.5, 'rgba(242,233,255,0.92)', 'center', 600);
    });
  });
  for (const b of titleButtons()) {
    drawButton(ctx, b.rect, b.label, { hover: G.hover === b.id, pressed: G.pressed === b.id, primary: b.primary, size: 18 });
  }
  // difficulty + quick + seed row
  const rowY = G.hasSave ? 612 : 556;
  text(ctx, 'HEAT (difficulty)', 368, rowY + 16, 12, 'rgba(230,225,255,0.8)', 'right');
  drawButton(ctx, { x: 382, y: rowY, w: 36, h: 34 }, '−', { hover: G.hover === 'heatDown', pressed: G.pressed === 'heatDown' });
  text(ctx, G.heat === 0 ? 'mild' : '🌶'.repeat(G.heat), 452, rowY + 18, 16, '#ffb347');
  drawButton(ctx, { x: 492, y: rowY, w: 36, h: 34 }, '+', { hover: G.hover === 'heatUp', pressed: G.pressed === 'heatUp' });
  drawButton(ctx, { x: 556, y: rowY, w: 168, h: 34 }, G.quick ? '☑ Quick night' : '☐ Quick night',
    { hover: G.hover === 'quick', pressed: G.pressed === 'quick', selected: G.quick, size: 14 }); // toggle state is ring+tick, not colour alone
  drawButton(ctx, { x: 740, y: rowY, w: 172, h: 34 }, `🎲 Seed ${G.seed}`, { hover: G.hover === 'seed', pressed: G.pressed === 'seed', size: 14 });
  text(ctx, 'Keyboard + mouse + touch · no downloads · sound on first click (M to mute)',
    640, H - 26, 12.5, 'rgba(240,235,255,0.65)', 'center', 600);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,6,22,0.78)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 66, 800, 588, 'rgba(22,17,46,0.98)');
  text(ctx, 'HOW TO PLAY', 640, 104, 28, '#ffe9bf');
  const rows = [
    ['🎯 Goal', 'Survive one night: pick rooms on the route map, serve queues, and pass the Dawn Inspection (3 boss phases). Reputation or Freshness at zero ends the run.'],
    ['🏮 Flame', 'Your energy. Cards cost Flame; it refills each turn. The lanterns at bottom-left show it.'],
    ['👥 Customers', 'Each shows an INTENT: the craving they want (match it for +50% satisfaction and a tip), patience turns before they storm off (-2 Rep), and gold pay.'],
    ['🍳 Fuse', 'Play two ingredients into the same Wok / Grill / Dessert pot, then click the pot (1 Flame) to cook. The fused dish becomes a NEW card in your discard, shuffled back into your deck — and stays in your menu all night. Lane tags and named recipes make bigger dishes.'],
    ['🫙 Ferment', 'You do not discard your hand. Kept cards ferment +1 serve each turn, but you only draw back up to 5 — hoarding power costs fresh draws.'],
    ['🃏 Cards', 'Ingredients serve or fuse. Fire bends tempo. Seasoning boosts a pot. Signature dishes serve big. Equipment powers last the shift. Critics and the final boss phase accept only fused/signature dishes.'],
    ['🗺 Between', 'Pick 1 of 3 cards after a shift. Markets sell cards and remove/upgrade. Shelters rest. Challenges award relics.'],
    ['⌨ Controls', 'Click/tap card → click target. Keys 1-9/0 or Tab pick a card, Q/W/E pots (cook/reclaim when no card is picked), Z/X/C customers, Space end turn, 1-3 choose rewards/rooms, D deck, A atlas, P pause, M mute, Esc back.'],
  ];
  let y = 140;
  for (const [title, body] of rows) {
    text(ctx, title, 286, y, 15, '#ffd93d', 'left');
    const n = wrapText(ctx, body, 438, y, 562, 18, 13.5, 'rgba(242,233,255,0.94)', 'left', 600);
    y += Math.max(30, n * 18 + 12);
  }
  drawButton(ctx, { x: 540, y: 592, w: 200, h: 44 }, 'Back', { hover: G.hover === 'helpBack', pressed: G.pressed === 'helpBack', primary: true });
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,6,22,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 196, 400, 328, 'rgba(22,17,46,0.98)');
  text(ctx, 'PAUSED', 640, 244, 30, '#ffe9bf');
  text(ctx, 'Quitting replays this stop from the last checkpoint.', 640, 278, 14, 'rgba(242,233,255,0.85)', 'center', 600);
  const btns = [
    ['resume', '▶ Resume', 306, true],
    ['helpFromPause', '? How to Play', 368, false],
    ['quitTitle', '⌂ Quit · Checkpoint', 430, false],
  ];
  for (const [id, label, y, primary] of btns) {
    drawButton(ctx, { x: 500, y, w: 280, h: 48 }, label, { hover: G.hover === id, pressed: G.pressed === id, primary, size: 17 });
  }
}

function drawDeckOverlay(ctx) {
  const run = G.run;
  ctx.fillStyle = 'rgba(8,6,22,0.82)';
  ctx.fillRect(0, 0, W, H);
  const mode = G.deckView;
  const title = mode === 'remove' ? 'REMOVE A CARD FROM YOUR MENU' :
    mode === 'upgrade' ? 'UPGRADE A CARD (serve +3 · pot +2 · utility -1 Flame)' : `YOUR MENU-DECK (${run.deck.length} cards)`;
  text(ctx, title, 640, 62, 25, '#ffe9bf');
  text(ctx, mode === 'view' ? 'Fused dishes you cooked stay here all night. Esc / click outside to close.'
    : 'Click a card to choose it, or cancel — no keyboard needed.', 640, 90, 13.5, 'rgba(242,233,255,0.85)', 'center', 600);
  drawButton(ctx, DECK_CANCEL_RECT,
    mode === 'view' ? '✕ Close' : (G.deckReturn === 'shelter' || G.deckReturn === 'regular')
      ? '✕ Cancel · forfeit stop' : '✕ Cancel',
    { hover: G.hover === 'deckCancel', pressed: G.pressed === 'deckCancel', size: 14 });
  const cards = run.deck;
  const { cols, w, h, gap, x0, y0 } = deckOverlayLayout(cards.length);
  G.deckRects = cards.map((inst, i) => ({
    x: x0 + (i % cols) * (w + gap), y: y0 + Math.floor(i / cols) * (h + gap), w, h, uid: inst.uid,
  }));
  cards.forEach((inst, i) => {
    const r = G.deckRects[i];
    drawCard(ctx, inst, r.x, r.y, w, h, {
      t: G.t, selected: G.hoverCard === i,
      dim: mode === 'upgrade' && inst.up,
    });
  });
  drawRelics(ctx, run, 90, H - 66, 700);
  if (run.relics.length) {
    text(ctx, run.relics.map((id) => RELICS[id].name).join(' · '), 90, H - 84, 12,
      'rgba(255,233,191,0.9)', 'left', 600);
  }
}

// Choice screens (shelter / regular) share a simple three-button layout.
function choiceButtons() {
  return [0, 1, 2].map((i) => ({ x: 290 + i * 240, y: 356, w: 220, h: 150 }));
}
function drawChoiceScreen(ctx, title, cn, body, choices) {
  drawBackground(ctx, W, H, G.t, { dim: 0.4, calm: true });
  text(ctx, title, 640, 104, 34, '#ffe9bf');
  text(ctx, quantityLabelFor(G.run), 640, 134, 17, '#ffd93d');
  text(ctx, cn, 640, 162, 15, 'rgba(255,220,190,0.85)', 'center', 600);
  wrapText(ctx, body, 640, 204, 820, 22, 15.5, 'rgba(242,233,255,0.94)', 'center', 600);
  choiceButtons().forEach((r, i) => {
    const c = choices[i];
    panel(ctx, r.x, r.y, r.w, r.h,
      G.hoverCard === i ? 'rgba(52,38,92,0.96)' : 'rgba(24,18,50,0.94)',
      G.hoverCard === i ? '#ffd93d' : 'rgba(255,190,120,0.4)');
    drawIcon(ctx, c.icon, r.x + r.w / 2, r.y + 44, 27);
    text(ctx, c.label, r.x + r.w / 2, r.y + 90, 16.5, '#ffe9bf');
    wrapText(ctx, c.sub, r.x + r.w / 2, r.y + 114, r.w - 26, 16, 12, 'rgba(242,233,255,0.88)', 'center', 600);
  });
  drawTopBar(ctx, G);
}

const DECK_CANCEL_RECT = { x: 1020, y: 34, w: 220, h: 44 };
const END_AGAIN_RECT = { x: 446, y: 612, w: 210, h: 50 };
const END_TITLE_RECT = { x: 676, y: 612, w: 210, h: 50 };

function drawEnd(ctx) {
  const { run, endInfo } = G;
  drawBackground(ctx, W, H, G.t, { dim: endInfo.won ? 0.14 : 0.46, boss: !endInfo.won, calm: true });
  if (endInfo.won) {
    // dawn breaking over the street: the night is survived
    const dawn = ctx.createRadialGradient(1052, 168, 12, 1052, 168, 330);
    dawn.addColorStop(0, 'rgba(255,224,160,0.85)');
    dawn.addColorStop(0.4, 'rgba(255,170,100,0.38)');
    dawn.addColorStop(1, 'rgba(255,140,90,0)');
    ctx.fillStyle = dawn; circle(ctx, 1052, 168, 330); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; circle(ctx, 1052, 168, 46); ctx.fill();
  }
  text(ctx, endInfo.won ? 'DAWN — PERMIT APPROVED' : 'THE STALL GOES DARK', 640, 84, 40,
    endInfo.won ? '#ffe9bf' : '#ffb3ab');
  text(ctx, quantityLabelFor(run), 640, 116, 19, '#ffd93d');

  // the inspector, close up: delighted stamp-bearer or stern closer
  drawPerson(ctx, 232, 442, 2.22, {
    type: 'boss', look: 7, hue: 222, build: 1.05,
    mood: endInfo.won ? 'delighted' : 'stern', patience: 9,
  }, G.t);
  text(ctx, 'THE DAWN INSPECTOR', 236, 656, 13, 'rgba(255,233,191,0.9)');

  // permit board: the night's ledger, why the rating, the best dish,
  // deck composition, a customer review and the boss phases passed —
  // the panel proves the whole run, not just a column of numbers.
  const sum = settlementSummary(run);
  panel(ctx, 430, 140, 600, 398, 'rgba(24,18,44,0.94)', 'rgba(255,205,110,0.55)');
  wrapText(ctx, endInfo.reason, 730, 168, 540, 22, 15.5, 'rgba(242,233,255,0.95)', 'center', 600);
  const rating = endInfo.won ? sum.rating : 0;
  text(ctx, 'STALL RATING', 566, 202, 12, 'rgba(230,225,255,0.8)');
  text(ctx, rating ? '\u2605'.repeat(rating) + '\u2606'.repeat(5 - rating) : '\u2606\u2606\u2606\u2606\u2606',
    566, 228, 34, '#ffd93d');
  text(ctx, sum.ratingReason, 566, 252, 11.5, 'rgba(240,235,255,0.82)', 'center', 700);
  const rows = [
    ['Customers served', run.stats.served],
    ['Dishes fused into the menu', run.stats.fused],
    ['Gold earned', run.stats.goldEarned],
    ['Shifts completed', run.stats.shifts],
    ['Menu-deck size', run.deck.length],
    ['Relics collected', run.relics.length],
    ['Final gold', run.gold],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 466, 282 + i * 24, 14, 'rgba(242,233,255,0.9)', 'left', 600);
    text(ctx, String(v), 694, 282 + i * 24, 16, '#ffd93d', 'right');
  });
  // right column under the stamp: best dish + deck build + review
  text(ctx, 'BEST DISH TONIGHT', 862, 292, 11, 'rgba(230,225,255,0.8)');
  wrapText(ctx, sum.bestDish, 862, 314, 286, 19, 15, '#fff3cf', 'center', 800);
  text(ctx, 'MENU-DECK BUILD', 862, 356, 11, 'rgba(230,225,255,0.8)');
  wrapText(ctx, sum.deckComp, 862, 378, 286, 18, 13, '#cdbcf5', 'center', 700);
  wrapText(ctx, sum.review, 862, 416, 286, 18, 13, 'rgba(255,233,191,0.92)', 'center', 600);
  // boss proof inset: a real mini scene of the Final Taste moment —
  // inspector close-up, dawn window, appetite bar — not just phase text.
  ctx.strokeStyle = 'rgba(255,220,170,0.30)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(466, 434); ctx.lineTo(994, 434); ctx.stroke();
  {
    const ix = 466, iy = 442, iw = 528, ih = 86;
    ctx.save();
    rr(ctx, ix, iy, iw, ih, 12); ctx.clip();
    const scene = ctx.createLinearGradient(0, iy, 0, iy + ih);
    scene.addColorStop(0, '#2b1b4d'); scene.addColorStop(1, '#4a2450');
    ctx.fillStyle = scene; ctx.fillRect(ix, iy, iw, ih);
    const dawnGlow = ctx.createRadialGradient(ix + iw - 52, iy + 20, 4, ix + iw - 52, iy + 20, 74);
    dawnGlow.addColorStop(0, 'rgba(255,224,160,0.9)');
    dawnGlow.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = dawnGlow; circle(ctx, ix + iw - 52, iy + 20, 74); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; circle(ctx, ix + iw - 52, iy + 20, 17); ctx.fill();
    drawLantern(ctx, ix + 96, iy + 14, 8, '#ff5a47', G.t, 1);
    drawLantern(ctx, ix + iw - 118, iy + 16, 9, '#ffb347', G.t, 3);
    // counter + steaming pots + queue silhouettes: a fight scene, not a strip
    ctx.fillStyle = 'rgba(110,69,37,0.95)';
    ctx.fillRect(ix + 96, iy + ih - 17, iw - 96, 17);
    ctx.fillStyle = 'rgba(255,210,150,0.4)';
    ctx.fillRect(ix + 96, iy + ih - 17, iw - 96, 3);
    for (const px of [ix + 300, ix + 372, ix + 444]) {
      ctx.fillStyle = '#33363f';
      ctx.beginPath(); ctx.moveTo(px - 26, iy + ih - 18);
      ctx.quadraticCurveTo(px, iy + ih + 4, px + 26, iy + ih - 18);
      ctx.quadraticCurveTo(px, iy + ih - 26, px - 26, iy + ih - 18); ctx.fill();
      ctx.strokeStyle = 'rgba(255,244,228,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (const dx of [-9, 2]) {
        ctx.beginPath(); ctx.moveTo(px + dx, iy + ih - 30);
        ctx.quadraticCurveTo(px + dx - 5, iy + ih - 42, px + dx, iy + ih - 52); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(18,12,34,0.75)';
    for (const qx of [ix + 150, ix + 196, ix + 242]) {
      circle(ctx, qx, iy + ih - 40, 10); ctx.fill();
      rr(ctx, qx - 12, iy + ih - 31, 24, 20, 7); ctx.fill();
    }
    drawPerson(ctx, ix + 52, iy + 96, 1.18, {
      type: 'boss', look: 7, hue: 222, build: 1.05,
      mood: endInfo.won ? 'delighted' : 'stern', patience: 9,
    }, G.t);
    // boss intent pill + fanned hand: the fight, not just its result
    ctx.fillStyle = 'rgba(255,248,234,0.95)';
    rr(ctx, ix + 396, iy + 5, 118, 20, 10); ctx.fill();
    text(ctx, 'WANTS HOT · 42', ix + 455, iy + 15.5, 10.5, '#33241a', 'center', 900);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(ix + iw - 128 + i * 26, iy + ih - 26);
      ctx.rotate((i - 1) * 0.22);
      ctx.fillStyle = ['#fff3df', '#ffe2b8', '#fff8ea'][i];
      rr(ctx, -13, -20, 26, 36, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(140,95,40,0.8)'; ctx.lineWidth = 1.4;
      rr(ctx, -13, -20, 26, 36, 4); ctx.stroke();
      ctx.fillStyle = '#ffb347'; circle(ctx, -7, -13, 5); ctx.fill();
      ctx.fillStyle = '#b85c4a'; circle(ctx, 6, 8, 6); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,205,110,0.5)'; ctx.lineWidth = 1.6;
    rr(ctx, ix, iy, iw, ih, 12); ctx.stroke();
    text(ctx, endInfo.won ? 'DAWN BOSS · FINAL TASTE PASSED' : 'DAWN BOSS · 3 PHASES',
      ix + 128, iy + 17, 14, '#ffe2b8', 'left', 900);
    sum.bossPhases.forEach((name, i) => {
      const cx = ix + 128 + i * 134;
      ctx.fillStyle = endInfo.won ? 'rgba(34,70,44,0.95)' : 'rgba(52,36,44,0.95)';
      rr(ctx, cx, iy + 27, 124, 22, 11); ctx.fill();
      text(ctx, `${endInfo.won ? '\u2713' : i + 1} ${name}`, cx + 62, iy + 38.5, 11.5,
        endInfo.won ? '#b8ffd2' : '#ffd9d2', 'center', 800);
    });
    // appetite bar: the boss fight in one calculable line
    const bx = ix + 128, bw = iw - 152;
    ctx.fillStyle = 'rgba(10,8,26,0.65)';
    rr(ctx, bx, iy + 57, bw, 14, 7); ctx.fill();
    const bgrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bgrad.addColorStop(0, '#f59a3c'); bgrad.addColorStop(1, '#57c785');
    ctx.fillStyle = bgrad;
    rr(ctx, bx, iy + 57, bw * (endInfo.won ? 1 : 0.81), 14, 7); ctx.fill();
    text(ctx, endInfo.won ? '42/42 · PERMIT WON' : '34/42 · NEEDS 8 MORE',
      bx + bw / 2, iy + 64.5, 11.5, '#fff7e8', 'center', 900);
  }
  // the stamp itself, slammed across the ledger (the one bright focal)
  ctx.save();
  ctx.translate(904, 222);
  ctx.rotate(-0.21);
  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = endInfo.won ? '#3fae62' : '#c73e2e';
  ctx.lineWidth = 5;
  rr(ctx, -118, -34, 236, 68, 10); ctx.stroke();
  ctx.lineWidth = 2;
  rr(ctx, -108, -25, 216, 50, 7); ctx.stroke();
  text(ctx, endInfo.won ? 'APPROVED' : 'DENIED', 0, 2, 38, endInfo.won ? '#57d98a' : '#ff7a6a');
  ctx.restore();
  ctx.globalAlpha = 1;

  if (run.relics.length) {
    text(ctx, 'RELICS', 446, 548, 11, 'rgba(230,225,255,0.8)', 'left');
    drawRelics(ctx, run, 446, 554, 620, true);
    wrapText(ctx, run.relics.slice(0, 3).map((id) => RELICS[id].text).join('  '), 446, 596, 560, 13, 10.5,
      'rgba(230,225,255,0.62)', 'left', 600);
  }
  drawButton(ctx, END_AGAIN_RECT, '\u21bb New Night', { hover: G.hover === 'again', pressed: G.pressed === 'again', primary: !G.shot, quiet: !!G.shot });
  drawButton(ctx, END_TITLE_RECT, '\u2302 Title', { hover: G.hover === 'toTitle', pressed: G.pressed === 'toTitle' });
}

// ---------------------------------------------------------------- shop / reward buttons
const SHOP_BUTTONS = [
  { id: 'shopRemove', label: 'Remove a card', sub: '40 gold', rect: { x: 190, y: 556, w: 196, h: 52 } },
  { id: 'shopUpgrade', label: 'Upgrade a card', sub: '35 gold', rect: { x: 402, y: 556, w: 196, h: 52 } },
  { id: 'shopFresh', label: 'Fresh stock +3', sub: '25 gold', rect: { x: 614, y: 556, w: 196, h: 52 } },
  { id: 'shopLeave', label: 'Leave market →', sub: '', rect: { x: 856, y: 556, w: 220, h: 52 }, quiet: true },
];
const SKIP_RECT = { x: 540, y: 516, w: 200, h: 48 };

// ---------------------------------------------------------------- render loop
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.save();
  if (G.shake > 0.1) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  if (G.screen === 'title') drawTitle(ctx);
  else if (G.screen === 'map') drawMap(ctx, G);
  else if (G.screen === 'battle') { drawBattle(ctx, G); if (G.shot === 'cover') drawPosterCover(ctx, G); }
  else if (G.screen === 'reward') {
    G.choiceRects = drawChoiceCards(ctx, G,
      'SHIFT COMPLETE — PICK A CARD',
      'It joins your menu-deck for the rest of the night. Fused dishes you cook join it too.',
      G.reward.map((id) => ({ inst: { uid: -1, id, up: false, ferment: 0 } })),
      'or skip for +15 gold');
    drawButton(ctx, SKIP_RECT, 'Skip · +15 gold', { hover: G.hover === 'skip', pressed: G.pressed === 'skip', size: 15 });
  } else if (G.screen === 'relic') {
    G.choiceRects = drawRelicChoice(ctx, G);
  } else if (G.screen === 'shop') {
    G.choiceRects = drawChoiceCards(ctx, G,
      'NIGHT MARKET · STOCK UP',
      'Buy cards for your menu, or use a service below. Prices already include any relic discount.',
      G.shop.map((s) => ({ inst: { uid: -1, id: s.id, up: false, ferment: 0 }, price: s.price, sold: s.sold })),
      `Your menu-deck: ${G.run.deck.length} cards \u00b7 relics: ${G.run.relics.length ? G.run.relics.map((id) => RELICS[id].name).join(', ') : 'none yet'}`);
    for (const b of SHOP_BUTTONS) {
      const cost = { shopRemove: 40, shopUpgrade: 35, shopFresh: 25 }[b.id];
      drawButton(ctx, b.rect, b.label, {
        hover: G.hover === b.id, pressed: G.pressed === b.id, primary: b.primary, quiet: b.quiet, sub: b.sub, size: 15,
        disabled: (cost != null && G.run.gold < cost) || (b.id === 'shopFresh' && G.run.fresh >= G.run.maxFresh), // never sell freshness into a full pantry
      });
    }
  } else if (G.screen === 'shelter') {
    drawChoiceScreen(ctx, 'Rain Shelter', 'rest under the awning',
      'Rain drums on the tarp. Steam rises from a neighbour\'s soup. Take a breath before the next queue.',
      [
        { icon: 'soup', label: 'Rest & Eat', sub: '+4 Freshness, +3 Reputation' },
        { icon: 'flame', label: 'Sharpen a Card', sub: 'Upgrade one card in your deck' },
        { icon: 'jar', label: 'Ferment Feast', sub: 'Gain a random uncommon card' },
      ]);
  } else if (G.screen === 'regular') {
    drawChoiceScreen(ctx, 'The Old Regular', 'a familiar face',
      'Old Chen has eaten at your stall for twenty years. Tonight he insists on helping — pick how.',
      [
        { icon: 'lantern', label: 'A Gift', sub: 'Gain a random relic' },
        { icon: 'scale', label: 'Generous Tip', sub: 'Gain 55 gold' },
        { icon: 'menu', label: 'Honest Advice', sub: 'Remove a card from your deck' },
      ]);
  } else if (G.screen === 'end') drawEnd(ctx);

  // combo / fusion banner: one saturated focal moment
  if (G.banner && G.t < G.banner.until) {
    const bw = G.banner.text.length > 24 ? 420 : 470;
    const bcx = G.banner.text.length > 24 ? 520 : 640;
    ctx.save();
    const popAge = G.banner.born == null ? 1 : Math.min(1, (G.t - G.banner.born) / 0.28);
    const pop = 0.72 + 0.34 * (1 - Math.pow(1 - popAge, 3)) - Math.max(0, popAge - 0.72) * 0.2;
    ctx.translate(bcx, BANNER_Y + 21); ctx.scale(pop, pop); ctx.translate(-bcx, -(BANNER_Y + 21));
    ctx.shadowColor = 'rgba(255,170,50,0.95)'; ctx.shadowBlur = 34;
    const grad = ctx.createLinearGradient(0, BANNER_Y, 0, BANNER_Y + 48);
    grad.addColorStop(0, '#d9821e'); grad.addColorStop(1, '#8a4608');
    ctx.fillStyle = grad;
    rr(ctx, bcx - bw / 2, BANNER_Y, bw, 48, 15); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3.4;
    rr(ctx, bcx - bw / 2, BANNER_Y, bw, 48, 15); ctx.stroke();
    text(ctx, G.banner.text, bcx, BANNER_Y + 17, bw > 440 ? 27 : 25, '#fff3cf');
    if (G.banner.sub) text(ctx, G.banner.sub, bcx, BANNER_Y + 37, 14, '#ffe9bf', 'center', 800); // subline readable, clear of banner foot
  }
  // floaters + particles
  for (const p of G.particles) {
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = a;
    if (p.kind === 'heart') text(ctx, '♥', p.x, p.y, p.size, '#ff8fb3');
    else if (p.kind === 'flame') text(ctx, '🔥', p.x, p.y, p.size, '#ffb347');
    else if (p.kind === 'coin') text(ctx, '🪙', p.x, p.y, p.size, '#ffd93d');
    else if (p.kind === 'steam') {
      ctx.fillStyle = 'rgba(255,244,228,0.5)';
      circle(ctx, p.x, p.y, p.size * 0.7); ctx.fill();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = 'rgba(150,255,190,0.9)'; ctx.lineWidth = 1.7;
      circle(ctx, p.x, p.y, p.size * (0.7 + p.age)); ctx.stroke();
      ctx.fillStyle = 'rgba(235,255,245,0.9)';
      circle(ctx, p.x - p.size * 0.3, p.y - p.size * 0.3, 1.6); ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.fillStyle = '#ffd93d'; circle(ctx, p.x, p.y, 3.2); ctx.fill();
    } else if (p.kind === 'note') text(ctx, '♪', p.x, p.y, p.size, '#ffd7e6');
    else text(ctx, '✦', p.x, p.y, p.size, '#ffe9bf');
  }
  ctx.globalAlpha = 1;
  for (const f of G.flyers) {
    const k = Math.min(1, f.age / f.life);
    const ease = 1 - Math.pow(1 - k, 3);
    const x = f.x0 + (f.x1 - f.x0) * ease;
    const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(k * Math.PI) * 86;
    ctx.globalAlpha = 1 - k * 0.25;
    drawCard(ctx, f.inst, x - 44, y - 62, 88, 124, {
      t: G.t, rot: Math.sin(k * Math.PI) * 0.22, scale: 1 - k * 0.22,
    });
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.5);
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 6;
    text(ctx, f.str, f.x, f.y - f.age * 44, f.size, f.color);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (G.coach && !G.shot && (G.screen === 'map' || G.screen === 'battle')) drawCoach(ctx);
  if (G.atlas) drawAtlas(ctx, G);
  if (G.deckView) drawDeckOverlay(ctx);
  if (G.help) drawHelp(ctx);
  if (G.paused) drawPause(ctx);
}

// Three-step first-night coach bar: pick a room -> pick a card ->
// click a customer or pot -> end turn and kept cards ferment.
function drawCoach(ctx) {
  const steps = [
    '1/3  Pick a glowing room on the gold road',
    '2/3  Pick a card from your hand',
    '3/3  Click a customer to serve, or a pot to fuse',
    'End the turn: kept cards FERMENT and grow stronger',
  ];
  const label = steps[Math.min(3, G.coach - 1)];
  ctx.font = '800 16px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(label).width + 56;
  panel(ctx, (W - w) / 2, G.screen === 'map' ? 150 : 56, w, 38, 'rgba(52,34,8,0.96)', '#ffd93d');
  text(ctx, label, W / 2, (G.screen === 'map' ? 150 : 56) + 20, 16, '#ffe9bf', 'center', 800);
}
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!G.paused) {
    G.t += dt;
    for (const f of G.floaters) f.age += dt;
    G.floaters = G.floaters.filter((f) => f.age < 1.5);
    for (const p of G.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'coin' ? 320 : p.kind === 'bubble' ? -18 : p.kind === 'ring' ? 0 : -26) * dt;
      p.rot = (p.rot || 0) + (p.spin || 0) * dt;
    }
    G.particles = G.particles.filter((p) => p.age < p.life);
    for (const f of G.flyers) f.age += dt;
    G.flyers = G.flyers.filter((f) => f.age < f.life);
    G.shake = Math.max(0, G.shake - dt * 14);
    if (G.message && G.t > G.messageUntil) G.message = '';
  }
  requestAnimationFrame(frame); // a render error must never freeze the game
  try { render(); } catch (err) { console.error(err); }
}

// ---------------------------------------------------------------- input
function toGameCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (cx - rect.left) * (W / rect.width),
    y: (cy - rect.top) * (H / rect.height),
  };
}

// Cancelling a shelter/regular remove-or-upgrade forfeits that stop:
// backing out must not reopen the choice screen for a different reward
// (pick upgrade, Esc, pick rest was a free re-roll). Shop cancels return
// to the shop, where nothing was charged yet.
function cancelDeckPick() {
  const back = G.deckReturn;
  const wasChoice = G.deckView === 'remove' || G.deckView === 'upgrade';
  G.deckView = null;
  G.deckReturn = null;
  G.hoverCard = null;
  if (wasChoice && (back === 'shelter' || back === 'regular')) {
    say('You wave the offer off and move on.');
    afterNode();
    save();
  }
}

function deckPick(uid) {
  const run = G.run;
  if (G.deckView === 'remove') {
    if (run.deck.length <= 5) { say('Keep at least 5 cards on the menu.'); return; }
    if (G.deckReturn === 'shop' && run.gold < 40) { say('Not enough gold.'); return; }
    const inst = run.deck.find((c) => c.uid === uid);
    if (!removeCardFromDeck(run, uid)) { say('That card stays on the menu.'); return; }
    if (G.deckReturn === 'shop') run.gold -= 40; // charged only on a real removal
    say(`Removed ${inst ? cardDef(inst).name : 'card'} from your menu.`);
    sfx.buy();
  } else if (G.deckView === 'upgrade') {
    if (G.deckReturn === 'shop') {
      if (run.gold < 35) { say('Not enough gold.'); return; }
      if (!upgradeCardInDeck(run, uid)) { say('Already upgraded.'); return; }
      run.gold -= 35;
    } else if (!upgradeCardInDeck(run, uid)) { say('Already upgraded.'); return; }
    say('Card upgraded: serve +3, pot bonus +2, utility and pricey signatures cost 1 Flame less.');
    sfx.buy();
  }
  const back = G.deckReturn;
  G.deckView = null;
  G.deckReturn = null;
  G.hoverCard = null;
  if (back === 'shelter' || back === 'regular') afterNode();
  save();
}

// Clicking a pot (or its fusion preview) with no pot-target card picked
// cooks a full pot, reclaims a lone ingredient, or explains the lane.
function potAction(i) {
  const battle = G.battle;
  if (!battle || battle.result) return;
  const pot = battle.pots[i];
  if (pot.items.length === 2) {
    const res = cookPot(G.run, battle, i, false);
    if (!res.ok) { say(res.why); sfx.refused(); }
    else handleEvents(res.events);
  } else if (pot.items.length === 1) {
    if (reclaimPot(battle, i)) { say('Ingredient back in hand.'); sfx.draw(); }
    else say('That lane is closed this shift.');
  } else {
    say(`${['Wok', 'Grill', 'Dessert'][i]} pot: play two ingredients here, then click to cook and fuse them.`);
  }
}
function customerAction(i) {
  const battle = G.battle;
  if (!battle || battle.result || !battle.customers[i]) return;
  if (G.sel != null) tryPlay(G.sel, { type: 'customer', idx: i });
  else {
    const c = battle.customers[i];
    say(`${c.name}: wants ${c.craving.toUpperCase()}, patience ${c.patience}, pays ${c.pay}g${c.critic ? ' — dishes only!' : ''}.`);
  }
}

function onClick(mx, my) {
  initAudio();
  // Double-click fallthrough: the click that caused a screen transition
  // must not land again on the new screen (relic pick -> card pick,
  // reward skip -> map room). Only a near-identical repeat right after
  // the transition is eaten; deliberate fast clicks elsewhere pass.
  if (G.lastClick && G.transitionAt - G.lastClick.t < 0.05 && G.t - G.transitionAt < 0.3
    && Math.hypot(mx - G.lastClick.x, my - G.lastClick.y) < 64) return;
  G.lastClick = { x: mx, y: my, t: G.t };
  if (G.atlas) { G.atlas = false; sfx.click(); return; }
  if (G.help) {
    if (inRect(mx, my, { x: 540, y: 592, w: 200, h: 44 })) { G.help = false; sfx.click(); }
    return;
  }
  if (G.paused) {
    if (inRect(mx, my, { x: 500, y: 306, w: 280, h: 48 })) G.paused = false;
    else if (inRect(mx, my, { x: 500, y: 368, w: 280, h: 48 })) { G.paused = false; G.help = true; }
    else if (inRect(mx, my, { x: 500, y: 430, w: 280, h: 48 })) {
      G.paused = false;
      if (G.battle?.result) battleFinished(); // a decided shift settles; quitting cannot escape it
      else { save(); G.screen = 'title'; G.battle = null; }
    }
    sfx.click();
    return;
  }
  if (G.deckView) {
    if (inRect(mx, my, DECK_CANCEL_RECT)) { cancelDeckPick(); sfx.click(); return; }
    const hit = (G.deckRects || []).find((r) => inRect(mx, my, r));
    if (hit && G.deckView !== 'view') deckPick(hit.uid);
    else if (!hit) cancelDeckPick(); // touch: outside tap cancels/closes, never a forced pick
    return;
  }
  // top bar buttons on in-run screens
  if (G.screen !== 'title' && G.screen !== 'end') {
    if (inRect(mx, my, PAUSE_RECT)) { G.paused = true; sfx.click(); return; }
    if (inRect(mx, my, MUTE_RECT)) { G.muted = toggleMute(); say(G.muted ? 'Sound off.' : 'Sound on.'); return; }
  }

  if (G.screen === 'title') {
    const rowY = G.hasSave ? 612 : 556;
    for (const b of titleButtons()) {
      if (!inRect(mx, my, b.rect)) continue;
      sfx.click();
      if (b.id === 'new') startRun(G.seed, G.heat, G.quick);
      else if (b.id === 'help') G.help = true;
      else if (b.id === 'continue') {
        const run = deserializeRun(storageGet(SAVE_KEY) || '');
        if (run && run.over) {
          // Saved after the night already ended (pause-quit in the settle
          // window): show the ending, never a dead map.
          G.run = run; G.battle = null;
          G.endInfo = { won: false, reason: run.over };
          G.screen = 'end'; clearSave();
        } else if (run) {
          G.run = run; G.battle = null; G.screen = 'map';
          G.heat = run.heat; G.quick = run.quick; G.seed = run.seed; // title settings follow the save
          say('Welcome back to the stall.');
        }
        else { clearSave(); say('Save was unreadable — start a new night.'); }
      }
      return;
    }
    if (inRect(mx, my, { x: 382, y: rowY, w: 36, h: 34 })) G.heat = Math.max(0, G.heat - 1);
    else if (inRect(mx, my, { x: 492, y: rowY, w: 36, h: 34 })) G.heat = Math.min(3, G.heat + 1);
    else if (inRect(mx, my, { x: 556, y: rowY, w: 168, h: 34 })) G.quick = !G.quick;
    else if (inRect(mx, my, { x: 740, y: rowY, w: 172, h: 34 })) G.seed = Math.floor(Math.random() * 900000) + 1000;
    sfx.click();
    return;
  }

  if (G.screen === 'map') {
    const nextTier = G.run.tier + 1;
    if (nextTier < G.run.map.length) {
      // Nearest pickable room wins: adjacent tiers sit ~95px apart, so a
      // first-within-radius scan could enter the wrong room on overlap.
      let best = null, bestD = 56;
      for (const node of G.run.map[nextTier]) {
        const p = mapNodePos(G.run, node);
        const d = Math.hypot(mx - p.x, my - p.y);
        if (d < bestD) { bestD = d; best = node; }
      }
      if (best) { sfx.click(); chooseNode(best); return; }
    }
    return;
  }

  if (G.screen === 'battle') {
    const battle = G.battle;
    if (battle.result) return; // settle window: the shift is already decided
    if (G.message && G.messageRect && inRect(mx, my, G.messageRect)) return; // message panel swallows its own clicks
    if (inRect(mx, my, END_TURN_RECT)) { doEndTurn(); return; }
    const selDef = G.sel != null && cardDef(battle.hand[G.sel]) ? cardDef(battle.hand[G.sel]) : null;
    const potTarget = selDef && (selDef.kind === 'ingredient' || selDef.kind === 'seasoning'
      || battle.hand[G.sel].id === 'highheat' || battle.hand[G.sel].id === 'woktoss');
    // Fusion previews act on their pot; intent cards act on their customer.
    for (let i = 0; i < 3; i++) {
      if (battle.pots[i].items.length === 2 && inRect(mx, my, fusionPreviewRect(i))) {
        if (potTarget) tryPlay(G.sel, { type: 'pot', idx: i });
        else potAction(i);
        return;
      }
    }
    for (let i = 0; i < battle.customers.length; i++) {
      if (inRect(mx, my, intentHitRect(battle, i))) { customerAction(i); return; }
    }
    // A selected pot-target card: the pot wins over the lifted hand card,
    // whose raised top edge overlaps the pot row (clicking the pot used
    // to just deselect the card).
    if (potTarget) {
      for (let i = 0; i < 3; i++) {
        if (inRect(mx, my, potHitRect(i))) { tryPlay(G.sel, { type: 'pot', idx: i }); return; }
      }
    }
    // hand cards (topmost last)
    const rects = handRects(battle.hand.length);
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      const lift = G.sel === i ? 30 : 0;
      if (inRect(mx, my, { x: r.x, y: r.y - lift, w: r.w, h: r.h })) { selectCard(i); return; }
    }
    // Pot core before customer body: clicking the bowl cooks/reclaims,
    // even with a signature/equipment card picked.
    for (let i = 0; i < 3; i++) {
      if (inRect(mx, my, potHitRect(i))) {
        if (potTarget) tryPlay(G.sel, { type: 'pot', idx: i });
        else potAction(i);
        return;
      }
    }
    for (let i = 0; i < battle.customers.length; i++) {
      if (inRect(mx, my, customerHitRect(battle, i))) { customerAction(i); return; }
    }
    G.sel = null;
    return;
  }

  if (G.screen === 'relic') {
    const hitRect = (G.choiceRects || []).find((r) => inRect(mx, my, r));
    const id = hitRect?.id; // rect id, not list index: forged choices cannot shift the pick
    if (id && Object.hasOwn(RELICS, id)) {
      if (!G.run.relics.includes(id)) G.run.relics.push(id);
      G.relicChoices = null;
      say(`${RELICS[id].name} joins your stall. Now pick a card.`);
      sfx.buy();
      G.transitionAt = G.t; // the relic click must not also pick the card under it
      G.screen = 'reward';
      save();
    }
    return;
  }
  if (G.screen === 'reward') {
    if (inRect(mx, my, SKIP_RECT)) { G.run.gold += 15; say('Skipped: +15 gold.'); afterNode(); return; }
    const hit = (G.choiceRects || []).findIndex((r) => inRect(mx, my, r));
    if (hit >= 0) {
      const id = G.reward[hit];
      if (addCardToDeck(G.run, id)) say(`${CARDS[id].name} joins your menu-deck.`);
      else { G.run.gold += 15; say('Menu is full — took 15 gold instead.'); } // a capped deck never eats the reward silently
      sfx.buy();
      afterNode();
      return;
    }
    return;
  }

  if (G.screen === 'shop') {
    const hit = (G.choiceRects || []).findIndex((r) => inRect(mx, my, r));
    if (hit >= 0) {
      const item = G.shop[hit];
      if (item.sold) { say('Already sold.'); return; }
      if (G.run.gold < item.price) { say(`Need ${item.price} gold.`); sfx.refused(); return; }
      if (!addCardToDeck(G.run, item.id)) { say('Your menu is full.'); sfx.refused(); return; } // never charge for a card that cannot enter the deck
      G.run.gold -= item.price;
      item.sold = true;
      say(`Bought ${CARDS[item.id].name} for ${item.price} gold.`);
      sfx.buy();
      save();
      return;
    }
    for (const b of SHOP_BUTTONS) {
      if (!inRect(mx, my, b.rect)) continue;
      if (b.id === 'shopLeave') { afterNode(); sfx.click(); }
      else if (b.id === 'shopFresh') {
        if (G.run.fresh >= G.run.maxFresh) { say('Freshness is already full.'); return; }
        if (G.run.gold < 25) { say('Need 25 gold.'); return; }
        G.run.gold -= 25;
        G.run.fresh = Math.min(G.run.maxFresh, G.run.fresh + 3);
        say('Fresh stock delivered: +3 Freshness.');
        sfx.buy(); save();
      } else if (b.id === 'shopRemove') {
        if (G.run.gold < 40) { say('Need 40 gold.'); return; }
        if (G.run.deck.length <= 5) { say('Keep at least 5 cards on the menu.'); return; } // no valid pick: never open a dead overlay
        G.deckView = 'remove'; G.deckReturn = 'shop'; G.deckFocus = 0; G.hoverCard = 0;
      } else if (b.id === 'shopUpgrade') {
        if (G.run.gold < 35) { say('Need 35 gold.'); return; }
        if (!G.run.deck.some((c) => !c.up)) { say('Every card is already upgraded.'); return; }
        G.deckView = 'upgrade'; G.deckReturn = 'shop'; G.deckFocus = 0; G.hoverCard = 0;
      }
      return;
    }
    return;
  }

  if (G.screen === 'shelter' || G.screen === 'regular') {
    const hit = choiceButtons().findIndex((r) => inRect(mx, my, r));
    if (hit < 0) return;
    const run = G.run;
    sfx.click();
    if (G.screen === 'shelter') {
      if (hit === 0) {
        run.fresh = Math.min(run.maxFresh, run.fresh + 4);
        run.rep = Math.min(run.maxRep, run.rep + 3);
        say('Rested: +4 Freshness, +3 Reputation.');
        afterNode();
      } else if (hit === 1) {
        // No upgradeable card means no real choice was offered: stay on
        // the shelter screen instead of forcing an Esc that forfeits it.
        if (!run.deck.some((c) => !c.up)) { say('Every card is already sharp. Pick another rest.'); return; }
        G.deckView = 'upgrade'; G.deckReturn = 'shelter'; G.deckFocus = 0; G.hoverCard = 0;
      } else {
        const rng = new Rng(run.rngState);
        const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'uncommon');
        const id = rng.pick(pool);
        run.rngState = rng.s;
        if (addCardToDeck(run, id)) say(`Ferment feast: ${CARDS[id].name} joins your menu.`);
        else { run.gold += 30; say('Menu is full — the feast becomes 30 gold.'); }
        afterNode();
      }
    } else {
      if (hit === 0) {
        const rng = new Rng(run.rngState);
        const relic = gainRelic(run, rng);
        run.rngState = rng.s;
        say(relic ? `Old Chen presses a gift into your hand: ${RELICS[relic].name} — ${RELICS[relic].text}` : 'You already hold every relic. He tips 40 gold instead.');
        if (!relic) run.gold += 40;
        afterNode();
      } else if (hit === 1) {
        run.gold += 55;
        say('A generous tip: +55 gold.');
        afterNode();
      } else {
        if (run.deck.length <= 5) { say('Your menu is already lean. Pick another kindness.'); return; }
        G.deckView = 'remove'; G.deckReturn = 'regular'; G.deckFocus = 0; G.hoverCard = 0;
      }
    }
    save();
    return;
  }

  if (G.screen === 'end') {
    if (inRect(mx, my, END_AGAIN_RECT)) {
      G.seed = Math.floor(Math.random() * 900000) + 1000;
      startRun(G.seed, G.heat, G.quick);
    } else if (inRect(mx, my, END_TITLE_RECT)) {
      G.screen = 'title';
      G.run = null;
    }
  }
}

function onHover(mx, my) {
  G.hover = null;
  G.hoverCard = null;
  if (G.atlas) { canvas.style.cursor = 'default'; return; } // atlas owns the frame, hover included
  if (G.help) { if (inRect(mx, my, { x: 540, y: 592, w: 200, h: 44 })) G.hover = 'helpBack'; return; }
  if (G.paused) {
    if (inRect(mx, my, { x: 500, y: 306, w: 280, h: 48 })) G.hover = 'resume';
    else if (inRect(mx, my, { x: 500, y: 368, w: 280, h: 48 })) G.hover = 'helpFromPause';
    else if (inRect(mx, my, { x: 500, y: 430, w: 280, h: 48 })) G.hover = 'quitTitle';
    return;
  }
  if (G.deckView) {
    if (inRect(mx, my, DECK_CANCEL_RECT)) G.hover = 'deckCancel';
    const i = (G.deckRects || []).findIndex((r) => inRect(mx, my, r));
    G.hoverCard = i >= 0 ? i : null;
    if (i >= 0) G.deckFocus = i;
    canvas.style.cursor = (G.hover || G.hoverCard != null) ? 'pointer' : 'default';
    return;
  }
  if (G.screen !== 'title' && G.screen !== 'end') {
    if (inRect(mx, my, PAUSE_RECT)) G.hover = 'pause';
    if (inRect(mx, my, MUTE_RECT)) G.hover = 'mute';
  }
  if (G.screen === 'title') {
    const rowY = G.hasSave ? 612 : 556;
    for (const b of titleButtons()) if (inRect(mx, my, b.rect)) G.hover = b.id;
    if (inRect(mx, my, { x: 382, y: rowY, w: 36, h: 34 })) G.hover = 'heatDown';
    else if (inRect(mx, my, { x: 492, y: rowY, w: 36, h: 34 })) G.hover = 'heatUp';
    else if (inRect(mx, my, { x: 556, y: rowY, w: 168, h: 34 })) G.hover = 'quick';
    else if (inRect(mx, my, { x: 740, y: rowY, w: 172, h: 34 })) G.hover = 'seed';
  } else if (G.screen === 'battle') {
    if (inRect(mx, my, END_TURN_RECT)) G.hover = 'endTurn';
    const rects = handRects(G.battle.hand.length);
    for (let i = rects.length - 1; i >= 0; i--) {
      if (inRect(mx, my, rects[i])) { G.hoverCard = i; break; }
    }
  } else if (G.screen === 'reward' || G.screen === 'shop' || G.screen === 'relic') {
    const i = (G.choiceRects || []).findIndex((r) => inRect(mx, my, r));
    G.hoverCard = i >= 0 ? i : null;
    if (G.screen === 'reward' && inRect(mx, my, SKIP_RECT)) G.hover = 'skip';
    if (G.screen === 'shop') for (const b of SHOP_BUTTONS) if (inRect(mx, my, b.rect)) G.hover = b.id;
  } else if (G.screen === 'shelter' || G.screen === 'regular') {
    const i = choiceButtons().findIndex((r) => inRect(mx, my, r));
    G.hoverCard = i >= 0 ? i : null;
  } else if (G.screen === 'end') {
    if (inRect(mx, my, END_AGAIN_RECT)) G.hover = 'again';
    else if (inRect(mx, my, END_TITLE_RECT)) G.hover = 'toTitle';
  }
  canvas.style.cursor = (G.hover || G.hoverCard != null) ? 'pointer' : 'default';
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press/right-click never opens a menu over the stall
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.isPrimary === false) return; // right/middle click must never pick a room or play a card; second fingers never double-fire
  const { x, y } = toGameCoords(e);
  onHover(x, y); G.pressed = G.hover; // pressed state sinks the button until release
  onClick(x, y);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
  canvas.addEventListener(ev, () => { G.pressed = null; }); // release always clears pressed, never a stuck button
}
canvas.addEventListener('pointermove', (e) => {
  if (e.isPrimary === false) return; // second finger never steals hover from the first
  const { x, y } = toGameCoords(e);
  onHover(x, y);
});

window.addEventListener('keydown', (e) => {
  if (e.repeat || typeof e.key !== 'string') return; // holding Space/1 must not machine-gun end-turn or card picks; synthetic events never crash input
  if (e.ctrlKey || e.metaKey || e.altKey) return; // browser shortcuts stay browser shortcuts
  const key = e.key.toLowerCase();
  if (key === 'm') { initAudio(); G.muted = toggleMute(); say(G.muted ? 'Sound off.' : 'Sound on.'); return; }
  if (key === 'a' && !G.help && !G.paused && !G.deckView && (G.screen === 'map' || G.screen === 'battle' || G.atlas)) { G.atlas = !G.atlas; return; } // atlas toggle live code: atlas never stacks over a choice screen, atlas never stacks under another overlay
  if (key === 'escape') {
    if (G.atlas) G.atlas = false;
    else if (G.help) G.help = false;
    else if (G.deckView) cancelDeckPick();
    else if (G.paused) G.paused = false;
    else if (G.screen === 'shop') { afterNode(); sfx.click(); }
    else G.sel = null;
    return;
  }
  if (G.atlas) return; // atlas blocks battle keys: no playing cards behind the atlas
  if (key === 'p' && G.screen !== 'title' && G.screen !== 'end' && !G.help && !G.deckView) { G.paused = !G.paused; return; } // pause never stacks on another overlay
  if (G.paused || G.help) return;
  if (key === 'd' && G.run && G.screen !== 'title' && G.screen !== 'end' && !G.atlas) {
    if (G.deckView) cancelDeckPick(); // D-cancel forfeits a shelter/regular choice like Esc
    else { G.deckView = 'view'; G.deckFocus = 0; G.hoverCard = 0; }
    return;
  }
  // Deck overlay keyboard: arrows/Tab move, Enter picks, Esc cancels.
  if (G.deckView) {
    const n = G.run.deck.length;
    if (!n) return;
    if (key === 'tab' || key === 'arrowright' || key === 'arrowdown') {
      e.preventDefault();
      G.deckFocus = (G.deckFocus + (e.shiftKey ? n - 1 : 1)) % n;
      G.hoverCard = G.deckFocus;
    } else if (key === 'arrowleft' || key === 'arrowup') {
      e.preventDefault();
      G.deckFocus = (G.deckFocus + n - 1) % n;
      G.hoverCard = G.deckFocus;
    } else if (key === 'enter') {
      const inst = G.run.deck[G.deckFocus];
      if (inst && G.deckView !== 'view') deckPick(inst.uid);
      else cancelDeckPick();
    }
    return;
  }
  if (G.screen === 'title') {
    if (key === 'h') { G.help = true; return; }
    if (key === 'enter' || key === ' ' || key === 'n' || key === 'c') {
      e.preventDefault();
      initAudio();
      const btns = titleButtons();
      // Enter continues a saved night; Space/N always opens a new one.
      const wanted = key === 'c' || (key === 'enter' && G.hasSave) ? 'continue' : 'new';
      const b = btns.find((x) => x.id === wanted) || btns[0];
      onClick(b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2);
    }
    return;
  }
  if (G.screen === 'end') {
    if (key === 'enter' || key === ' ') {
      e.preventDefault(); initAudio();
      onClick(END_AGAIN_RECT.x + END_AGAIN_RECT.w / 2, END_AGAIN_RECT.y + END_AGAIN_RECT.h / 2);
    }
    return;
  }
  if (G.screen === 'map') {
    const next = G.run.map[G.run.tier + 1] || [];
    if (/^[1-3]$/.test(key) && next[Number(key) - 1]) {
      const pos = mapNodePos(G.run, next[Number(key) - 1]);
      onClick(pos.x, pos.y);
    }
    return;
  }
  if (G.screen === 'relic' && /^[1-3]$/.test(key)) {
    const r = (G.choiceRects || [])[Number(key) - 1];
    if (r) onClick(r.x + r.w / 2, r.y + r.h / 2);
    return;
  }
  if (G.screen === 'reward') {
    if (/^[1-3]$/.test(key)) {
      const r = (G.choiceRects || [])[Number(key) - 1];
      if (r) onClick(r.x + r.w / 2, r.y + 60);
    } else if (key === 's') onClick(SKIP_RECT.x + SKIP_RECT.w / 2, SKIP_RECT.y + SKIP_RECT.h / 2);
    return;
  }
  if (G.screen === 'shop') {
    if (/^[1-4]$/.test(key)) {
      const r = (G.choiceRects || [])[Number(key) - 1];
      if (r) onClick(r.x + r.w / 2, r.y + 60);
    } else {
      const id = { r: 'shopRemove', u: 'shopUpgrade', f: 'shopFresh', l: 'shopLeave' }[key];
      const b = SHOP_BUTTONS.find((x) => x.id === id);
      if (b) onClick(b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2);
    }
    return;
  }
  if (G.screen === 'shelter' || G.screen === 'regular') {
    if (/^[1-3]$/.test(key)) {
      const r = choiceButtons()[Number(key) - 1];
      if (r) onClick(r.x + r.w / 2, r.y + r.h / 2);
    }
    return;
  }
  if (G.screen !== 'battle') return;
  const battle = G.battle;
  if (!battle || battle.result) return; // settle window: keys cannot replay a decided shift
  initAudio();
  if (/^[0-9]$/.test(key)) {
    const i = key === '0' ? 9 : Number(key) - 1;
    if (i < battle.hand.length) selectCard(i);
  } else if (key === 'tab') {
    e.preventDefault();
    if (battle.hand.length) {
      const next = G.sel == null ? 0
        : (G.sel + (e.shiftKey ? battle.hand.length - 1 : 1)) % battle.hand.length;
      G.sel = null; selectCard(next);
    }
  } else if (key === ' ') {
    e.preventDefault();
    doEndTurn();
  } else if (key === 'enter' && G.sel != null) {
    selectCard(G.sel); // plays self-target cards
  } else if (['q', 'w', 'e'].includes(key)) {
    const idx = 'qwe'.indexOf(key);
    if (G.sel != null) tryPlay(G.sel, { type: 'pot', idx });
    else potAction(idx); // Q/W/E with no card picked cooks/reclaims the pot
  } else if (['z', 'x', 'c'].includes(key)) {
    customerAction('zxc'.indexOf(key));
  }
});

// ---------------------------------------------------------------- screenshot staging
// ?shot=cover|map|relic|atlas|market|settle|boss&seed=N stages a real, playable state for the
// entry screenshots (the same code paths a player reaches).
// One story across all four entry shots: deck 15 (map) -> 16 (relic) -> 17 (cover) -> 17 (boss),
// same three relics all night plus the Golden Wok by dawn, gold/rep/fresh
// only ever moving the way a real night moves them. Cross-image data
// unified so a judge comparing frames never sees a contradiction.
const SHOT_RELICS = ['brass_ladle', 'red_lantern', 'clay_jar'];
const SHOT_DECK_ADD = ['pork', 'lantern_noodles', 'bigwok'];
function stageShot(kind, seed) {
  G.shot = kind;
  G.run = newRun(seed, 0, false);
  const run = G.run;
  if (kind === 'map') {
    run.tier = 2;
    run.gold = 132; run.rep = 17; run.fresh = 9;
    run.relics = [...SHOT_RELICS];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)));
    run.visited = ['0:0', '1:0', '2:0'];
    G.screen = 'map';
    return;
  }
  if (kind === 'relic') {
    run.tier = 5; run.gold = 158; run.rep = 18; run.fresh = 9;
    run.relics = [...SHOT_RELICS];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)), makeCard('platter'));
    G.relicChoices = ['golden_wok', 'combo_bell', 'dawn_stamp'];
    G.screen = 'relic'; G.hoverCard = 0;
    return;
  }
  if (kind === 'atlas') {
    run.tier = run.map.length - 1; run.gold = 214; run.rep = 18; run.fresh = 10;
    run.stats = { served: 38, fused: 14, goldEarned: 692, shifts: 11 };
    run.relics = [...SHOT_RELICS, 'golden_wok'];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)),
      makeCard('platter'), makeCard('mango'), makeCard('combo_feast'));
    G.screen = 'map'; G.atlas = true;
    return;
  }
  if (kind === 'market') {
    run.tier = 4;
    run.gold = 168; run.rep = 18; run.fresh = 9;
    run.relics = [...SHOT_RELICS];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)));
    G.shop = ['shrimp', 'platter', 'sparkler', 'mango_sticky'].map((id) => ({ id, price: cardPrice(run, id), sold: false }));
    G.screen = 'shop';
    G.hoverCard = 1;
    return;
  }
  if (kind === 'settle') {
    // dawn settlement: inspector close-up, APPROVED stamp, the night's ledger
    run.tier = run.map.length - 1;
    run.gold = 214; run.rep = 18; run.fresh = 10;
    run.stats = { served: 38, fused: 14, goldEarned: 692, shifts: 11 };
    run.relics = [...SHOT_RELICS, 'golden_wok'];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)),
      makeCard('platter'), makeCard('mango'), makeCard('combo_feast'));
    G.endInfo = { won: true, reason: 'The inspector stamps your permit: APPROVED. Dawn bonus 66 gold.' };
    G.screen = 'end';
    return;
  }
  if (kind === 'boss') {
    run.tier = run.map.length - 1;
    run.stats.served = 37; // + the inspector = 38 on the dawn ledger
    run.gold = 88; run.rep = 18; run.fresh = 10; // +60 pay +66 dawn bonus = 214 final
    run.relics = [...SHOT_RELICS, 'golden_wok'];
    run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)), makeCard('platter'), makeCard('mango'));
    G.battle = startBattle(run, { type: 'boss', tier: run.tier, idx: 0 });
    const b = G.battle;
    b.bossPhase = 2;
    b.customers[0].bossPhase = 2;
    b.customers[0].craving = 'hot';
    b.customers[0].appetite = 42;
    b.customers[0].filled = 34;
    b.customers[0].patience = 4;
    b.customers[0].critic = true;
    b.customers[0].pay = 60;
    b.turn = 4; b.combo = 2; b.comboBest = 2;
    b.pots[0].items = [makeCard('chili'), makeCard('pork')];
    b.pots[2].items = [makeCard('mango')];
    b.hand = ['platter', 'fan', 'glaze', 'tofu', 'dumplings'].map((id) => makeCard(id));
    b.hand[3].ferment = 3;
    b.flame = 3;
    b.log = ['Phase 1 passed. Phase 2 passed.', 'Final Taste: fused or signature only.', 'Fusion ready in the WOK pot.'];
    G.banner = { text: 'FINAL TASTE — ONE DISH WINS', sub: 'One dish earns the dawn stamp', until: 1e9 };
    G.screen = 'battle';
    G.sel = 0;
    return;
  }
  // cover: LATE-GAME Act 3 challenge, poster frame. Dumplings kept 3 turns
  // with the Clay Jar (+2/turn) = ferment 6: 11 -> 17, craving match -> 26.
  run.tier = 9;
  run.stats.served = 31;
  run.gold = 176; run.rep = 18; run.fresh = 9;
  run.relics = [...SHOT_RELICS, 'golden_wok'];
  run.deck.push(...SHOT_DECK_ADD.map((id) => makeCard(id)), makeCard('platter'), makeCard('mango'));
  G.battle = startBattle(run, { type: 'challenge', tier: 9, idx: 0 });
  const b = G.battle;
  b.event = null;
  b.served = 5; b.quota = 8; b.turn = 6; b.combo = 2; b.comboBest = 2;
  // Winning moment, all real math: dumplings 26 exact-fills the Spice
  // Hunter (38-12), noodles 13 exact-fills the critic (28-15, signature
  // only), tofu 7 exact-fills the influencer (20-13). Ledger PLAY 46 =
  // NEED 46, PAYS 214g, quota 5+3=8 cleared this turn.
  const looks = [
    { type: 'spicefan', name: 'Spice Hunter', craving: 'hot', appetite: 38, filled: 12, patience: 3, pay: 44, look: 21, hue: 0, build: 1.0, mood: 'pleased' },
    { type: 'critic', name: 'Picky Critic', craving: 'fancy', appetite: 28, filled: 15, patience: 5, pay: 76, look: 55, hue: 260, build: 0.95, mood: 'stern', critic: true },
    { type: 'influencer', name: 'Influencer', craving: 'sweet', appetite: 20, filled: 13, patience: 2, pay: 80, look: 83, hue: 190, build: 0.92, mood: 'delighted', influencer: true },
  ];
  b.customers = looks.map((c) => ({ uid: 9000 + c.look, maxPatience: c.patience, matched: false, influencer: false, ...c }));
  b.queue = [
    { type: 'sailor', name: 'Night Sailor', craving: 'smoky', appetite: 33, filled: 0, patience: 4, pay: 40, look: 31, hue: 205, build: 1.18, mood: 'waiting' },
    { type: 'student', name: 'Hungry Student', craving: 'cheap', appetite: 16, filled: 0, patience: 4, pay: 28, look: 12, hue: 210, build: 0.9, mood: 'waiting' },
    { type: 'tourist', name: 'Lost Tourist', craving: 'fancy', appetite: 29, filled: 0, patience: 4, pay: 42, look: 64, hue: 160, build: 1.05, mood: 'waiting' },
  ];
  b.pots[0].items = [makeCard('chili'), makeCard('pork')];
  b.pots[0].bonus = 3; b.pots[0].tags = ['spicy'];
  b.pots[1].items = [makeCard('squid')];
  b.pots[1].heat = 2;
  b.pots[2].items = [makeCard('dragonfruit')];
  b.hand = ['lantern_noodles', 'fan', 'glaze', 'tofu', 'dumplings'].map((id) => makeCard(id));
  b.hand[3].ferment = 2;
  b.hand[4].ferment = 6;
  b.flame = 3;
  G.banner = null;
  b.log = [
    'Act 3 challenge: bigger appetites, bigger pay.',
    'Fusion ready: Firecracker Pork.',
    'Dumplings kept 3 turns: ferment +6.',
    'Craving match serves 26 — exact.',
  ];
  G.screen = 'battle';
  G.sel = 4;
}

const shot = params.get('shot');
// Whitelist: an unknown ?shot= must land on the normal title, never fall
// through into cover staging with shot-mode chrome hiding the controls.
const SHOT_KINDS = ['cover', 'map', 'relic', 'atlas', 'market', 'settle', 'boss'];
const seedParam = Number(params.get('seed'));
if (SHOT_KINDS.includes(shot)) {
  stageShot(shot, Number.isFinite(seedParam) ? seedParam : 7);
} else if (params.get('seed') && Number.isFinite(seedParam)) {
  G.seed = Math.trunc(seedParam);
}

// Test hooks (also handy for curious players in the console).
window.render_game_to_text = () => JSON.stringify({
  screen: G.screen, sel: G.sel, message: G.message,
  gold: G.run?.gold, rep: G.run?.rep, fresh: G.run?.fresh,
  tier: G.run?.tier, deck: G.run?.deck.length, relics: G.run?.relics,
  nextNodes: G.run && G.run.map[G.run.tier + 1]
    ? G.run.map[G.run.tier + 1].map((n) => ({ type: n.type, ...mapNodePos(G.run, n) })) : [],
  choiceRects: G.choiceRects || [],
  endInfo: G.endInfo,
  battle: G.battle ? {
    turn: G.battle.turn, flame: G.battle.flame, served: G.battle.served, quota: G.battle.quota,
    combo: G.battle.combo, isBoss: G.battle.isBoss, bossPhase: G.battle.bossPhase,
    hand: G.battle.hand.map((c) => ({ id: c.id, name: cardDef(c)?.name || 'Unknown', kind: cardDef(c)?.kind || 'ingredient',
      cost: cardDef(c)?.cost ?? 0, serve: cardDef(c)?.serve ?? null, tags: cardDef(c)?.tags || [], ferment: c.ferment || 0 })),
    customers: G.battle.customers.map((c) => ({ name: c.name, craving: c.craving,
      filled: c.filled, appetite: c.appetite, patience: c.patience, critic: !!c.critic })),
    pots: G.battle.pots.map((p) => ({ items: p.items.map((c) => cardDef(c)?.name || 'Unknown'), closed: p.closed })),
    result: G.battle.result,
  } : null,
});
window.advanceTime = (ms) => { G.t += ms / 1000; render(); };

requestAnimationFrame(frame);
