// Rendering: title, one-night route map, the serving battle (queueing
// customers with intents, three lane pots, a fanned hand), market/reward
// choices and the dawn-inspection boss. Layout rects are exported so main.js
// hit-tests exactly what is drawn.

import { CARDS, CARD_IDS, RELICS, RELIC_IDS, CUSTOMERS, EVENTS, FUSION_RECIPES, ACTS, CONTENT_COUNTS, LANES, TAGS, RARITY, NODE_TYPES, BOSS_PHASES } from './data.js';
import { cardDef, serveValue, cardCost, fusionPreview, legalTargets, stallLevel, hasRelic } from './logic.js';
import { rr, circle, ellipse, drawBackground, drawNeonSign, drawPerson, drawPot, drawLantern, drawStool, shade, drawSteam } from './art.js';
import { drawIcon } from './icons.js';

export const W = 1280;
export const H = 720;
const FONT = '"Trebuchet MS", Verdana, sans-serif';

export const KIND_COLORS = {
  ingredient: '#3f7a4d', fire: '#a84a2a', seasoning: '#7a5aa8',
  signature: '#a86a1e', equipment: '#2e6a86',
};
const KIND_LABEL = {
  ingredient: 'INGREDIENT', fire: 'FIRE', seasoning: 'SEASONING',
  signature: 'SIGNATURE', equipment: 'EQUIPMENT',
};

export const TITLE_LINE = 'THREE LANTERNS: Ferment, Fuse, Serve';
export const QUANTITY_LABEL = `${CONTENT_COUNTS.cards} CARDS · ${CONTENT_COUNTS.relics} RELICS · ${CONTENT_COUNTS.customers} CUSTOMERS · ${CONTENT_COUNTS.events} EVENTS · ${CONTENT_COUNTS.stops} STOPS · ${CONTENT_COUNTS.acts} ACTS (v2)`;
// In-run quantity proof follows the actual route: a quick night is
// 8 stops / 2 acts, never the full-night 12 / 3 printed on the title.
export function quantityLabelFor(run) {
  const stops = Array.isArray(run?.map) && run.map.length ? run.map.length : CONTENT_COUNTS.stops;
  const acts = Math.max(1, Math.ceil(stops / 4));
  return `${CONTENT_COUNTS.cards} CARDS · ${CONTENT_COUNTS.relics} RELICS · ${CONTENT_COUNTS.customers} CUSTOMERS · ${CONTENT_COUNTS.events} EVENTS · ${stops} STOPS · ${acts} ACTS (v2)`;
}
export function runStops(run) {
  return Array.isArray(run?.map) && run.map.length ? run.map.length : CONTENT_COUNTS.stops;
}
// Focal discipline: reds are muted terracotta everywhere except the one
// bright banner / stamp, so a thumbnail has exactly one loud element.
export const MUTED_RED = '#b85c4a';
export const MUTED_RED_SOFT = '#c47a68';
// The combo lanterns hang on a real string above the three stations.
export const COMBO_LANTERN_XS = [480, 640, 800];
export const BANNER_Y = 190; // banner bottom (232) stays above customer heads

// Card text geometry: the name column starts clear of the cost orb and the
// kind/rarity line is fitted inside the card, so no label is ever clipped
// or pressed under a badge at any card size (hand, shop, deck overlay).
export function cardTextLayout(w) {
  w = Number.isFinite(w) ? Math.max(40, Math.min(400, w)) : 124; // forged card width never NaNs the text geometry
  const scale = w / 124;
  const orbRight = 33 * scale; // cost orb centre 17 + radius 14.5 + margin
  return {
    scale, orbRight,
    nameCx: (orbRight + w - 5 * scale) / 2,
    nameMaxW: w - 5 * scale - orbRight,
    kindMaxW: w - 16 * scale,
  };
}
export function fitFontSize(ctx, str, maxW, size, weight = 700) {
  let s = Number.isFinite(size) ? Math.max(7, size) : 12; // forged size/maxW never NaNs the font
  if (!Number.isFinite(maxW) || maxW <= 0) return s;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(str).width > maxW && s > 7) {
    s -= 0.5;
    ctx.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}
// Map rooms read by silhouette first: one shape per room type.
export const NODE_SHAPES = {
  open: 'circle', stall: 'circle', challenge: 'diamond', market: 'square',
  shelter: 'arch', regular: 'hexagon', boss: 'starburst',
};
export function nodeShape(node) { return Object.hasOwn(NODE_SHAPES, node?.type) ? NODE_SHAPES[node.type] : 'circle'; } // '__proto__' type is not a shape
export function nodeShapePath(ctx, shape, x, y, r) {
  ctx.beginPath();
  if (shape === 'diamond') {
    ctx.moveTo(x, y - r * 1.12); ctx.lineTo(x + r * 0.92, y);
    ctx.lineTo(x, y + r * 1.12); ctx.lineTo(x - r * 0.92, y); ctx.closePath();
  } else if (shape === 'square') {
    const q = r * 0.88, c = r * 0.30;
    ctx.moveTo(x - q + c, y - q); ctx.lineTo(x + q - c, y - q);
    ctx.quadraticCurveTo(x + q, y - q, x + q, y - q + c);
    ctx.lineTo(x + q, y + q - c); ctx.quadraticCurveTo(x + q, y + q, x + q - c, y + q);
    ctx.lineTo(x - q + c, y + q); ctx.quadraticCurveTo(x - q, y + q, x - q, y + q - c);
    ctx.lineTo(x - q, y - q + c); ctx.quadraticCurveTo(x - q, y - q, x - q + c, y - q);
    ctx.closePath();
  } else if (shape === 'arch') { // shelter roofline
    ctx.moveTo(x - r * 0.92, y + r * 0.92); ctx.lineTo(x - r * 0.92, y - r * 0.18);
    ctx.quadraticCurveTo(x - r * 0.92, y - r * 1.05, x, y - r * 1.05);
    ctx.quadraticCurveTo(x + r * 0.92, y - r * 1.05, x + r * 0.92, y - r * 0.18);
    ctx.lineTo(x + r * 0.92, y + r * 0.92); ctx.closePath();
  } else if (shape === 'hexagon' || shape === 'starburst') {
    const n = shape === 'hexagon' ? 6 : 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const rad = shape === 'starburst' && i % 2 ? r * 0.82 : r * 1.08;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}
// Everything the dawn ledger proves, derived from the real run state.
export function settlementSummary(run) {
  const deck = (Array.isArray(run?.deck) ? run.deck : []).filter((c) => cardDef(c));
  const frac = (v, m) => (Number.isFinite(v) && Number.isFinite(m) && m > 0 ? Math.max(0, Math.min(1, v / m)) : 0);
  const rating = Math.max(1, Math.min(5,
    Math.round((frac(run?.rep, run?.maxRep) + frac(run?.fresh, run?.maxFresh)) / 2 * 5)));
  const servedCards = deck.filter((c) => cardDef(c).serve != null);
  const best = servedCards.reduce((a, c) =>
    (!a || serveValue(c) > serveValue(a) ? c : a), null);
  const comp = {};
  for (const c of deck) comp[cardDef(c).kind] = (comp[cardDef(c).kind] || 0) + 1;
  const deckComp = ['ingredient', 'signature', 'fire', 'seasoning', 'equipment']
    .filter((k) => comp[k]).map((k) => `${comp[k]} ${KIND_LABEL[k].toLowerCase()}`).join(' · ');
  return {
    rating,
    ratingReason: `Reputation ${run?.rep ?? 0}/${run?.maxRep ?? 0} · Freshness ${run?.fresh ?? 0}/${run?.maxFresh ?? 0}`,
    bestDish: best ? `${cardDef(best).name} · SERVE ${serveValue(best)}` : 'no dish served',
    deckComp,
    review: rating >= 5 ? '\u201cBest stall on the street.\u201d — Picky Critic'
      : rating >= 4 ? '\u201cWorth queueing for at dawn.\u201d — Lost Tourist'
      : rating >= 3 ? '\u201cHot, fast, a little chaotic.\u201d — Night Driver'
      : '\u201cThe lanterns stayed lit. Barely.\u201d — Market Auntie',
    bossPhases: BOSS_PHASES.map((ph) => ph.name.replace(/^Phase \d+ · /, '')),
  };
}

// ---------------------------------------------------------------- layout
export function customerPos(battle, i) {
  // Customers are the subject: head-to-waist alone is ~30% of frame height,
  // fully visible above the pots; the banner never cuts across a face.
  if (battle?.isBoss) return { x: 500, y: 406, s: 1.95 }; // forged battle never crashes layout
  const xs = [320, 640, 960];
  return { x: xs[i] || 640, y: 394, s: 1.84 }; // customers own the frame; heads still clear the banner
}
export function potRect(i) {
  const xs = [320, 640, 960];
  const cx = xs[i] ?? 640; // forged lane index lands on the middle pot, never NaN
  return { x: cx - 128, y: 442, w: 256, h: 64, cx };
}
// Hit geometry is exported with the drawing geometry: the pot core is
// the visible bowl/counter area a player naturally clicks to cook or
// reclaim, and it wins over the customer body behind it.
export function potHitRect(i) {
  const r = potRect(i);
  return { x: r.cx - 116, y: 424, w: 232, h: 92, cx: r.cx };
}
export function customerHitRect(battle, i) {
  const pos = customerPos(battle, i);
  return { x: pos.x - 86, y: pos.y - 130, w: 172, h: 176 };
}
export function intentHitRect(battle, i) {
  if (battle?.isBoss) return { x: 808, y: 210, w: 300, h: 76 };
  const pos = customerPos(battle, i);
  return { x: pos.x - 126, y: 96, w: 252, h: 89 };
}
// Each full pot gets its own fusion-preview slot: Wok and Grill stack
// on the left, Dessert mirrors on the right; previews never paint over
// each other and clicking one acts on its pot.
export function fusionPreviewRect(i) {
  return i === 2 ? { x: 776, y: 282, w: 252, h: 84 }
    : { x: 12, y: i === 1 ? 374 : 282, w: 252, h: 84 };
}
export function handRects(n) {
  n = Number.isFinite(n) ? Math.min(60, Math.max(0, Math.trunc(n))) : 0; // a forged fat hand cannot OOM the layout
  const w = 146, h = 190;
  // A fat hand fans tighter inside the space left of END TURN: the
  // rightmost card must never paint over (or be clicked through) the
  // button, however many draw effects stacked up.
  const rightEdge = n <= 5 ? W - 36 : END_TURN_RECT.x - 20;
  const gap = n <= 5 ? 154 : Math.max(34, Math.min(154, (rightEdge - 36 - w) / (n - 1)));
  const total = n ? gap * (n - 1) + w : 0;
  const x0 = n <= 5 ? (W - total) / 2 : 36 + Math.max(0, (rightEdge - 36 - total) / 2);
  const rects = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    rects.push({ x: x0 + i * gap, y: H - h - 8 + Math.abs(f) * 6, w, h, rot: f * 0.045 });
  }
  return rects;
}
// Deck overlay always fits the frame, however fat the menu grows:
// cards shrink in steps instead of rows spilling past the bottom edge.
export function deckOverlayLayout(count) {
  count = Number.isFinite(count) ? Math.max(0, Math.min(520, Math.trunc(count))) : 0; // forged deck size cannot spill rows past the frame
  const cols = Math.min(40, Math.max(count > 80 ? 16 : count > 40 ? 10 : Math.min(8, Math.max(4, Math.ceil(Math.sqrt(count * 1.6)))), Math.ceil(count / 13))); // rows capped so any deck fits
  const rows = Math.max(1, Math.ceil(count / cols));
  const gap = rows <= 3 ? 14 : 9;
  // Fit between the title (108) and the relic strip (H - 92), always.
  const availH = H - 92 - 108;
  const h = Math.max(24, Math.min(164, Math.floor((availH - (rows - 1) * gap) / rows)));
  let w = Math.round(h * 0.72);
  if (cols * (w + gap) > W - 40) w = Math.floor((W - 40) / cols) - gap;
  const x0 = (W - cols * (w + gap)) / 2;
  const y0 = 108 + Math.max(0, (availH - (rows * (h + gap) - gap)) / 2);
  return { cols, rows, w, h, gap, x0, y0, bottom: y0 + rows * (h + gap) - gap };
}
export const END_TURN_RECT = { x: 1108, y: 552, w: 152, h: 64 };
export const PAUSE_RECT = { x: 1188, y: 7, w: 38, h: 34 };
export const MUTE_RECT = { x: 1142, y: 7, w: 38, h: 34 };

// ---------------------------------------------------------------- helpers
export function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
export function wrapText(ctx, str, x, y, maxW, lineH, size, color, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, weight));
  return lines.length;
}
export function panel(ctx, x, y, w, h, fill = 'rgba(22,17,42,0.88)', border = 'rgba(255,190,120,0.4)') {
  // One elevation, stated once: a soft offset shadow (never a hard slab),
  // a hairline border for structure, and a top inner highlight so nested
  // surfaces read concentric instead of stacked boxes.
  ctx.save();
  ctx.shadowColor = 'rgba(5,3,14,0.52)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = border; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,224,0.14)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 1.4); ctx.lineTo(x + w - 14, y + 1.4); ctx.stroke();
}
export function drawButton(ctx, r, label, opts = {}) {
  const { hover, disabled, primary, sub, quiet } = opts;
  const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  if (disabled) { grad.addColorStop(0, '#4a4458'); grad.addColorStop(1, '#353040'); }
  else if (quiet) { // desaturated: never competes with the one bright focal
    grad.addColorStop(0, hover ? '#9a6a44' : '#7d5636'); grad.addColorStop(1, hover ? '#7d4f2e' : '#5f3f28');
  }
  else if (primary) { grad.addColorStop(0, hover ? '#ffb347' : '#f59a3c'); grad.addColorStop(1, hover ? '#f07830' : '#d96a24'); }
  else { grad.addColorStop(0, hover ? '#4a3f78' : '#3a3162'); grad.addColorStop(1, hover ? '#372c5e' : '#2a2249'); }
  ctx.fillStyle = 'rgba(5,3,14,0.5)';
  rr(ctx, r.x, r.y + 4, r.w, r.h, 12); ctx.fill();
  ctx.fillStyle = grad;
  rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,220,170,0.75)';
  ctx.lineWidth = 1.8;
  rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 9 : 0), opts.size || 17,
    disabled ? '#9a94ac' : (primary ? '#fff7e8' : '#f2e9ff'));
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 14, 12, disabled ? '#7d7792' : 'rgba(255,240,220,0.85)', 'center', 600);
}
function chip(ctx, x, y, label, color) {
  ctx.font = `700 10.5px ${FONT}`;
  const w = ctx.measureText(label).width + 13;
  ctx.fillStyle = color;
  rr(ctx, x, y, w, 17, 8.5); ctx.fill();
  text(ctx, label, x + w / 2, y + 9, 10.5, '#1d1428');
  return w;
}

// The ledger DP is exact but exponential in hand size: a 10-card hand at
// 8 Flame took ~64ms, and drawBattle asks every frame. Memoize on every
// input the math reads, so a static board costs one signature string.
let ledgerCache = { key: null, value: null };
function ledgerKey(run, battle) {
  const card = (c) => c && typeof c === 'object'
    ? `${c.id}${c.up ? '+' : ''}:${c.ferment || 0}:${c.dishServe || ''}:${Array.isArray(c.dishTags) ? c.dishTags.join('.') : ''}` : '?';
  const cust = (c) => c && typeof c === 'object'
    ? `${c.appetite}/${c.filled}/${c.craving}/${c.critic ? 1 : 0}/${c.matched ? 1 : 0}/${c.pay}` : '?';
  const pot = (p) => p && typeof p === 'object'
    ? `${(Array.isArray(p.items) ? p.items : []).map(card).join(',')}:${p.heat || 0}:${p.bonus || 0}:${Array.isArray(p.tags) ? p.tags.join('.') : ''}:${p.closed ? 1 : 0}` : '?';
  return [
    battle?.flame, battle?.combo, battle?.isBoss ? 1 : 0, battle?.event?.id || '',
    battle?.served, battle?.quota, battle?.servedThisTurn,
    Object.keys(battle?.powers || {}).filter((k) => battle.powers[k]).sort().join(','), // only installed powers change the math
    Array.isArray(run?.relics) ? run.relics.join(',') : '',
    (Array.isArray(battle?.hand) ? battle.hand : []).map(card).join('|'),
    (Array.isArray(battle?.customers) ? battle.customers : []).map(cust).join('|'),
    (Array.isArray(battle?.queue) ? battle.queue.slice(0, 4) : []).map(cust).join('|'),
    (Array.isArray(battle?.pots) ? battle.pots : []).map(pot).join('|'),
  ].join('#');
}
export function turnLedger(run, battle) {
  const key = ledgerKey(run, battle);
  if (ledgerCache.key === key) return ledgerCache.value;
  const value = computeTurnLedger(run, battle);
  ledgerCache = { key, value };
  return value;
}
function computeTurnLedger(run, battle) {
  // Decision math, actually playable with this turn and bounded by the shift itself: only the customers still
  // needed for quota can pay this turn, queue customers only enter after
  // a satisfaction ahead of them, and a combo burst really refunds Flame
  // mid-sequence. Drawn cards are unknown, so this stays a floor the
  // player can trust rather than a promise about the top of the deck.
  const hand = Array.isArray(battle?.hand) ? battle.hand : [];
  const handTotal = hand.reduce((a, c) => a + (cardDef(c)?.serve != null ? serveValue(c) : 0), 0);
  const combo0 = Number.isFinite(battle?.combo) ? Math.max(0, Math.trunc(battle.combo)) : 0;
  const comboGain = battle?.event?.id === 'combo_rush' ? 2 : 1;
  const burstFlame = 1 + (battle?.powers?.dawn_bell ? 1 : 0);
  const FLAME_GAIN = { fan: 1, bellows: 2, charcoal: 2, blueflame: 3, sparkler: 1 };
  let budget = Number.isFinite(battle?.flame) ? Math.max(0, Math.trunc(battle.flame)) : 0;
  let comboAfterGain = combo0;
  const gainCards = hand.filter((c) => Object.hasOwn(FLAME_GAIN, c?.id)) // inherited ids gain no Flame
    .map((c) => ({ id: c.id, cost: cardCost(c), gain: FLAME_GAIN[c.id] }))
    .sort((a, b) => a.cost - b.cost);
  for (const g of gainCards) {
    if (budget < g.cost) break; // cannot start the chain, later cards cost no less
    budget += g.gain - g.cost;
    if (g.id === 'sparkler') {
      const before = comboAfterGain;
      comboAfterGain += 1;
      if (Math.floor(comboAfterGain / 3) > Math.floor(before / 3)) budget += burstFlame;
    }
  }
  const customers = (Array.isArray(battle?.customers) ? battle.customers : [])
    .filter((c) => c && typeof c === 'object').slice(0, 3);
  const queueAll = (Array.isArray(battle?.queue) ? battle.queue : [])
    .filter((c) => c && typeof c === 'object'
      && Number.isFinite(c.appetite) && Number.isFinite(c.pay) && typeof c.craving === 'string');
  const remaining = battle?.isBoss ? 1
    : Math.max(0, Math.trunc((Number.isFinite(battle?.quota) ? battle.quota : 5)
      - (Number.isFinite(battle?.served) ? battle.served : 0)));
  const needOf = (c) => Math.max(0,
    (Number.isFinite(c?.appetite) ? c.appetite : 0) - (Number.isFinite(c?.filled) ? c.filled : 0));
  // NEED is the cheapest honest route to quota: the smallest remaining
  // needs among the counter plus the queue customers who could actually
  // step up before the shift ends (queue j needs j+1 satisfactions first).
  const needPool = [...customers.map(needOf), ...queueAll.slice(0, Math.max(0, remaining - 1)).map(needOf)]
    .sort((a, b) => a - b);
  // With fewer customers left than stand at the counter, NEED is the
  // cheapest route to quota; otherwise it is the counter in front of you.
  const need = !remaining ? 0
    : remaining < customers.length ? needPool.slice(0, remaining).reduce((a, b) => a + b, 0)
    : customers.reduce((a, c) => a + needOf(c), 0);
  // Candidates for assignment: counter + first queue customers who could
  // step up this turn, capped so the DP stays frame-cheap.
  const queueCandidates = battle?.isBoss ? [] : queueAll.slice(0, Math.min(3, Math.max(0, remaining - 1)));
  const candidates = [
    ...customers.map((c) => ({ cust: c, queueIdx: -1 })),
    ...queueCandidates.map((c, i) => ({ cust: c, queueIdx: i })),
  ];
  const needs = candidates.map(({ cust }) => needOf(cust));
  const TAG_RELICS = { spicy: 'chili_string', sweet: 'sugar_jar', hot: 'spice_pouch', smoky: 'smoke_hook', fresh: 'fresh_basket', fancy: 'fancy_ribbon', cheap: 'cheap_ledger' };
  const dealtTo = (c, cust) => {
    const def = cardDef(c);
    const base = serveValue(c);
    const isDish = c.id === '__dish' || def.kind === 'signature';
    if (cust.critic && !isDish) return null; // refused: deals nothing here
    let dealt = base;
    if (c.id === 'combo_feast') dealt += Math.min(12, combo0 * 4);
    if (battle.isBoss && hasRelic(run, 'dawn_stamp')) dealt += 4;
    if (battle.isBoss && isDish && hasRelic(run, 'dawn_lantern')) dealt += 3;
    if (def.kind === 'signature' && hasRelic(run, 'jade_spoon')) dealt += 3;
    if (def.kind === 'signature' && battle.powers?.menu_board) dealt += 3;
    const matched = (def.tags || []).includes(cust.craving);
    if (matched) dealt += Math.ceil(base * 0.5);
    for (const tg of def.tags || []) if (Object.hasOwn(TAG_RELICS, tg) && hasRelic(run, TAG_RELICS[tg])) dealt += 3;
    return { dealt, matched };
  };
  const serveCards = hand.filter((c) => cardDef(c)?.serve != null);
  // Combo-burst budget: matched serves played cheapest-first really do
  // refund Flame when the third lantern lights, so a second matched
  // serve after the burst is playable even at 1 starting Flame. Only
  // bursts reachable in that sequence are added — never a free lunch.
  {
    const matchedCosts = serveCards
      .filter((c) => candidates.some(({ cust }) => dealtTo(c, cust)?.matched))
      .map((c) => cardCost(c)).sort((a, b) => a - b);
    let spent = 0, combo = comboAfterGain, idx = 0;
    while (idx < matchedCosts.length) {
      const toBurst = (3 - (combo % 3)) % 3 || 3;
      const matchesNeeded = Math.ceil(toBurst / comboGain);
      if (idx + matchesNeeded > matchedCosts.length) break;
      const costToBurst = matchedCosts.slice(idx, idx + matchesNeeded).reduce((a, b) => a + b, 0);
      if (spent + costToBurst > budget) break; // cannot reach the burst in sequence
      spent += costToBurst;
      idx += matchesNeeded;
      combo += matchesNeeded * comboGain;
      budget += burstFlame;
    }
  }
  const payFor = (cust, matched) => {
    if (battle.isBoss) return 0; // a passed phase is a stamp, not a sale
    let tip = matched ? Math.ceil(Math.max(0, Number.isFinite(cust.pay) ? cust.pay : 0) * 0.3) : 0;
    if (hasRelic(run, 'gold_chopsticks')) tip = Math.ceil(tip * 1.5);
    let pay = Math.max(0, Number.isFinite(cust.pay) ? cust.pay : 0) + tip
      + (battle.powers?.neonsign ? 3 : 0) + (hasRelic(run, 'tip_jar') ? 4 : 0);
    if (battle.event && battle.event.id === 'influencer') pay *= 2;
    return pay;
  };
  let playable = 0, pays = 0;
  if (!candidates.length || !remaining) {
    playable = 0;
  } else {
    // Exact assignment DP for normal hands, pruned incrementally for fat
    // ones: the state cap is enforced while expanding, so a 15-card
    // varied hand can never freeze a frame building the next Map.
    const C = candidates.length;
    const prune = (map) => {
      if (map.size <= 3000) return map;
      // Score what the ledger reports: fill toward quota, satisfactions,
      // the gold those satisfactions actually pay (a rich customer kept
      // beats a poor one dropped), matched tips, and Flame efficiency.
      const scored = [...map.entries()].map(([k, st]) => {
        let gold = 0, matchedBits = 0;
        for (let i = 0; i < C; i++) {
          if (st.matched & (1 << i)) matchedBits++;
          if (needs[i] > 0 && st.fill[i] >= needs[i]) {
            gold += payFor(candidates[i].cust, !!(st.matched & (1 << i)));
          }
        }
        return [st.sum + st.sat * 60 + gold / 3 + matchedBits * 8 - st.cost * 2, k, st];
      }).sort((a, b) => b[0] - a[0]).slice(0, 1500);
      return new Map(scored.map(([, k, st]) => [k, st]));
    };
    // Strongest cards first: if pruning ever bites, it keeps the states
    // built from the plays that matter. Options are dealt once per card,
    // not once per sort comparison.
    const orderedCards = serveCards
      .map((c) => ({ c, cost: cardCost(c), options: candidates.map(({ cust }) => dealtTo(c, cust)) }))
      .sort((a, b) => Math.max(...b.options.map((o) => o?.dealt || 0))
        - Math.max(...a.options.map((o) => o?.dealt || 0)));
    // Dominance: two states with the same fill and matched set differ only
    // in cost, and the dearer one can never lead anywhere the cheaper one
    // cannot — so the key drops cost and keeps the minimum. Exact, and it
    // collapses the fat-hand state space that used to hitch a frame.
    // Packed numeric keys (fill slots base-128, matched bits on top) let
    // an expansion probe the Map without copying the fill array or
    // building a string; the copy only happens for a state that is kept.
    // Forged appetites past the packing range fall back to string keys.
    const packable = C <= 6 && needs.every((n) => n < 128);
    const slot = needs.map((_, i) => 128 ** i * 64);
    const keyOf = (fill, matched) => packable
      ? matched + fill.reduce((a, f, i) => a + f * slot[i], 0)
      : `${fill.join(',')}|${matched}`;
    let states = new Map([[keyOf(Array(C).fill(0), 0),
      { cost: 0, fill: Array(C).fill(0), matched: 0, sat: 0, sum: 0 }]]);
    for (const { cost, options } of orderedCards) {
      let next = new Map(states);
      for (const [stKey, st] of states) {
        if (st.cost + cost > budget || st.sat >= remaining) continue;
        for (let i = 0; i < C; i++) {
          const opt = options[i];
          if (!opt || needs[i] <= 0 || st.fill[i] >= needs[i]) continue;
          const newFill = Math.min(needs[i], st.fill[i] + opt.dealt);
          const matched = st.matched | (opt.matched ? 1 << i : 0);
          const key = packable
            ? stKey + (newFill - st.fill[i]) * slot[i] + (matched - st.matched)
            : null;
          const prev = packable ? next.get(key) : undefined;
          if (packable && prev && st.cost + cost >= prev.cost) continue;
          const fill = [...st.fill];
          fill[i] = newFill;
          const sat = st.sat + (newFill >= needs[i] ? 1 : 0);
          const sum = st.sum + (newFill - st.fill[i]);
          if (packable) {
            next.set(key, { cost: st.cost + cost, fill, matched, sat, sum });
          } else {
            const sKey = keyOf(fill, matched);
            const old = next.get(sKey);
            if (!old || st.cost + cost < old.cost) {
              next.set(sKey, { cost: st.cost + cost, fill, matched, sat, sum });
            }
          }
        }
        if (next.size > 7000) next = prune(next);
      }
      states = prune(next);
    }
    for (const st of states.values()) {
      const satisfied = candidates.map((_, i) => needs[i] > 0 && st.fill[i] >= needs[i]);
      const satTotal = st.sat;
      if (satTotal > remaining) continue;
      // Queue unlock honesty: serving queue j requires j+1 satisfactions
      // ahead of it, and the first of those must be a counter customer.
      let valid = true;
      candidates.forEach(({ queueIdx }, i) => {
        if (queueIdx < 0 || st.fill[i] <= 0) return;
        const satCurrent = satisfied.slice(0, customers.length).filter(Boolean).length;
        if (satCurrent < 1 || satTotal < queueIdx + 1 + (satisfied[i] ? 1 : 0)) valid = false;
      });
      if (!valid) continue;
      playable = Math.max(playable, Math.min(need, st.sum));
      let gold = 0;
      candidates.forEach(({ cust }, i) => {
        if (satisfied[i]) gold += payFor(cust, !!(cust.matched || (st.matched & (1 << i))));
      });
      pays = Math.max(pays, gold);
    }
  }
  const canCook = (Number.isFinite(battle?.flame) && battle.flame >= 1) || hand.some((c) => c?.id === 'woktoss');
  const fusion = Math.max(0, ...(Array.isArray(battle?.pots) ? battle.pots : []).map((pot, i) => {
    if (pot?.closed) return 0; // rain/typhoon lane: cookPot refuses, so FUSE must not promise it
    const prev = fusionPreview(run, battle, i);
    return prev && canCook ? prev.serve : 0;
  }));
  const best = Math.max(playable, fusion);
  return { handTotal, playable, fusion, best, budget, need, pays, short: Math.max(0, need - playable) };
}
export function synergyLabel(run, inst) {
  const def = cardDef(inst);
  if (!def) return 'MENU CARD';
  const deckDefs = (run?.deck || []).map((c) => cardDef(c)).filter(Boolean);
  for (const tag of def.tags || []) {
    const n = deckDefs.filter((d) => (d.tags || []).includes(tag)).length;
    if (n >= 2 && Object.hasOwn(TAGS, tag)) return `SYNERGY ${TAGS[tag].label} x${n}`;
  }
  if (def.lane && def.lane !== 'any') {
    const lane = LANES.find((l) => l.id === def.lane);
    const n = deckDefs.filter((d) => d.lane === def.lane).length;
    return `${lane.name} LANE x${n}`;
  }
  const kindN = deckDefs.filter((d) => d.kind === def.kind).length;
  return `${KIND_LABEL[def.kind]} x${kindN} IN DECK`;
}
export function nodeRewardLabel(node, run) {
  node = { type: node?.type, tier: Number.isFinite(node?.tier) ? Math.max(0, Math.min(11, Math.trunc(node.tier))) : 0 }; // forged tier never prints NaN or a billion-gold bonus
  // Real numbers from the rules: quota grows with depth, the shift bonus is
  // 18 + depth*4 gold, challenges serve two more for a relic.
  const quota = (run && run.quick ? 4 : 5) + Math.floor(node.tier / 4); // same formula as startBattle
  // Stall pills rotate which true number they headline (quota / bonus /
  // shift) so the route does not read as one repeated label.
  const stallLabel = [
    `SERVE ${quota} · PICK CARD`,
    `CARD + ${18 + node.tier * 4}g BONUS`,
    `SHIFT ${node.tier + 1} · SERVE ${quota}`,
  ][node.tier % 3];
  return {
    open: `SERVE ${quota} · PICK CARD`,
    stall: stallLabel,
    challenge: `SERVE ${quota + 2} · WIN RELIC`,
    market: 'BUY · REMOVE 40g',
    shelter: '+4 FRESH · +3 REP', regular: 'RELIC / 55 GOLD',
    boss: `3 PHASES · ${BOSS_PHASES.map((p) => p.appetite).join('→')}`, // boss pill proves the real phase appetites
  }[node.type] || '';
}

// ---------------------------------------------------------------- cards
// The printed rules follow the upgrade actually applied: serve +3,
// seasoning pot bonus +2, High Heat +2 more, upgraded fire draws 1.
export function upgradedCardText(def, inst) {
  let text = def?.text || '';
  if (!inst?.up) return text;
  if (def.serve != null) text = text.replace(/Serve \d+/, `Serve ${def.serve + 3}`);
  if (def.kind === 'seasoning') text = text.replace(/\+(\d+) serve/, (_, n) => `+${Number(n) + 2} serve`);
  if (inst.id === 'highheat') text = text.replace('+3 heat', '+5 heat');
  if (def.kind === 'fire') {
    text = /Draw \d+/.test(text)
      ? text.replace(/Draw (\d+)/, (_, n) => `Draw ${Number(n) + 1}`)
      : `${text.replace(/\.$/, '')}. Draw 1.`;
  }
  return text;
}
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  if (!opts || typeof opts !== 'object') opts = {}; // null opts must not crash the frame
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return; // forged geometry draws nothing
  const def = cardDef(inst) || { name: 'Unknown Dish', kind: 'ingredient', rarity: 'common', cost: 0, serve: 0, tags: [], icon: 'bowl', text: 'Not on tonight\'s menu.' }; // unknown id renders, never crashes
  const rarity = RARITY[def.rarity] || RARITY.common;
  const kindColor = KIND_COLORS[def.kind] || '#555';
  const scale = w / 124;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.lift) ctx.translate(0, -opts.lift);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.translate(-w / 2, -h / 2);
  if (opts.dim) ctx.globalAlpha = 0.55;

  // shadow + body
  ctx.fillStyle = 'rgba(4,2,12,0.55)';
  rr(ctx, 3, 6, w, h, 13 * scale); ctx.fill();
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, '#fff8ea');
  body.addColorStop(0.55, '#f7ecd4');
  body.addColorStop(1, '#eeddc0');
  ctx.fillStyle = body;
  rr(ctx, 0, 0, w, h, 13 * scale); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd93d' : rarity.border;
  ctx.lineWidth = opts.selected ? 5 : 3.6;
  rr(ctx, 1.5, 1.5, w - 3, h - 3, 12 * scale); ctx.stroke();
  if (opts.selected || opts.playable) {
    const pulse = 0.5 + 0.5 * Math.sin((opts.t || 0) * 5.2);
    ctx.strokeStyle = opts.selected ? `rgba(255,217,61,${0.34 + pulse * 0.3})` : 'rgba(94,224,138,0.42)';
    ctx.lineWidth = opts.selected ? 8 + pulse * 3 : 6;
    rr(ctx, -2, -2, w + 4, h + 4, 15 * scale); ctx.stroke();
  }

  // header band
  ctx.save();
  rr(ctx, 3, 3, w - 6, h - 6, 11 * scale); ctx.clip();
  ctx.fillStyle = kindColor;
  ctx.fillRect(0, 0, w, 40 * scale);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 0, w, 13 * scale);
  // illustration window: a food close-up, taller on big choice cards
  const artY = 43 * scale;
  const artH = Math.max(36 * scale, h * (opts.bigText ? 0.235 : 0.30)); // poster hand: art yields so 3 rule lines clear the tag chips
  const artCY = artY + artH / 2;
  const artGrad = ctx.createRadialGradient(w / 2, artCY, 6, w / 2, artCY, w * 0.62);
  artGrad.addColorStop(0, '#5a4076');
  artGrad.addColorStop(0.62, '#2b1f4d');
  artGrad.addColorStop(1, '#180f30');
  ctx.fillStyle = artGrad;
  ctx.fillRect(6 * scale, artY, w - 12 * scale, artH);
  // warm lantern light from the top corners, same source on every card
  for (const lx of [17 * scale, w - 17 * scale]) {
    const lg = ctx.createRadialGradient(lx, artY + 12 * scale, 2, lx, artY + 12 * scale, 34 * scale);
    lg.addColorStop(0, 'rgba(255,190,110,0.5)');
    lg.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = lg;
    circle(ctx, lx, artY + 12 * scale, 34 * scale); ctx.fill();
  }
  // bokeh depth behind the dish: soft out-of-focus market lights
  for (const [bx, by, br, bc] of [[0.16,0.30,13,'rgba(255,170,90,0.20)'],[0.84,0.24,16,'rgba(255,120,150,0.16)'],[0.70,0.62,10,'rgba(120,220,200,0.14)'],[0.28,0.68,9,'rgba(255,210,120,0.16)']]) {
    const bg = ctx.createRadialGradient(w*bx, artY+artH*by, 1, w*bx, artY+artH*by, br*scale);
    bg.addColorStop(0, bc); bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg; circle(ctx, w*bx, artY+artH*by, br*scale); ctx.fill();
  }
  drawLantern(ctx, 17 * scale, artY + 15 * scale, 6.4 * scale, '#ff5a47', opts.t || 0, x);
  drawLantern(ctx, w - 17 * scale, artY + 15 * scale, 6.4 * scale, '#ffb347', opts.t || 0, x + 9);
  // serving plate + contact shadow under the dish
  ctx.fillStyle = 'rgba(6,3,16,0.55)';
  ellipse(ctx, w / 2, artY + artH - 9 * scale, w * 0.30, 6 * scale); ctx.fill();
  const plate = ctx.createLinearGradient(0, artY + artH - 20 * scale, 0, artY + artH - 4 * scale);
  plate.addColorStop(0, '#f7ecd4'); plate.addColorStop(1, '#c9b18c');
  ctx.fillStyle = plate;
  ellipse(ctx, w / 2, artY + artH - 11 * scale, w * 0.32, 8.5 * scale); ctx.fill();
  ctx.strokeStyle = 'rgba(120,85,40,0.65)'; ctx.lineWidth = 1.6 * scale;
  ellipse(ctx, w / 2, artY + artH - 11 * scale, w * 0.32, 8.5 * scale); ctx.stroke();
  // sauce gloss + garnish flecks: the dish reads as food, not a flat glyph
  ctx.fillStyle = 'rgba(255,170,90,0.20)';
  ellipse(ctx, w / 2, artY + artH - 16 * scale, w * 0.24, 6 * scale); ctx.fill();
  // wooden table surface + grain under the plate
  const table = ctx.createLinearGradient(0, artY + artH - 14 * scale, 0, artY + artH);
  table.addColorStop(0, 'rgba(122,74,38,0.85)'); table.addColorStop(1, 'rgba(74,42,22,0.95)');
  ctx.fillStyle = table;
  ctx.fillRect(6 * scale, artY + artH - 13 * scale, w - 12 * scale, 13 * scale);
  ctx.strokeStyle = 'rgba(46,26,14,0.55)'; ctx.lineWidth = 1.1 * scale;
  for (let gx = 14; gx < w / scale - 10; gx += 17) {
    ctx.beginPath(); ctx.moveTo(gx * scale, artY + artH - 12 * scale);
    ctx.lineTo((gx + 5) * scale, artY + artH - 1 * scale); ctx.stroke();
  }
  ctx.restore();
  // chopsticks resting on the plate rim, glossy sauce streak on the dish
  ctx.strokeStyle = '#8a5a34'; ctx.lineCap = 'round';
  ctx.lineWidth = 3.2 * scale;
  ctx.beginPath(); ctx.moveTo(w * 0.66, artY + 9 * scale); ctx.lineTo(w * 0.52, artY + artH - 15 * scale); ctx.stroke();
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath(); ctx.moveTo(w * 0.74, artY + 12 * scale); ctx.lineTo(w * 0.57, artY + artH - 13 * scale); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,160,0.85)'; ctx.lineWidth = 2.4 * scale;
  ctx.beginPath();
  ctx.arc(w / 2 - 6 * scale, artCY - 8 * scale, 17 * scale, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.translate(2.4 * scale, 3.2 * scale);
  drawIcon(ctx, def.icon, w / 2, artCY - 4 * scale, Math.min(58 * scale, artH * 0.66));
  ctx.restore();
  drawIcon(ctx, def.icon, w / 2, artCY - 4 * scale, Math.min(64 * scale, artH * 0.72));
  for (const [gx, gy, gc] of [[-30, 8, '#57c785'], [-18, 14, '#ff8a5e'], [22, 12, '#57c785'], [32, 5, '#ffd93d']]) {
    ctx.fillStyle = gc;
    ellipse(ctx, w / 2 + gx * scale, artCY + gy * scale, 3.4 * scale, 1.8 * scale); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ellipse(ctx, w / 2 - 14 * scale, artCY - 18 * scale, 13 * scale, 4.4 * scale); ctx.fill();
  // steam curls over the dish
  ctx.strokeStyle = 'rgba(255,244,228,0.72)';
  ctx.lineWidth = 2.8 * scale; ctx.lineCap = 'round';
  for (const dx of [-16, 0, 16]) {
    const sx = w / 2 + dx * scale;
    const sway = Math.sin((opts.t || 0) * 2.2 + dx + x) * 3 * scale;
    ctx.beginPath();
    ctx.moveTo(sx, artY + 20 * scale);
    ctx.quadraticCurveTo(sx + sway, artY + 12 * scale, sx - sway, artY + 5 * scale);
    ctx.stroke();
  }

  // name (up to two lines) + cost orb
  ctx.textBaseline = 'middle';
  const layout = cardTextLayout(w);
  let nameSize = (opts.bigText ? (def.name.length > 17 ? 14.5 : 16) : (def.name.length > 17 ? 12.4 : 13.6)) * scale;
  // A single long word (Three-Lantern) must fit beside the cost orb,
  // not slide under it: shrink until the longest word fits the column.
  const longestWord = (def.name + (inst.up ? ' +' : '')).split(' ')
    .reduce((a, b) => (b.length > a.length ? b : a), '');
  nameSize = fitFontSize(ctx, longestWord, layout.nameMaxW, nameSize);
  wrapText(ctx, def.name + (inst.up ? ' +' : ''), layout.nameCx, 13 * scale,
    layout.nameMaxW, Math.max(11 * scale, nameSize * 0.92), nameSize, '#ffffff');
  const cost = cardCost(inst);
  const orb = ctx.createRadialGradient(14 * scale, 12 * scale, 2, 17 * scale, 16 * scale, 17 * scale);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(0.55, '#ffb347'); orb.addColorStop(1, '#e06a1e');
  ctx.fillStyle = orb;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.fill();
  ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 2;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.stroke();
  text(ctx, String(cost), 17 * scale, 17 * scale, 17 * scale, '#4a2405');
  if (!opts.bigText) text(ctx, 'FLAME', 17 * scale, 35 * scale, 7.4 * scale, 'rgba(255,255,255,0.9)');

  // kind line + rules, below the art window whatever its height
  const kindY = artY + artH + 11 * scale;
  if (!opts.bigText) {
    const kindFull = `${KIND_LABEL[def.kind]} · ${rarity.label}`;
    const kindSize = fitFontSize(ctx, kindFull, layout.kindMaxW, 9.2 * scale);
    text(ctx, kindFull, 8 * scale, kindY, kindSize, kindColor, 'left');
  }
  // Long rules shrink a step so three lines never reach the tag chips:
  // poster-hand cards reserve the chip row before choosing type size.
  const ruleText = upgradedCardText(def, inst);
  const ruleScale = (ruleText.length > 30 && h < 210 ? 0.82 : ruleText.length > 38 && h < 210 ? 0.86 : 1);
  wrapText(ctx, ruleText, w / 2, kindY + (opts.bigText ? 2 : 12) * scale, w - 14 * scale,
    (opts.bigText ? 13 : 11.8) * scale * ruleScale, (opts.bigText ? 12.4 : 10.8) * scale * ruleScale, '#3d2f22', 'center', 700);

  // tag chips
  const tags = def.tags || [];
  if (tags.length) {
    ctx.font = `700 ${10.5 * scale}px ${FONT}`;
    const widths = tags.map((t) => ctx.measureText(TAGS[t].label).width + 13 * scale);
    let cx = (w - (widths.reduce((a, b) => a + b, 0) + (tags.length - 1) * 4 * scale)) / 2;
    tags.forEach((t, i) => {
      ctx.save();
      ctx.translate(cx, h - 21 * scale);
      ctx.scale(scale, scale);
      chip(ctx, 0, 0, TAGS[t].label, TAGS[t].color);
      ctx.restore();
      cx += widths[i] + 4 * scale;
    });
  }

  // serve number badge
  if (def.serve != null) {
    const val = serveValue(inst);
    const badgeY = artY + artH - 17 * scale;
    ctx.fillStyle = MUTED_RED;
    circle(ctx, w - 17 * scale, badgeY, 15 * scale); ctx.fill();
    ctx.strokeStyle = '#fff3df'; ctx.lineWidth = 2.2;
    circle(ctx, w - 17 * scale, badgeY, 15 * scale); ctx.stroke();
    text(ctx, String(val), w - 17 * scale, badgeY + 1, 16 * scale, '#ffffff');
  }
  // ferment badge
  if (inst.ferment > 0) {
    // Ferment badge: two stacked lines beside the serve orb, so the
    // before->after math stays large and never sits under the orb.
    const badgeW = w - (def.serve != null ? 54 : 10) * scale;
    ctx.fillStyle = '#2e8a4d';
    rr(ctx, 5 * scale, artY + 2 * scale, badgeW, 34 * scale, 10 * scale); ctx.fill();
    ctx.strokeStyle = 'rgba(234,255,239,0.65)'; ctx.lineWidth = 1.4 * scale;
    rr(ctx, 5 * scale, artY + 2 * scale, badgeW, 34 * scale, 10 * scale); ctx.stroke();
    const baseServe = (def.serve || 0) + (inst.up ? 3 : 0);
    const fermentTop = `FERMENT +${inst.ferment}`;
    text(ctx, fermentTop, 5 * scale + badgeW / 2, artY + 11 * scale,
      fitFontSize(ctx, fermentTop, badgeW - 6 * scale, 13 * scale, 900), '#eaffef', 'center', 900);
    const fermentMath = `${baseServe} → ${baseServe + inst.ferment}`;
    text(ctx, fermentMath, 5 * scale + badgeW / 2, artY + 25 * scale,
      fitFontSize(ctx, fermentMath, badgeW - 6 * scale, 13.5 * scale, 900), '#ffffff', 'center', 900);
    // living ferment: bubbles rise through the art window, faster as it grows
    for (let i = 0; i < 9; i++) {
      const f = ((opts.t || 0) * (0.22 + inst.ferment * 0.035) + i * 0.137) % 1;
      const bx = (14 + ((i * 37) % 92)) * scale + Math.sin((opts.t || 0) * 3 + i * 2.1) * 2.4 * scale;
      const by = artY + artH - 8 * scale - f * (artH - 18 * scale);
      ctx.strokeStyle = `rgba(150,255,190,${0.28 + (1 - f) * 0.5})`;
      ctx.lineWidth = 1.4 * scale;
      circle(ctx, bx, by, (2 + (i % 3)) * scale); ctx.stroke();
      ctx.fillStyle = 'rgba(230,255,240,0.75)';
      circle(ctx, bx - 1 * scale, by - 1 * scale, 0.8 * scale); ctx.fill();
    }
  }
  // foil sheen on rare/signature: a diagonal light sweep, illustration-grade
  if (def.rarity === 'rare' || def.kind === 'signature') {
    ctx.save(); rr(ctx, 0, 0, w, h, 13 * scale); ctx.clip();
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.34 + 0.16 * Math.sin((opts.t || 0) * 1.7 + x * 0.01), 'rgba(255,240,200,0.18)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.05)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  if (opts.muted) { // shop: only the signature dish stays fully bright
    ctx.fillStyle = 'rgba(26,19,52,0.34)';
    rr(ctx, 0, 0, w, h, 13 * scale); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- top bar
export function drawTopBar(ctx, G) {
  const { run, battle, t } = G;
  if (G.shot) {
    // Cinematic shot frame: no HUD strip at all. The cover keeps only the
    // title + quantity proof; map/shop/settle already carry their own.
    if (G.screen === 'battle') {
      // Thumbnail rule: one headline, one quantity line. The quantity
      // proof lives in the poster footer only — never twice, and never
      // where the ONE RULE banner can sit on top of it.
      // Quiet title plate: readable, but never a second headline competing
      // with the ONE RULE banner at thumbnail size.
      panel(ctx, 14, 10, 438, 38, 'rgba(14,10,32,0.72)', 'rgba(255,205,110,0.28)');
      drawLantern(ctx, 38, 29, 12, '#ff5a47', t, 0);
      text(ctx, TITLE_LINE, 60, 29, 20, 'rgba(255,233,191,0.94)', 'left');
    }
    return;
  }
  ctx.fillStyle = 'rgba(14,10,32,0.92)';
  ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = 'rgba(255,190,120,0.35)';
  ctx.fillRect(0, 47, W, 1.6);
  drawLantern(ctx, 30, 24, 13, '#ff5a47', t, 0);
  text(ctx, TITLE_LINE, 52, 16, 15, '#ffe9bf', 'left');
  // quantity proof as a readable subtitle, not top-bar small print
  text(ctx, quantityLabelFor(run), 52, 36,
    fitFontSize(ctx, quantityLabelFor(run), 408, 12.5, 800), 'rgba(255,220,190,0.95)', 'left', 800);

  const stats = [
    ['🪙 GOLD', String(run.gold), '#ffd93d'],
    ['★ REPUTATION', `${run.rep}/${run.maxRep}`, '#ff8fb3'],
    ['🌿 FRESHNESS', `${run.fresh}/${run.maxFresh}`, '#5ee08a'],
  ];
  let x = 470;
  for (const [label, val, color] of stats) {
    text(ctx, label, x, 15, 10.5, 'rgba(230,225,255,0.75)', 'left');
    text(ctx, val, x, 34, 17, color, 'left');
    x += label.length > 11 ? 122 : 92;
  }
  if (battle) {
    text(ctx, battle.isBoss ? 'DAWN INSPECTION' : `SERVED ${battle.served}/${battle.quota}`,
      806, 15, 10.5, 'rgba(230,225,255,0.75)', 'left');
    // quota pips shrink with a big quota: never under the deck counts
    const pipGap = battle.quota > 1 ? Math.min(15, 80 / (battle.quota - 1)) : 15;
    for (let i = 0; i < battle.quota; i++) {
      ctx.fillStyle = i < battle.served ? '#ffd93d' : 'rgba(255,255,255,0.22)';
      circle(ctx, 812 + i * pipGap, 34, battle.quota > 6 ? 4.2 : 5.5); ctx.fill();
    }
    text(ctx, `YOUR DECK ${run.deck.length} CARDS`, 900, 15, 10.5, 'rgba(230,225,255,0.85)', 'left', 800);
    text(ctx, `draw ${battle.drawPile.length} · discard ${battle.discard.length}`, 900, 34, 12, '#cdbcf5', 'left', 600);
    text(ctx, `TURN ${battle.turn}`, 1058, 24, 14, '#ffe9bf', 'left');
  } else {
    text(ctx, `YOUR DECK ${run.deck.length} CARDS`, 806, 24, 14, '#cdbcf5', 'left', 800);
    text(ctx, run.quick ? 'QUICK NIGHT' : 'ONE NIGHT', 972, 24, 13, '#ffe9bf', 'left', 600);
    if (run.heat > 0) text(ctx, `HEAT ${'🌶'.repeat(run.heat)}`, 1064, 24, 13, '#c47a68', 'left');
  }
  drawButton(ctx, MUTE_RECT, G.muted ? '✕' : '♪', { hover: G.hover === 'mute', size: 17 });
  drawButton(ctx, PAUSE_RECT, '❚❚', { hover: G.hover === 'pause', size: 13 });
}

// Relic strip (small icons with tooltip-less labels on hover handled in main).
export function drawRelics(ctx, run, x, y, maxW, named = false) {
  const owned = (Array.isArray(run?.relics) ? run.relics : []).filter((id) => Object.hasOwn(RELICS, id)); // forged relic id never crashes the strip (inherited too)
  if (!owned.length) {
    text(ctx, 'No relics yet — win a Challenge.', x, y + 16, 12, 'rgba(230,225,255,0.55)', 'left', 600);
    return;
  }
  let rx = x;
  for (let i = 0; i < owned.length; i++) {
    const id = owned[i];
    const name = RELICS[id].name;
    ctx.font = `700 13px ${FONT}`;
    const slot = named ? 46 + ctx.measureText(name).width + 18 : 46;
    if (rx + slot > x + maxW) {
      // Overflow is stated, never silent: a long relic row ends in +N
      // instead of dropping whichever names happened not to fit.
      text(ctx, `+${owned.length - i} more`, rx + 6, y + 20, 12, 'rgba(255,233,191,0.85)', 'left', 800);
      break;
    }
    ctx.fillStyle = 'rgba(42,32,74,0.9)';
    circle(ctx, rx + 19, y + 19, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.65)'; ctx.lineWidth = 1.6;
    circle(ctx, rx + 19, y + 19, 19); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, y + 19, 16); // relic glyph fills its ring
    if (named) text(ctx, name, rx + 44, y + 20, 13, '#ffe9bf', 'left', 700);
    rx += slot;
  }
}

// ---------------------------------------------------------------- battle
function drawIntent(ctx, cust, x, y, battle, shot = false) {
  const tag = (Object.hasOwn(TAGS, cust?.craving) ? TAGS[cust.craving] : null) || { label: 'ANY', color: '#c9b8e8' }; // forged craving never crashes intent
  cust = { name: 'Guest', patience: 1, pay: 0, filled: 0, appetite: 1, ...cust };
  if (typeof cust.name !== 'string') cust.name = 'Guest';
  const w = cust.type === 'boss' ? 300 : 252, h = shot ? 66 : 76;
  const bx = x - w / 2, by = y;
  ctx.fillStyle = 'rgba(5,3,14,0.4)';
  rr(ctx, bx + 3, by + 4, w, h, 13); ctx.fill();
  ctx.fillStyle = shot ? 'rgba(26,18,48,0.92)' : 'rgba(255,248,234,0.97)';
  rr(ctx, bx, by, w, h, 13); ctx.fill();
  ctx.strokeStyle = cust.critic ? '#c77dff' : 'rgba(160,110,50,0.55)';
  ctx.lineWidth = cust.critic ? 3 : 1.8;
  rr(ctx, bx, by, w, h, 13); ctx.stroke();
  // speech tail
  ctx.fillStyle = shot ? 'rgba(26,18,48,0.92)' : 'rgba(255,248,234,0.97)';
  ctx.beginPath();
  ctx.moveTo(x - 10, by + h - 2); ctx.lineTo(x + 2, by + h + 13); ctx.lineTo(x + 13, by + h - 2);
  ctx.closePath(); ctx.fill();

  if (shot) {
    // Name owns the left, patience/pay the right: never printed over each other.
    const nameUp = cust.name.toUpperCase();
    text(ctx, nameUp, bx + 14, by + 12, fitFontSize(ctx, nameUp, w - 104, 17, 800), '#ffe9bf', 'left', 800);
  } else text(ctx, cust.name.toUpperCase(), x, by + 12, 15, '#33241a');
  // intent line: craving chip + patience + pay
  const label = shot ? `WANTS ${tag.label}` : `INTENT: wants ${tag.label}`;
  ctx.font = `700 12.5px ${FONT}`;
  const lw = ctx.measureText(label).width;
  ctx.fillStyle = shot ? 'rgba(214,178,110,0.52)' : tag.color; // craving chips recede behind the ONE RULE banner
  const chipCx = shot ? bx + 14 + (lw + 14) / 2 : x; // shot: chip tucks under the name, NEEDS owns the centre line
  rr(ctx, chipCx - lw / 2 - 7, by + 20, lw + 14, 19, 9.5); ctx.fill();
  text(ctx, label, chipCx, by + 30, shot ? 13.5 : 12, '#241428');
  if (shot && cust.critic) { // the dishes-only rule is words, not just a purple border
    ctx.font = `900 10.5px ${FONT}`;
    const dw = ctx.measureText('DISHES ONLY').width + 14;
    ctx.fillStyle = 'rgba(88,52,128,0.95)';
    rr(ctx, bx + w - dw - 10, by + 20, dw, 19, 9.5); ctx.fill();
    text(ctx, 'DISHES ONLY', bx + w - dw / 2 - 10, by + 30, 10.5, '#e6d4ff');
  }
  const patienceTxt = cust.type === 'boss'
    ? `phase patience ${cust.patience}`
    : shot ? `${cust.patience} TURNS · PAYS ${cust.pay}g${cust.critic ? ' · DISHES ONLY' : ''}${cust.influencer ? ' · LIVE!' : ''}`
    : `${cust.patience} turn${cust.patience === 1 ? '' : 's'} left · pays ${cust.pay}g${cust.critic ? ' · DISHES ONLY' : ''}${cust.influencer ? ' · LIVE!' : ''}`;
  text(ctx, shot ? '' : patienceTxt, x, by + (shot ? 45 : 47), shot ? 13.5 : 12, cust.patience <= 1 ? MUTED_RED_SOFT : (shot ? 'rgba(242,233,255,0.92)' : '#6a5138'), 'center', 800);
  // satisfaction bar
  const bw = w - 34;
  ctx.fillStyle = shot ? 'rgba(255,255,255,0.18)' : 'rgba(60,40,20,0.18)';
  rr(ctx, x - bw / 2, by + (shot ? 58 : 54), bw, shot ? 7 : 10, 4); ctx.fill();
  const frac = Math.min(1, cust.filled / cust.appetite);
  const grad = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
  grad.addColorStop(0, '#f59a3c'); grad.addColorStop(1, '#57c785');
  ctx.fillStyle = grad;
  if (frac > 0) { rr(ctx, x - bw / 2, by + (shot ? 58 : 54), Math.max(12, bw * frac), shot ? 7 : 10, 4); ctx.fill(); }
  if (shot) text(ctx, `${cust.patience} TURNS · ${cust.pay}g`, x + w / 2 - 8, by + 12, 13, 'rgba(255,233,191,0.88)', 'right', 850); // patience/pay legible, not loud
  text(ctx, `${Math.min(cust.filled, cust.appetite)}/${cust.appetite}`, x - (shot ? 88 : 38), by + (shot ? 47 : 69), 13, shot ? '#ffe9bf' : '#33241a');
  const need = Math.max(0, cust.appetite - cust.filled);
  text(ctx, need ? `NEEDS ${need} MORE` : 'FULL!', x + (shot ? 46 : 56), by + (shot ? 47 : 69), shot ? 18 : 16, need ? (shot ? '#e8c9a8' : MUTED_RED) : '#2e8a4d');
}

export function drawBattle(ctx, G) {
  const { run, battle, t } = G;
  // Screenshot staging collapses side panels into quiet edge pills: the
  // frame reads customers -> banner -> hand -> ledger, nothing else loud.
  const shot = !!G.shot;
  drawBackground(ctx, W, H, t, {
    rain: battle.event && battle.event.id === 'rain',
    boss: battle.isBoss,
  });

  // COMBO LANTERNS: a real lantern string over the three stations. Every
  // craving match lights one; three lit = burst (+1 Flame, draw 1). No
  // panel — the lanterns themselves are the meter.
  {
    const combo = battle.combo || 0;
    const lit = combo % 3 === 0 && combo > 0 ? 3 : combo % 3;
    // sagging string across the stall
    ctx.strokeStyle = 'rgba(12,8,24,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(300, 54);
    ctx.quadraticCurveTo(640, 102, 980, 54);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,205,140,0.35)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(300, 55.5);
    ctx.quadraticCurveTo(640, 103.5, 980, 55.5);
    ctx.stroke();
    // one small label pill on the string (event title rides along here);
    // shot mode drops it: the lit lanterns + banner sub already say combo
    const label = battle.event && !battle.isBoss
      ? `\u26a0 ${battle.event.title} \u00b7 COMBO x${combo}`
      : combo >= 2 ? `LANTERN COMBO x${combo} \u00b7 BURST NEXT!`
      : combo > 0 ? `LANTERN COMBO x${combo}` : 'LANTERN COMBO \u00b7 match cravings to light them';
    ctx.font = `900 12.5px ${FONT}`;
    const lw = ctx.measureText(label).width + 30;
    if (!shot) {
    ctx.fillStyle = 'rgba(20,13,40,0.92)';
    rr(ctx, 640 - lw / 2, 50, lw, 23, 11.5); ctx.fill();
    ctx.strokeStyle = combo >= 2 ? '#ffd93d' : 'rgba(255,190,120,0.5)'; ctx.lineWidth = 1.6;
    rr(ctx, 640 - lw / 2, 50, lw, 23, 11.5); ctx.stroke();
    text(ctx, label, 640, 62, 12.5, combo >= 2 ? '#ffd93d' : '#ffe9bf');
    }
    const cols = ['#ff5a47', '#ffb347', '#ff8fb3'];
    COMBO_LANTERN_XS.forEach((lx, i) => {
      const ly = shot ? 68 : 88;
      if (i < lit) {
        const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 52);
        glow.addColorStop(0, 'rgba(255,205,90,0.75)');
        glow.addColorStop(1, 'rgba(255,160,60,0)');
        ctx.fillStyle = glow; circle(ctx, lx, ly, 52); ctx.fill();
        drawLantern(ctx, lx, ly, 21, cols[i], t, i * 2);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.5;
        drawLantern(ctx, lx, ly, 19, '#6a5f7d', t, i * 2);
        ctx.restore();
      }
    });
  }

  // boss phase tracker (below the lantern string, clear of the inspector)
  if (battle.isBoss) {
    const phase = BOSS_PHASES[battle.bossPhase];
    panel(ctx, 360, 116, 560, 44, 'rgba(30,16,44,0.92)', 'rgba(255,120,120,0.6)');
    text(ctx, phase.name.toUpperCase(), 640, 129, 18, MUTED_RED_SOFT);
    text(ctx, phase.intent, 640, 148, 12, 'rgba(255,235,220,0.9)', 'center', 600);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < battle.bossPhase ? '#57c785' : i === battle.bossPhase ? '#ffd93d' : 'rgba(255,255,255,0.25)';
      circle(ctx, 596 + i * 44, 172, 9); ctx.fill();
      text(ctx, String(i + 1), 596 + i * 44, 173, 11, '#241428');
    }
    // dawn window + permit board fill the right side behind the intent card
    const dawn = ctx.createRadialGradient(812, 356, 10, 812, 356, 130);
    dawn.addColorStop(0, 'rgba(255,214,140,0.55)');
    dawn.addColorStop(0.55, 'rgba(255,150,90,0.22)');
    dawn.addColorStop(1, 'rgba(255,130,90,0)');
    ctx.fillStyle = dawn; circle(ctx, 812, 356, 130); ctx.fill();
    ctx.fillStyle = '#ffd9a0'; circle(ctx, 812, 372, 30); ctx.fill();
    panel(ctx, 838, 298, 228, 74, 'rgba(34,24,18,0.92)', 'rgba(255,205,110,0.6)');
    text(ctx, 'STALL PERMIT', 952, 316, 12, '#ffd93d');
    text(ctx, battle.bossPhase >= 2 ? 'FINAL STAMP PENDING' : `PHASE ${battle.bossPhase + 1} OF 3`,
      952, 338, 14, '#fff3cf');
    text(ctx, 'pass all three phases', 952, 356, 11, 'rgba(255,240,220,0.85)', 'center', 600);
  }

  // queue preview chips (right) — who is coming, what they want
  if (!shot && !battle.isBoss && battle.queue.length) {
    panel(ctx, 1104, 106, 162, 36 + Math.min(3, battle.queue.length) * 23, 'rgba(18,14,40,0.55)', 'rgba(255,190,120,0.16)');
    text(ctx, 'NEXT IN QUEUE', 1185, 122, 11, 'rgba(230,225,255,0.85)');
    battle.queue.slice(0, 3).forEach((c, i) => {
      text(ctx, `${c?.name ?? 'Guest'}`, 1116, 145 + i * 23, 11.5, '#e9e2ff', 'left', 700);
      const qTag = (Object.hasOwn(TAGS, c?.craving) ? TAGS[c.craving] : null) || { label: 'ANY', color: '#c9b8e8' }; // forged queue craving safe
      text(ctx, qTag.label, 1254, 145 + i * 23, 11, qTag.color, 'right', 800);
    });
  }
  // FERMENT JAR: kept cards visibly bubble stronger (left entity).
  // In shot mode it shrinks to one quiet pill; the +n still proves it.
  {
    const totalFerment = battle.hand.reduce((a, c) => a + (c.ferment || 0), 0);
    if (shot) {
      // deleted in shot frame: FERMENT+2 badge on the kept card proves it
    } else {
    panel(ctx, 14, 106, 156, 98, 'rgba(14,26,22,0.58)', 'rgba(94,224,138,0.20)');
    text(ctx, 'FERMENT JAR', 92, 122, 12, '#9df0b8');
    // jar body with bubbling liquid
    ctx.fillStyle = 'rgba(190,230,205,0.22)';
    rr(ctx, 52, 132, 80, 54, 14); ctx.fill();
    const lvl = Math.min(1, totalFerment / 10);
    ctx.fillStyle = 'rgba(64,190,110,0.75)';
    rr(ctx, 56, 182 - 46 * Math.max(0.16, lvl), 72, 46 * Math.max(0.16, lvl), 10); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const bx = 64 + ((i * 37) % 56);
      const by = 180 - ((t * 26 + i * 19) % 42);
      ctx.fillStyle = 'rgba(230,255,238,0.75)';
      circle(ctx, bx, by, 2.6 + (i % 3)); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(220,255,232,0.8)'; ctx.lineWidth = 2.4;
    rr(ctx, 52, 132, 80, 54, 14); ctx.stroke();
    ctx.fillStyle = '#8a5a34'; rr(ctx, 46, 126, 92, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(8,40,24,0.9)'; ctx.lineWidth = 5;
    ctx.font = `900 25px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(`+${totalFerment}`, 92, 160);
    text(ctx, `+${totalFerment}`, 92, 160, 25, '#ffffff');
    text(ctx, 'kept cards grow', 92, 196, 11, 'rgba(220,255,232,0.9)', 'center', 700);
    }
  }
  // stall level sign: the stall visibly upgrades through the night
  if (!shot) {
    const lvl = stallLevel(run);
    panel(ctx, 14, 210, 156, 38, 'rgba(24,14,40,0.55)', 'rgba(255,205,110,0.18)');
    text(ctx, `STALL Lv.${lvl}`, 92, 223, 14, '#ffd93d');
    text(ctx, `${'★'.repeat(lvl)}${'☆'.repeat(5 - lvl)}  ${run.stats.served} served`, 92, 239, 11.5,
      'rgba(255,240,220,0.9)', 'center', 700);
  }

  // customers + intents
  const sel = G.sel != null ? battle.hand[G.sel] : null;
  const legal = sel ? legalTargets(battle, sel) : null;
  battle.customers.forEach((cust, i) => {
    const pos = customerPos(battle, i);
    const targetable = !shot && legal && legal.customers.includes(i);
    if (targetable) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
      ctx.lineWidth = 3.4;
      ellipse(ctx, pos.x, pos.y + 96, 72, 16); ctx.stroke();
    }
    // lantern pool behind each customer: a warm halo separates the figure
    // from the dark street so the subject reads before the intent card
    const pool = ctx.createRadialGradient(pos.x, pos.y - 96, 12, pos.x, pos.y - 96, 150);
    pool.addColorStop(0, 'rgba(255,196,110,0.20)');
    pool.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = pool; circle(ctx, pos.x, pos.y - 96, 150); ctx.fill();
    drawPerson(ctx, pos.x, pos.y, pos.s, cust, t);
    if (battle.isBoss) {
      ctx.strokeStyle = 'rgba(255,217,61,0.85)'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(812, 248); ctx.quadraticCurveTo(690, 262, pos.x + 66, pos.y - 84); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd93d'; circle(ctx, pos.x + 66, pos.y - 84, 5); ctx.fill();
    }
    drawIntent(ctx, cust, battle.isBoss ? 958 : pos.x, battle.isBoss ? 210 : (G.shot === 'cover' ? 150 : 96), battle, shot);
    if (targetable) {
      const tabX = battle.isBoss ? 960 : pos.x - 88;
      const tabY = battle.isBoss ? 206 : 102;
      ctx.fillStyle = '#ffd93d';
      rr(ctx, tabX - 42, tabY - 13, 84, 24, 12); ctx.fill();
      text(ctx, '▼ SERVE', tabX, tabY, 13, '#4a2c05');
    }
  });

  // contact shadows on the counter lip: customers stand behind the stall,
  // grounded where the counter cuts across them, not floating over it
  for (const cust of battle.customers) {
    const pos = customerPos(battle, battle.customers.indexOf(cust));
    ctx.fillStyle = 'rgba(5,3,14,0.42)';
    ellipse(ctx, pos.x, 496, 86, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,120,0.14)';
    ellipse(ctx, pos.x, 493, 58, 6); ctx.fill();
  }
  // counter
  const counter = ctx.createLinearGradient(0, 494, 0, 528);
  counter.addColorStop(0, '#8a5a34');
  counter.addColorStop(0.14, '#6e4525');
  counter.addColorStop(1, '#452a16');
  ctx.fillStyle = counter;
  ctx.fillRect(150, 494, 980, 34);
  ctx.fillStyle = 'rgba(255,210,150,0.35)';
  ctx.fillRect(150, 494, 980, 4);
  ctx.strokeStyle = 'rgba(40,22,10,0.5)'; ctx.lineWidth = 2;
  for (let x = 210; x < 1130; x += 82) {
    ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 524); ctx.stroke();
  }
  // hanging menu tags on the counter front: price boards sway between the
  // lanes so the plank reads as a working stall front, not a brown bar
  for (const [tx, tag] of [[480, 'HOT'], [800, 'SWEET']]) { // between lanes, clear of the lane plates
    const sway = Math.sin(t * 1.7 + tx) * 0.05;
    ctx.save(); ctx.translate(tx, 498); ctx.rotate(sway);
    ctx.strokeStyle = 'rgba(30,18,8,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-10, 7); ctx.moveTo(13, 0); ctx.lineTo(10, 7); ctx.stroke();
    ctx.fillStyle = '#f3e3bd'; rr(ctx, -27, 7, 54, 19, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(122,76,38,0.8)'; ctx.lineWidth = 1.3; rr(ctx, -27, 7, 54, 19, 4); ctx.stroke();
    text(ctx, tag, 0, 17, 10.5, '#6e4525', 'center', 900);
    ctx.restore();
  }

  // counter props: sauce bottles, chopstick jar, stacked bowls — the
  // stall is a workplace, not three pots on a plank (shot + live alike)
  for (const [px, col] of [[176, '#c73e4e'], [196, '#e8a13c'], [1084, '#57c785'], [1104, '#c73e4e']]) {
    ctx.fillStyle = 'rgba(5,3,14,0.45)'; ellipse(ctx, px, 497, 11, 3.4); ctx.fill();
    ctx.fillStyle = col; rr(ctx, px - 7, 472, 14, 24, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,215,0.85)'; rr(ctx, px - 4, 464, 8, 9, 2.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.42)'; rr(ctx, px - 5, 476, 3.4, 15, 1.7); ctx.fill();
  }
  ctx.fillStyle = '#6e4525'; rr(ctx, 1038, 470, 26, 26, 4); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const dx of [-7, -2, 4, 9]) { ctx.beginPath(); ctx.moveTo(1051 + dx, 472); ctx.lineTo(1051 + dx * 1.7, 446); ctx.stroke(); }
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 ? '#f0dfbc' : '#fff6e6';
    ellipse(ctx, 228, 490 - i * 7, 17 - i * 2, 5.4); ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,40,0.65)'; ctx.lineWidth = 1.4;
    ellipse(ctx, 228, 490 - i * 7, 17 - i * 2, 5.4); ctx.stroke();
  }
  // Foreground stall posts frame the queue: near wood, hanging menu
  // boards and lanterns give the flat backdrop a real near plane.
  for (const px of [140, 1140]) {
    const postG = ctx.createLinearGradient(px - 9, 0, px + 9, 0);
    postG.addColorStop(0, '#3a2415'); postG.addColorStop(0.45, '#7a4c26'); postG.addColorStop(1, '#2c1a0e');
    ctx.fillStyle = postG; rr(ctx, px - 9, 196, 18, 332, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,140,0.35)'; ctx.lineWidth = 1.6;
    rr(ctx, px - 9, 196, 18, 332, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(24,14,30,0.92)';
    rr(ctx, px - 25, 252, 50, 76, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,140,0.55)'; ctx.lineWidth = 1.6;
    rr(ctx, px - 25, 252, 50, 76, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,191,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let li = 0; li < 4; li++) {
      ctx.beginPath(); ctx.moveTo(px - 15, 272 + li * 15); ctx.lineTo(px + 15 - (li % 2) * 7, 272 + li * 15); ctx.stroke();
    }
    drawLantern(ctx, px, 222, 13, px < 640 ? '#ff5a47' : '#ffb347', t, px / 100);
  }
  // pots
  battle.pots.forEach((pot, i) => {
    const r = potRect(i);
    const lane = LANES[i];
    const targetable = !shot && legal && legal.pots.includes(i);
    if (targetable) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
      ctx.lineWidth = 3.4;
      rr(ctx, r.x - 8, r.y - 40, r.w + 16, r.h + 52, 16); ctx.stroke();
      text(ctx, sel && cardDef(sel).kind === 'ingredient' ? '▼ ADD TO POT' : '▼ USE ON POT',
        r.cx, r.y - 52, 13.5, '#ffd93d');
    }
    drawPot(ctx, lane.id, r.x + 18, r.y + 6, r.w - 36, t, pot.heat, pot.closed);
    // contents
    if (pot.items.length) drawSteam(ctx, r.cx, r.y - 34, r.w * 0.72, t + i, 1.25);
    pot.items.forEach((inst, k) => {
      const ix = r.cx + (k === 0 ? -34 : 34) * (pot.items.length === 1 ? 0 : 1);
      ctx.fillStyle = 'rgba(5,3,14,0.5)';
      ellipse(ctx, ix, r.y + 7, 30, 7); ctx.fill();
      // bowl vessel: wide rim, curved belly, foot ring — food sits IN a
      // bowl on the counter instead of floating as a white balloon plate
      const plateG = ctx.createLinearGradient(0, r.y - 34, 0, r.y + 6);
      plateG.addColorStop(0, '#fffdf4'); plateG.addColorStop(0.6, '#f0dfbc'); plateG.addColorStop(1, '#b98f5e');
      ctx.fillStyle = plateG;
      ctx.beginPath();
      ctx.moveTo(ix - 34, r.y - 26);
      ctx.quadraticCurveTo(ix - 31, r.y + 2, ix - 12, r.y + 5);
      ctx.lineTo(ix + 12, r.y + 5);
      ctx.quadraticCurveTo(ix + 31, r.y + 2, ix + 34, r.y - 26);
      ctx.quadraticCurveTo(ix, r.y - 16, ix - 34, r.y - 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = lane.color; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#8a6a42'; rr(ctx, ix - 12, r.y + 5, 24, 4.5, 2); ctx.fill(); // foot ring
      // broth surface inside the rim + garnish flecks
      ctx.fillStyle = 'rgba(146,84,32,0.42)';
      ellipse(ctx, ix, r.y - 24, 27, 7.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,140,0.55)';
      ellipse(ctx, ix - 9, r.y - 26, 11, 3); ctx.fill();
      drawIcon(ctx, cardDef(inst).icon, ix, r.y - 31, 34); // food mounded over the broth, fills the bowl
      for (const [gx, gy, gc] of [[-15, -4, '#57c785'], [13, -6, '#ff8a5e'], [4, 1, '#ffd93d']]) {
        ctx.fillStyle = gc; circle(ctx, ix + gx, r.y + gy, 2.2); ctx.fill();
      }
      // sauce drizzle zigzag + sesame: cooked food, not a flat icon on broth
      ctx.strokeStyle = 'rgba(122,52,20,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let zx = -16; zx <= 16; zx += 8) {
        const zy = r.y - 30 + ((zx / 8) % 2 === 0 ? 0 : 4);
        if (zx === -16) ctx.moveTo(ix + zx, zy); else ctx.lineTo(ix + zx, zy);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,214,0.9)';
      for (const [sx3, sy3] of [[-10, -36], [2, -39], [11, -34], [-3, -31]]) {
        ellipse(ctx, ix + sx3, r.y + sy3 + 8, 2, 1.2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, ix - 13, r.y - 18, 7, 2.6); ctx.fill(); // glaze highlight on the bowl belly
      // steam wisps: hot food reads as cooked, not as a flat token
      ctx.strokeStyle = 'rgba(255,246,230,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (const sx of [-9, 2, 12]) {
        const ph = Math.sin(t * 2.6 + sx + i * 2) * 3;
        ctx.beginPath();
        ctx.moveTo(ix + sx, r.y - 50);
        ctx.quadraticCurveTo(ix + sx + ph, r.y - 62, ix + sx - ph, r.y - 74);
        ctx.stroke();
      }
      if (inst.ferment > 0) text(ctx, `+${inst.ferment}`, ix + 19, r.y - 32, 12, '#2e8a4d');
    });
    if (pot.items.length === 1 && !pot.closed && !shot) {
      ctx.fillStyle = 'rgba(18,13,38,0.82)';
      rr(ctx, r.cx - 62, r.y - 60, 124, 22, 11); ctx.fill();
      text(ctx, 'add 1 more to FUSE', r.cx, r.y - 49, 12, 'rgba(255,240,210,0.95)', 'center', 700);
    }
    if (!shot && (pot.heat > 0 || pot.bonus > 0 || pot.tags.length)) {
      const bits = [];
      if (pot.heat) bits.push(`heat +${pot.heat}`);
      if (pot.bonus) bits.push(`season +${pot.bonus}`);
      if (pot.tags.length) bits.push(pot.tags.filter((tg) => Object.hasOwn(TAGS, tg)).map((tg) => TAGS[tg].label).join(' ')); // forged pot tag safe
      const bitsLabel = bits.join(' · ');
      ctx.font = `800 11.5px ${FONT}`;
      const bitsW = ctx.measureText(bitsLabel).width + 20;
      ctx.fillStyle = 'rgba(16,11,34,0.94)';
      rr(ctx, r.cx - bitsW / 2, r.y + 30, bitsW, 20, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,205,140,0.55)'; ctx.lineWidth = 1.3;
      rr(ctx, r.cx - bitsW / 2, r.y + 30, bitsW, 20, 10); ctx.stroke();
      text(ctx, bitsLabel, r.cx, r.y + 40.5, 11.5, '#ffe2b8', 'center', 800);
    }
    // fusion preview: secondary to the craving banner, parked beside the
    // customer so no text is covered; leader line ties it to its pot.
    const preview = fusionPreview(run, battle, i);
    if (preview && !shot) {
      const { x: bx, y: by, w: bw, h: bh } = fusionPreviewRect(i);
      const raw = pot.items.reduce((a, c) => a + serveValue(c), 0);
      ctx.strokeStyle = 'rgba(255,205,110,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(bx + (i === 2 ? 0 : bw), by + bh - 12);
      ctx.quadraticCurveTo(r.cx, by + bh + 26, r.cx, r.y - 34);
      ctx.stroke(); ctx.setLineDash([]);
      panel(ctx, bx, by, bw, bh, 'rgba(38,26,18,0.78)', 'rgba(255,205,110,0.32)');
      text(ctx, `FUSION READY`, bx + 14, by + 17, 11, '#c9a86a', 'left', 900);
      text(ctx, preview.name, bx + 14, by + 38, 15, '#fff3cf', 'left');
      text(ctx, `SERVE ${preview.serve}`, bx + bw - 12, by + 38, 19, '#ffd93d', 'right');
      text(ctx, `${raw} -> ${preview.serve} (+${preview.serve - raw} free) · ${preview.tags.filter((tg) => Object.hasOwn(TAGS, tg)).map((tg) => TAGS[tg].label).join(' ')}`,
        bx + 14, by + 59, 11, '#e8dcc4', 'left', 800);
      text(ctx, 'Click pot to COOK · 1 Flame · joins deck', bx + 14, by + 76, 11, '#ffd9a8', 'left', 800);
    }
    if (pot.closed) {
      text(ctx, '🌧 RAIN — LANE CLOSED', r.cx, r.y + 30, 15, '#bfe3ff');
    }
  });

  // energy lanterns (left) + deck/discard piles; shot mode folds flame
  // into the ledger so the left edge stays quiet.
  if (!shot) {
  panel(ctx, 18, 470, 122, 150, 'rgba(18,14,40,0.55)', 'rgba(255,190,120,0.16)');
  text(ctx, 'ENERGY', 79, 488, 11, 'rgba(230,225,255,0.85)');
  text(ctx, 'FLAME', 79, 505, 12, '#ffb347');
  for (let i = 0; i < Math.max(battle.maxFlame + (battle.powers.burner ? 1 : 0), battle.flame); i++) {
    const lx = 44 + (i % 3) * 36;
    const ly = 538 + Math.floor(i / 3) * 44;
    if (i < battle.flame) drawLantern(ctx, lx, ly, 15, '#ffb347', t, i * 2);
    else {
      ctx.strokeStyle = 'rgba(255,200,150,0.35)'; ctx.lineWidth = 1.8;
      ellipse(ctx, lx, ly, 12, 15); ctx.stroke();
    }
  }
  text(ctx, `${battle.flame} flame`, 79, 606, 13, '#ffe9bf');
  }

  // end turn (deleted in shot frame: customers/banner/hand/ledger only)
  if (!shot) drawButton(ctx, END_TURN_RECT, 'END TURN', {
    hover: G.hover === 'endTurn', quiet: true, size: 19,
    sub: 'kept cards ferment',
  });
  if (!shot) text(ctx, 'Space', END_TURN_RECT.x + END_TURN_RECT.w / 2, END_TURN_RECT.y + END_TURN_RECT.h + 16, 11,
    'rgba(240,235,255,0.7)', 'center', 600);

  // hand
  const rects = handRects(battle.hand.length);
  battle.hand.forEach((inst, i) => {
    const r = shot ? { ...rects[i], y: 512, h: 170, rot: 0 } : rects[i];
    const affordable = battle.flame >= cardCost(inst);
    const lift = shot ? 0 : G.sel === i ? 7 + Math.sin(t * 5.2) * 1.6 : (G.hoverCard === i ? 6 : 0);
    drawCard(ctx, inst, r.x, r.y, r.w, r.h, {
      rot: G.sel === i ? 0 : r.rot, lift, t, selected: G.sel === i, dim: !affordable,
      playable: affordable && G.sel == null && !shot, bigText: shot, scale: G.sel === i ? 1.02 : G.hoverCard === i ? 1.012 : 1,
    });
    // number key hint (off in shot frame)
    if (shot) return;
    ctx.fillStyle = 'rgba(20,14,40,0.85)';
    circle(ctx, r.x + r.w / 2, r.y - 6 - lift, 10); ctx.fill();
    text(ctx, i < 9 ? String(i + 1) : i === 9 ? '0' : '·', r.x + r.w / 2, r.y - 5 - lift, 11, '#ffe9bf');
  });
  if (!battle.hand.length) {
    text(ctx, 'Hand empty — end the turn to draw.', 640, 620, 16, 'rgba(255,240,220,0.9)');
  }
  // lane plates last: never covered by a lifted card
  battle.pots.forEach((pot, i) => {
    const r = potRect(i), lane = LANES[i];
    // Shot frame: lane plate sits on the counter, clear of card names.
    const plateY = shot ? r.y + 46 : r.y + 57;
    ctx.fillStyle = lane.dark;
    rr(ctx, r.cx - 74, plateY, 148, 20, 10); ctx.fill();
    ctx.strokeStyle = lane.color; ctx.lineWidth = 1.8;
    rr(ctx, r.cx - 74, plateY, 148, 20, 10); ctx.stroke();
    text(ctx, lane.name, r.cx, plateY + 10.5, 13.5, '#fff3df');
  });

  // turn ledger: the whole decision on one panel
  {
    const led = turnLedger(run, battle);
    const ly = battle.isBoss ? 296 : (shot ? 128 : 238);
    // Ledger sits clear of the third intent card (right edge 1086 in shot).
    const lx = shot ? 1088 : 1082, lw2 = shot ? 180 : 184; // inset from the frame edge, clear of intent card
    const powerIds = Object.keys(battle.powers || {}).filter((id) => battle.powers[id] && Object.hasOwn(CARDS, id)); // forged power id never crashes ledger (inherited too)
    const ledgerH = !shot && powerIds.length ? 224 : 188;
    panel(ctx, lx, ly, lw2, ledgerH, shot ? 'rgba(16,12,38,0.60)' : 'rgba(16,12,38,0.62)', shot ? 'rgba(255,205,110,0.24)' : 'rgba(255,205,110,0.34)'); // ledger frame visible inside the shot edge, banner stays focal
    text(ctx, 'TURN TOTAL', lx + lw2 / 2, ly + 21, 12.5, shot ? 'rgba(255,233,191,0.82)' : '#ffd93d');
    const rows = shot ? [ // ledger numbers stay readable but desaturated: banner owns saturation
      ['PLAY', led.playable, 'rgba(255,248,234,0.92)'],
      ['NEED', led.need, '#e8c9a8'],
      ['PAYS', `${led.pays}g`, '#d8c49a'],
    ] : [
      ['Can play', led.playable, '#ffffff'],
      ['Need', led.need, MUTED_RED_SOFT],
      ['Pays', `${led.pays}g`, '#ffd93d'],
      ['Flame', battle.flame, '#ffb347'],
    ];
    rows.forEach(([k, v, c], i) => {
      const ry = shot ? ly + 58 + i * 36 : ly + 52 + i * 27;
      text(ctx, k, lx + 18, ry, shot ? 15 : 13, 'rgba(240,235,255,0.92)', 'left', 800);
      text(ctx, String(v), lx + lw2 - 18, ry, shot ? 28 : 24, c, 'right'); // ledger numbers support, banner owns the big type
    });
    ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(lx + 18, ly + 152); ctx.lineTo(lx + lw2 - 18, ly + 152); ctx.stroke();
    const verdict = led.short ? (led.fusion > 0 ? `FUSE ${led.fusion} · SHORT ${led.short}` : `SHORT ${led.short} — FUSE!`) : 'COVERS THE NEED';
    text(ctx, verdict, lx + lw2 / 2, ly + 169, fitFontSize(ctx, verdict, lw2 - 30, 15.5, 900),
      led.short ? (shot ? '#e8c9a8' : MUTED_RED_SOFT) : '#5ee08a', 'center', 900);
    if (!shot && powerIds.length) {
      // Installed powers wrap inside the ledger, never off the frame.
      wrapText(ctx, powerIds.map((id) => CARDS[id].name).join(' · '),
        lx + lw2 / 2, ly + 194, lw2 - 24, 13, 10.5, 'rgba(230,225,255,0.88)', 'center', 700);
    }
  }

  drawTopBar(ctx, G);
  if (G.message) {
    ctx.font = `700 15px ${FONT}`;
    const mw = Math.min(W - 40, ctx.measureText(G.message).width + 44);
    G.messageRect = { x: (W - mw) / 2, y: 652, w: mw, h: 38 };
    panel(ctx, G.messageRect.x, 652, mw, 38, 'rgba(40,20,10,0.94)', 'rgba(255,180,90,0.8)');
    text(ctx, G.message, W / 2, 672,
      fitFontSize(ctx, G.message, mw - 32, 15), '#ffe9bf');
  } else G.messageRect = null;
}

// ---------------------------------------------------------------- map
export function mapNodePos(run, node) {
  const tiers = Array.isArray(run?.map) && run.map.length ? run.map.length : 12;
  const tier = Number.isFinite(node?.tier) ? Math.max(0, Math.min(tiers - 1, Math.trunc(node.tier))) : 0;
  const x = tiers > 1 ? 120 + (tier / (tiers - 1)) * (W - 240) : W / 2;
  const count = Array.isArray(run?.map?.[tier]) ? run.map[tier].length : 1;
  const ys = count === 1 ? [388] : count === 2 ? [292, 478] : [240, 388, 528];
  return { x, y: ys[node?.idx] || 372 };
}
const NODE_FLAVOR = {
  stall: ['Lantern Row', 'Skewer Alley', 'Soup Corner', 'Dumpling Stand', 'Grill Smoke', 'Sweet Lane'],
  challenge: ['Critic\'s Table', 'Spice Trial', 'Queue Rush'],
  market: ['Stock-Up Market', 'Wholesale Row'],
  shelter: ['Rain Shelter', 'Tea Awning'],
  regular: ['Old Chen', 'Auntie Mei'],
  open: ['Open the Stall'], boss: ['Dawn Inspection'],
};
export function nodeLabel(node) {
  const flavor = nodeFlavor(node);
  const tier = Number.isFinite(node?.tier) ? Math.trunc(node.tier) : 0;
  return node?.type === 'boss' || node?.type === 'open' ? flavor : `${flavor} ${tier + 1}`; // null node labels, never throws
}
const NODE_COLORS = {
  open: '#ffb347', stall: '#57c785', challenge: '#ff5252', market: '#ffd93d',
  shelter: '#4aa8ff', regular: '#c77dff', boss: '#9e2438',
};
// Each stall flavour gets its own glyph and hue, so the route reads as
// distinct rooms at a glance instead of a row of identical bowls.
const FLAVOR_STYLE = {
  'Lantern Row': ['lantern', '#ffb347'], 'Skewer Alley': ['skewer', '#e07a4e'],
  'Soup Corner': ['soup', '#4ec9a8'], 'Dumpling Stand': ['dumpling', '#f2d38a'],
  'Grill Smoke': ['charcoal', '#9a8fb8'], 'Sweet Lane': ['mango', '#ff8fb3'],
  "Critic's Table": ['platter', '#ff5252'], 'Spice Trial': ['chili', '#e03a2a'],
  'Queue Rush': ['rope', '#ff7a5e'], 'Stock-Up Market': ['scale', '#ffd93d'],
  'Wholesale Row': ['jar', '#e8b13c'], 'Rain Shelter': ['tarp', '#4aa8ff'],
  'Tea Awning': ['thermos', '#57b8d7'], 'Old Chen': ['sticks', '#c77dff'],
  'Auntie Mei': ['menu', '#b388ff'], 'Open the Stall': ['neon', '#ffb347'],
  'Dawn Inspection': ['lamps', '#9e2438'],
};
export function nodeFlavor(node) {
  const names = (Object.hasOwn(NODE_FLAVOR, node?.type) ? NODE_FLAVOR[node.type] : null) || [NODE_TYPES[node?.type]?.name || 'Night Market'];
  const ti = Number.isFinite(node?.tier) ? Math.trunc(node.tier) : 0;
  const ii = Number.isFinite(node?.idx) ? Math.trunc(node.idx) : 0;
  return names[(((ti * 5 + ii * 2) % names.length) + names.length) % names.length]; // tier step 5 cycles every flavour: adjacent rooms never repeat a glyph
}
export function nodeIcon(node) {
  return (FLAVOR_STYLE[nodeFlavor(node)] || [NODE_TYPES[node?.type]?.icon || 'lantern'])[0];
}
export function nodeColor(node) {
  return (FLAVOR_STYLE[nodeFlavor(node)] || [null, NODE_COLORS[node?.type] || '#ffb347'])[1];
}

// The one thick gold road: the richest next stop (relic > market > boss >
// regular > rest > stall). Other pickable roads stay thin and pale, so the
// route has a single obvious direction at thumbnail size.
export function isPrimaryNode(run, node) { return !!node && !!run && node.tier === run.tier + 1 && primaryNextNode(run) === node; }
export function primaryNextNode(run) {
  if (!run || !Array.isArray(run.map)) return null;
  const next = Array.isArray(run.map[run.tier + 1]) ? run.map[run.tier + 1] : []; // forged map row never throws
  const rank = { challenge: 6, market: 5, boss: 4, regular: 3, shelter: 2, stall: 1, open: 0 };
  return next.reduce((a, n) => (!a || (rank[n.type] || 0) > (rank[a.type] || 0) ? n : a), null);
}

export function drawMap(ctx, G) {
  const { run, t } = G;
  const shot = !!G.shot;
  drawBackground(ctx, W, H, t, { dim: shot ? 0.5 : 0.38, calm: true });
  // Thumbnail headline: the route itself in three beats. The full
  // quantity line belongs to the cover/atlas; here it only shrank type.
  panel(ctx, 316, 52, 648, 92, 'rgba(16,12,38,0.92)', 'rgba(255,190,120,0.45)');
  text(ctx, 'ONE NIGHT ROUTE', 640, 80, 34, '#ffe9bf');
  const mapQuantity = shot ? `${runStops(run)} STOPS · ${Math.ceil(runStops(run) / 4)} ACTS · DAWN BOSS` : quantityLabelFor(run);
  text(ctx, mapQuantity, 640, 112, fitFontSize(ctx, mapQuantity, 620, 20), '#ffd93d');
  if (!shot) text(ctx, 'Gold road = recommended next stop. Pick a glowing room — every road ends at the Dawn Inspection.',
    640, 134, 13, 'rgba(240,235,255,0.92)', 'center', 600);
  if (shot) { // cross-shot stage: same run, earlier than relic/cover/atlas
    ctx.fillStyle = '#ffd93d'; rr(ctx, 982, 66, 252, 34, 17); ctx.fill();
    text(ctx, `STOP ${run.tier + 1}/${runStops(run)} · DECK ${run.deck.length} · RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`, 1108, 84, 14.5, '#4a2c05', 'center', 900);
  }

  // three act bands: Lantern Row -> Smoke Alley -> Dawn Gate
  ACTS.forEach((act, i) => {
    const x0 = 72 + i * 376;
    ctx.fillStyle = ['rgba(255,150,80,0.07)', 'rgba(150,130,255,0.07)', 'rgba(90,200,160,0.08)'][i];
    rr(ctx, x0, 158, 360, 448, 18); ctx.fill();
    ctx.strokeStyle = ['rgba(255,170,100,0.20)', 'rgba(170,150,255,0.20)', 'rgba(110,220,180,0.22)'][i];
    ctx.lineWidth = 1.4; rr(ctx, x0, 158, 360, 448, 18); ctx.stroke(); // act columns read as three districts
    // scalloped awning lip: each act is a market district, not a flat panel
    ctx.save(); rr(ctx, x0, 158, 360, 448, 18); ctx.clip();
    for (let sx = x0 + 14; sx < x0 + 360; sx += 28) {
      ctx.fillStyle = ((sx - x0) / 28) % 2 ? 'rgba(255,246,230,0.13)' : 'rgba(20,12,30,0.16)';
      ctx.beginPath(); ctx.arc(sx, 158, 14, 0, Math.PI); ctx.fill();
    }
    ctx.restore();
    text(ctx, act.name.toUpperCase(), x0 + 16, 174, shot ? 14.5 : 12.5, 'rgba(255,233,191,0.95)', 'left');
    text(ctx, act.stops.toUpperCase(), x0 + 344, 598, shot ? 11.5 : 11, 'rgba(240,235,255,0.66)', 'right', 700); // stops label at band foot, clear of challenge tags
    if (i < 2) { // chevron gate between acts: the night moves left to right
      const gx = x0 + 368, gy = 382;
      ctx.strokeStyle = 'rgba(255,220,170,0.5)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(gx - 6, gy - 13); ctx.lineTo(gx + 6, gy); ctx.lineTo(gx - 6, gy + 13); ctx.stroke();
    }
  });
  // edges (gold = the exact road already travelled)
  const visitedSet = new Set(run.visited || []);
  for (let tier = 0; tier < run.map.length - 1; tier++) {
    for (const a of run.map[tier]) {
      for (const b of run.map[tier + 1]) {
        const pa = mapNodePos(run, a), pb = mapNodePos(run, b);
        const travelled = visitedSet.has(`${a.tier}:${a.idx}`) && visitedSet.has(`${b.tier}:${b.idx}`);
        const current = (run.visited || [])[run.visited.length - 1];
        const pickable = `${a.tier}:${a.idx}` === current && b.tier === run.tier + 1;
        const primary = pickable && primaryNextNode(run) === b;
        // dark casing under the gold road so it survives node overlap
        if (primary || travelled) {
          ctx.strokeStyle = 'rgba(10,6,24,0.85)'; ctx.lineWidth = primary ? 19 : 10;
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + 26, pb.x, pb.y);
          ctx.stroke();
        }
        const farFuture = tier > run.tier + 1; // deeper branches fade by distance: crossings stop competing
        ctx.strokeStyle = primary ? '#ffd93d' : pickable ? 'rgba(255,217,61,0.40)'
          : travelled ? 'rgba(214,150,74,0.72)' : farFuture ? (shot ? 'rgba(220,210,255,0.07)' : 'rgba(220,210,255,0.14)')
          : (shot ? 'rgba(220,210,255,0.10)' : 'rgba(220,210,255,0.30)'); // future edges traceable but quiet; one gold road owns the eye
        ctx.lineWidth = primary ? 14.5 : pickable ? 3.6 : travelled ? 5.4 : farFuture ? (shot ? 1.6 : 2.0) : (shot ? 2.2 : 2.8);
        ctx.setLineDash(pickable && !primary ? [7, 6] : []); // future roads solid-faint so branches trace; only rival picks dash
        ctx.lineDashOffset = primary ? -t * 46 : 0;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + 26, pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
        if (primary) { // arrowhead: the one road direction, unmissable
          const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
          const ax = pb.x - Math.cos(ang) * 52, ay = pb.y - Math.sin(ang) * 52;
          ctx.fillStyle = '#ffd93d';
          ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
          ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, -8.5); ctx.lineTo(-8, 8.5);
          ctx.closePath(); ctx.fill(); ctx.restore();
          // twin chevrons mid-road: direction reads even where nodes overlap the line
          for (const f of [0.38, 0.58]) {
            const cx2 = pa.x + (pb.x - pa.x) * f, cy2 = pa.y + (pb.y - pa.y) * f + 26 * 2 * f * (1 - f);
            ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(ang);
            ctx.strokeStyle = '#4a2c05'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(5, 0); ctx.lineTo(-6, 8); ctx.stroke();
            ctx.restore();
          }
        }
      }
    }
  }
  ctx.setLineDash([]);

  const deferredPills = []; // reward pills draw after every node, never under one
  let deferredNext = null; // NEXT pill likewise: later tiers must not paint over it
  run.map.forEach((nodes, tier) => {
    nodes.forEach((node) => {
      const p = mapNodePos(run, node);
      const def = NODE_TYPES[node.type];
      const isNext = tier === run.tier + 1;
      const isDone = tier <= run.tier;
      const r = node.type === 'boss' ? (shot ? 60 : 48) : (shot ? 37 : 33) + (isPrimaryNode(run, node) && shot ? 5 : 0); // shot nodes breathe; boss huge but inside the frame
      const isPrimary = isNext && primaryNextNode(run) === node;
      const futureNode = tier > run.tier + 1 && node.type !== 'boss';
      ctx.globalAlpha = futureNode && shot ? 0.55 : (isNext && !isPrimary && shot ? 0.88 : 1); // future rooms recede; gold road owns the eye
      if (isNext) {
        const pulse = isPrimary ? 0.7 + 0.3 * Math.sin(t * 4.4) : 0.32;
        ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
        ctx.lineWidth = isPrimary ? 4.5 : 2.4;
        circle(ctx, p.x, p.y, r + 9 + (isPrimary ? Math.sin(t * 4.4) * 2.4 : 0)); ctx.stroke();
        if (isPrimary) {
          drawLantern(ctx, p.x - r - 20, p.y - r - 18, 12, '#ffb347', t, node.idx * 2 + tier);
          const nextY = Math.max(152, p.y - r - 56); // NEXT pill centred above the gold node, arrow down at it; NEXT pill never hides under the title panel
          deferredNext = { x: p.x - 34, y: nextY }; // drawn after all nodes: the next act's first room overlaps this corner
        }
      }
      ctx.fillStyle = 'rgba(4,2,12,0.52)';
      ellipse(ctx, p.x, p.y + r + 3, r * 0.82, 7); ctx.fill(); // node contact shadow
      if (node.type === 'boss') { // boss glow: the destination pulls the eye
        const bg2 = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, r + 42);
        bg2.addColorStop(0, 'rgba(200,80,80,0.22)'); // boss glow muted: destination, not a second focal
        bg2.addColorStop(1, 'rgba(255,90,90,0)'); // real gradient falloff, not a solid disc
        ctx.fillStyle = bg2; circle(ctx, p.x, p.y, r + 42); ctx.fill();
      }
      const grad = ctx.createRadialGradient(p.x - 10, p.y - 12, 4, p.x, p.y, r + 6);
      // The gold-road token deepens instead of lightening: pale food glyphs
      // (dumplings, mango) must not wash out on their own pale room colour.
      grad.addColorStop(0, isDone ? '#5a5470' : shade(nodeColor(node), isPrimary ? -16 : node.type === 'boss' ? 6 : 40));
      grad.addColorStop(1, isDone ? '#35304a' : shade(nodeColor(node), isPrimary ? -42 : 0));
      ctx.fillStyle = grad;
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.fill();
      if (futureNode && shot) { // future rooms desaturate; gold road + boss keep the saturation
        ctx.fillStyle = 'rgba(26,22,52,0.5)'; // future rooms desaturate in shot frame, labels stay traceable
        nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.fill();
      }
      ctx.strokeStyle = isNext ? '#ffd93d' : 'rgba(255,240,220,0.65)';
      ctx.lineWidth = isNext ? 3.4 : 2;
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.stroke();
      // silhouette tag: room type readable before the label is
      // fewer labels: type tag only where it changes the decision
      const shapeTag = { challenge: 'CHALLENGE', boss: 'BOSS' }[node.type];
      if (shapeTag) {
        ctx.font = `900 10px ${FONT}`;
        const tw = ctx.measureText(shapeTag).width + 14;
        ctx.fillStyle = 'rgba(14,10,32,0.94)';
        rr(ctx, p.x - tw / 2, p.y - r - 20, tw, 18, 9); ctx.fill();
        ctx.strokeStyle = nodeColor(node); ctx.lineWidth = 1.2;
        rr(ctx, p.x - tw / 2, p.y - r - 20, tw, 18, 9); ctx.stroke();
        text(ctx, shapeTag, p.x, p.y - r - 11, 10, '#ffe9bf');
      }
      // stall awning stripes over the node: a room, not a plain token
      ctx.save();
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.clip();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,246,230,0.20)' : 'rgba(20,12,30,0.12)';
        ctx.fillRect(p.x - r + (2 * r / 6) * i, p.y - r, 2 * r / 6, r * 0.42);
      }
      const nodeShade = ctx.createLinearGradient(0, p.y - r, 0, p.y + r);
      nodeShade.addColorStop(0, 'rgba(255,255,255,0.20)');
      nodeShade.addColorStop(0.55, 'rgba(255,255,255,0)');
      nodeShade.addColorStop(1, 'rgba(8,4,18,0.34)');
      ctx.fillStyle = nodeShade; ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
      ctx.restore();
      ctx.globalAlpha = (futureNode && shot ? 0.62 : (isNext && !isPrimary && shot ? 0.88 : 1)) * (isDone ? 0.6 : 1);
      // inspector fills his star: boss is a person, not a badge
      if (node.type === 'boss') { // inspector clipped inside his star: a bust filling the token, legs never spill onto the label
        ctx.save();
        nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.clip();
        drawPerson(ctx, p.x, p.y + 38, 0.98, { type: 'boss', look: 9, hue: 220, build: 1, mood: 'stern', patience: 4 }, t);
        ctx.restore();
      }
      else {
        { // dark disc behind every glyph: pale food icons (mango, egg)
          // read as blank ovals on saturated tokens without it
          ctx.fillStyle = isPrimary ? 'rgba(24,16,40,0.88)' : 'rgba(24,16,40,0.42)';
          circle(ctx, p.x, p.y + 3, r * 0.72); ctx.fill();
          ctx.strokeStyle = isPrimary ? 'rgba(255,240,200,0.5)' : 'rgba(255,240,200,0.28)'; ctx.lineWidth = 1.6;
          circle(ctx, p.x, p.y + 3, r * 0.72); ctx.stroke();
        }
        drawIcon(ctx, nodeIcon(node), p.x, p.y + 3, r * (isPrimary ? 0.66 : 0.74)); // glyph inside the dark disc, never covering it edge to edge
      }
      ctx.globalAlpha = futureNode && shot ? 0.62 : (isNext && !isPrimary && shot ? 0.88 : 1);
      // type badge: silhouette + glyph, decision readable without the label
      {
        const badgeIcon = { stall: 'bowl', challenge: 'flame', market: 'scale', shelter: 'tarp', regular: 'menu', open: 'lantern', boss: 'stamp' }[node.type];
        ctx.fillStyle = 'rgba(16,12,38,0.94)';
        circle(ctx, p.x + r - 5, p.y + r - 5, 12.5); ctx.fill();
        ctx.strokeStyle = nodeColor(node); ctx.lineWidth = 1.8;
        circle(ctx, p.x + r - 5, p.y + r - 5, 12.5); ctx.stroke();
        drawIcon(ctx, badgeIcon, p.x + r - 5, p.y + r - 5, 9);
      }
      if (isDone) text(ctx, '✓', p.x + r - 4, p.y - r + 6, 20, '#57c785');
      if (`${tier}:${node.idx}` === (run.visited || [])[run.visited.length - 1]) {
        // Clamp inside the act band so the marker never sits on the act title.
        const hereX = Math.max(122, Math.min(W - 122, p.x));
        const hereY = Math.max(186, p.y - r - 34);
        ctx.fillStyle = 'rgba(24,18,48,0.95)'; // dark HERE pill: NEXT gold stays the one focal
        rr(ctx, hereX - 56, hereY, 112, 22, 11); ctx.fill();
        ctx.strokeStyle = 'rgba(255,243,223,0.75)'; ctx.lineWidth = 1.6;
        rr(ctx, hereX - 56, hereY, 112, 22, 11); ctx.stroke();
        text(ctx, 'YOU ARE HERE', hereX, hereY + 11, 11.5, '#fff3df');
        ctx.fillStyle = 'rgba(24,18,48,0.95)';
        ctx.beginPath(); ctx.moveTo(p.x - 7, hereY + 22); ctx.lineTo(p.x + 7, hereY + 22); ctx.lineTo(p.x, hereY + 33); ctx.closePath(); ctx.fill();
      }
      const future = tier > run.tier + 1;
      ctx.globalAlpha = future && node.type !== 'boss' ? (shot ? 0.68 : 0.5) : 1;
      // Shot frame: rooms read by shape+icon; words only where the
      // decision is (here / next / boss). 24 tiny labels read as noise
      // at thumbnail size and buried the one gold road.
      const labelled = !shot || isPrimary || node.type === 'boss';
      if (shot && !labelled) {
        const typeWord = { stall: '+ CARD', challenge: 'RELIC', market: 'BUY', shelter: '+ FRESH', regular: 'RELIC', open: '+ CARD' }[node.type]; // challenge reward pill: every room states its prize // reward-only pill: shape + badge + legend already name the room, pills stop colliding
        if (typeWord) {
          ctx.font = `900 10.5px ${FONT}`;
          const tw2 = ctx.measureText(typeWord).width + 13;
          // Future rooms stay quiet; only the gold road gets loud labels.
          ctx.fillStyle = future ? 'rgba(12,8,28,0.32)' : 'rgba(12,8,28,0.88)'; // future labels recede behind the gold road
          rr(ctx, p.x - tw2 / 2, p.y + r + 3, tw2, 17, 8.5); ctx.fill();
          text(ctx, typeWord, p.x, p.y + r + 12, 10.5,
            future ? 'rgba(242,233,255,0.58)' : 'rgba(242,233,255,0.96)'); // future reward words quieter, still traceable
        }
      }
      if (labelled) {
        ctx.font = `800 ${shot ? 13 : 10.5}px ${FONT}`;
        const labelW = ctx.measureText(nodeLabel(node)).width + 16;
        ctx.fillStyle = 'rgba(12,8,28,0.85)';
        const labelX = Math.max(labelW / 2 + 8, Math.min(W - labelW / 2 - 8, p.x));
        rr(ctx, labelX - labelW / 2, p.y + r + 4, labelW, shot ? 22 : 17, 9); ctx.fill();
        text(ctx, nodeLabel(node), labelX, p.y + r + (shot ? 15.5 : 13), shot ? 13 : 10.5, isPrimary ? '#ffd93d' : '#f2e9ff');
      }
      // reward pill only for the rooms you can pick next (and the boss)
      const reward = (isPrimary || node.type === 'boss') ? nodeRewardLabel(node, run) : '';
      ctx.font = `800 ${shot ? 13 : 10.5}px ${FONT}`;
      const rw = reward ? ctx.measureText(reward).width + 22 : 0;
      if (reward && shot) {
        deferredPills.push({ x: Math.max(rw / 2 + 10, Math.min(W - rw / 2 - 10, p.x)), y: p.y + r + (node.type === 'boss' ? 34 : 29), w: rw, label: reward, hot: isNext, primary: isPrimary }); // boss pill under its label, clear of the market node
      } else if (reward) {
        const rx = p.x;
        ctx.fillStyle = isNext ? 'rgba(70,45,8,0.97)' : 'rgba(18,14,40,0.92)';
        rr(ctx, rx - rw / 2, p.y + r + (shot ? 29 : 24), rw, shot ? 23 : 20, 10); ctx.fill();
        ctx.strokeStyle = isNext ? '#ffd93d' : 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.2;
        rr(ctx, rx - rw / 2, p.y + r + (shot ? 29 : 24), rw, shot ? 23 : 20, 10); ctx.stroke();
        text(ctx, reward, rx, p.y + r + (shot ? 41 : 34), shot ? 12.5 : 10.5, isPrimary ? '#ffe9bf' : 'rgba(240,235,255,0.9)');
      }
      ctx.globalAlpha = 1;
    });
  });

  if (deferredNext) {
    ctx.fillStyle = '#ffd93d'; rr(ctx, deferredNext.x, deferredNext.y, 68, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(74,44,5,0.65)'; ctx.lineWidth = 1.4;
    rr(ctx, deferredNext.x, deferredNext.y, 68, 22, 11); ctx.stroke();
    text(ctx, 'NEXT ▼', deferredNext.x + 34, deferredNext.y + 11, 12.5, '#4a2c05', 'center', 900);
  }
  for (const pill of deferredPills) {
    ctx.fillStyle = pill.hot ? 'rgba(70,45,8,0.97)' : 'rgba(18,14,40,0.94)';
    rr(ctx, pill.x - pill.w / 2, pill.y, pill.w, 23, 10); ctx.fill();
    ctx.strokeStyle = pill.hot ? '#ffd93d' : 'rgba(255,220,170,0.45)'; ctx.lineWidth = 1.4;
    rr(ctx, pill.x - pill.w / 2, pill.y, pill.w, 23, 10); ctx.stroke();
    text(ctx, pill.label, pill.x, pill.y + 12, 13.5, pill.primary ? '#ffe9bf' : 'rgba(240,235,255,0.95)');
  }

  // bottom strip: relics + deck summary
  panel(ctx, 90, 616, 1100, 78, 'rgba(16,12,38,0.88)');
  text(ctx, 'RELICS', 116, 638, 11, 'rgba(230,225,255,0.8)', 'left');
  drawRelics(ctx, run, 112, 646, 640, true);
  text(ctx, shot ? `DECK ${run.deck.length} · POOL ${CONTENT_COUNTS.cards} · FUSED DISHES STAY ALL NIGHT`
      : `Your deck: ${run.deck.length} cards (pool ${CONTENT_COUNTS.cards}) · A = atlas · fused dishes stay all night`,
    1168, shot ? 646 : 640, shot ? 15 : 13, '#e9e2ff', 'right', shot ? 800 : 600);
  if (shot) { // shape legend drawn with the real node silhouettes (REST is an arch, not a triangle)
    const legend = [['stall', 'STALL'], ['challenge', 'CHALLENGE'], ['market', 'MARKET'], ['shelter', 'REST'], ['regular', 'REGULAR'], ['boss', 'BOSS']];
    ctx.font = `750 12.5px ${FONT}`;
    const widths = legend.map(([, label]) => 24 + ctx.measureText(label).width + 16);
    let lx2 = 1168 - widths.reduce((a, b) => a + b, 0);
    legend.forEach(([type, label], i) => {
      ctx.fillStyle = nodeColor({ type });
      nodeShapePath(ctx, nodeShape({ type }), lx2 + 9, 672, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,220,0.65)'; ctx.lineWidth = 1.2;
      nodeShapePath(ctx, nodeShape({ type }), lx2 + 9, 672, 8); ctx.stroke();
      text(ctx, label, lx2 + 22, 672, 12.5, 'rgba(242,233,255,0.82)', 'left', 750);
      lx2 += widths[i];
    });
  }
  if (!shot) text(ctx, 'Click a glowing room. A = atlas · D = deck · P = pause · M = mute',
    1168, 666, 12, 'rgba(240,235,255,0.7)', 'right', 600);
  drawTopBar(ctx, G);
}

// ---------------------------------------------------------------- atlas
export function atlasSummary() {
  const kinds = {};
  for (const id of CARD_IDS) kinds[CARDS[id].kind] = (kinds[CARDS[id].kind] || 0) + 1;
  return { ...CONTENT_COUNTS, kinds };
}
export function drawAtlas(ctx, G) {
  const t = G.t;
  drawBackground(ctx, W, H, t, { dim: 0.5, calm: true });
  panel(ctx, 54, 42, 1172, 636, 'rgba(16,12,38,0.97)', 'rgba(255,205,110,0.55)');
  text(ctx, 'NIGHT MARKET ATLAS', 640, 78, 36, '#ffe9bf');
  text(ctx, quantityLabelFor(G.run), 640, 110, 20, '#ffd93d');
  text(ctx, G.shot === 'atlas' ? `FINAL · STOP ${runStops(G.run)}/${runStops(G.run)} · DECK ${G.run.deck.length} · RELICS ${G.run.relics.length}/${CONTENT_COUNTS.relics} · ${CONTENT_COUNTS.recipes} NAMED RECIPES` : `${CONTENT_COUNTS.recipes} NAMED RECIPES · 3 BOSS PHASES · FUSED DISHES STAY IN YOUR MENU`, 640, 134, 14, 'rgba(240,235,255,0.92)');
  const sum = atlasSummary();
  // Visual atlas, not a text list: every column proves its count with
  // the actual objects (card art, relic icons, customer faces, event
  // glyphs) so the scale reads at thumbnail size before any word does.
  const heads = [ // shown-of-total: the sample never pretends to be the whole pool
    ['MENU CARDS', sum.cards, '12 shown · in the pool'],
    ['RELICS', sum.relics, 'all 27 shown'],
    ['CUSTOMERS', sum.customers, '8 shown · in the queue'],
    ['NIGHT EVENTS', sum.events, 'all 12 shown'],
  ];
  heads.forEach(([title, big, sub], i) => {
    const x = 86 + i * 292;
    panel(ctx, x, 158, 268, 356, 'rgba(24,18,50,0.95)',
      'rgba(255,190,120,0.4)'); // four equal columns; the ledger strip is the one gold focal
    // muted column accent: cards/relics/customers/events tell apart at a
    // glance without competing with the gold dawn ledger below
    ctx.fillStyle = ['rgba(87,199,133,0.55)', 'rgba(255,190,90,0.55)',
      'rgba(120,180,255,0.55)', 'rgba(199,125,255,0.55)'][i];
    rr(ctx, x + 18, 166, 232, 5, 2.5); ctx.fill();
    text(ctx, title, x + 134, 182, 17, '#ffe9bf'); // four equal columns, one title colour
    text(ctx, String(big), x + 134, 216, 40, '#ffffff');
    text(ctx, sub, x + 134, 248, 13, 'rgba(240,235,255,0.9)', 'center', 700);
  });
  // cards: twelve real card faces (icon + kind colour) + kind census
  {
    const x = 86;
    const sample = ['chili', 'pork', 'shrimp', 'mango', 'fan', 'blueflame', 'chilioil', 'honey', 'dumplings', 'platter', 'bigwok', 'luckycat'];
    sample.forEach((id, i) => {
      const tx = x + 22 + (i % 4) * 58, ty = 262 + Math.floor(i / 4) * 62;
      ctx.fillStyle = 'rgba(5,3,14,0.5)'; rr(ctx, tx + 2, ty + 3, 54, 60, 8); ctx.fill();
      ctx.fillStyle = '#fff6e6'; rr(ctx, tx, ty, 54, 60, 8); ctx.fill();
      ctx.strokeStyle = KIND_COLORS[CARDS[id].kind]; ctx.lineWidth = 3;
      rr(ctx, tx, ty, 54, 60, 8); ctx.stroke();
      ctx.fillStyle = KIND_COLORS[CARDS[id].kind]; rr(ctx, tx, ty, 54, 13, 6); ctx.fill();
      const win = ctx.createRadialGradient(tx + 27, ty + 36, 3, tx + 27, ty + 36, 32);
      win.addColorStop(0, '#4a3568'); win.addColorStop(1, '#1d1438');
      ctx.fillStyle = win; rr(ctx, tx + 4, ty + 16, 46, 40, 6); ctx.fill();
      drawIcon(ctx, CARDS[id].icon, tx + 27, ty + 36, 19); // atlas card faces fill their cells
    });
    text(ctx, `${sum.kinds.ingredient} ingredients · ${sum.kinds.fire} fire · ${sum.kinds.seasoning} seasoning`, x + 134, 466, 12.5, 'rgba(242,233,255,0.95)', 'center', 750);
    text(ctx, `${sum.kinds.signature} signature · ${sum.kinds.equipment} equipment`, x + 134, 488, 12.5, 'rgba(242,233,255,0.95)', 'center', 750);
  }
  // relics: all 27 icons, owned ones ringed gold
  {
    const x = 378;
    RELIC_IDS.forEach((id, i) => {
      const cx = x + 36 + (i % 6) * 40, cy = 282 + Math.floor(i / 6) * 44;
      const owned = (G.run?.relics || []).includes(id);
      ctx.fillStyle = owned ? 'rgba(90,58,10,0.98)' : 'rgba(42,32,74,0.92)';
      circle(ctx, cx, cy, 20); ctx.fill();
      ctx.strokeStyle = owned ? '#ffd93d' : 'rgba(255,205,130,0.4)';
      ctx.lineWidth = owned ? 2.6 : 1.4;
      circle(ctx, cx, cy, 20); ctx.stroke();
      ctx.globalAlpha = owned ? 1 : 0.92;
      drawIcon(ctx, RELICS[id].icon, cx, cy, 19); // relic glyphs fill their cells
      ctx.globalAlpha = 1;
    });
    text(ctx, 'gold ring = already yours', x + 134, 488, 12.5, 'rgba(255,233,191,0.92)', 'center', 750);
  }
  // customers: eight real faces with craving dots, +8 more named by count
  {
    const x = 670;
    Object.values(CUSTOMERS).slice(0, 8).forEach((c, i) => {
      const cx = x + 40 + (i % 4) * 64, cy = 292 + Math.floor(i / 4) * 94; // name plates clear of the next row's heads
      drawPerson(ctx, cx, cy, 0.46, { ...c, type: 'cust', look: i * 7 + 3, mood: i % 3 === 0 ? 'delighted' : 'waiting', patience: 4 }, t);
      ctx.fillStyle = TAGS[c.craving].color;
      circle(ctx, cx + 25, cy - 26, 7.5); ctx.fill(); // craving dot beside the shoulder, clear of hair and name plate
      ctx.strokeStyle = 'rgba(20,12,30,0.8)'; ctx.lineWidth = 1.6;
      circle(ctx, cx + 25, cy - 26, 7.5); ctx.stroke();
      // Name plate under the shoes, clear of the next row's heads.
      const custName = c.name.split(' ').pop();
      ctx.font = `800 13px ${FONT}`;
      const nameW = ctx.measureText(custName).width + 14;
      ctx.fillStyle = 'rgba(12,8,28,0.88)';
      rr(ctx, cx - nameW / 2, cy + 37, nameW, 19, 9.5); ctx.fill();
      text(ctx, custName, cx, cy + 47, 13, 'rgba(242,233,255,0.97)', 'center', 800);
    });
    text(ctx, `+ ${sum.customers - 8} more in the queue`, x + 134, 488, 12.5, 'rgba(255,233,191,0.92)', 'center', 750);
  }
  // events: glyph + short title, two columns of six
  {
    const x = 962;
    const glyphs = { critic_visit: 'platter', rain: 'tarp', influencer: 'neon', festival: 'lantern', combo_rush: 'bell', heatwave: 'flame', blackout: 'charcoal', wedding: 'mango', exam_night: 'menu', typhoon: 'fan', food_tour: 'scale', midnight_sale: 'jar' };
    EVENTS.forEach((e, i) => {
      const ex = x + 12 + (i % 2) * 130, ey = 272 + Math.floor(i / 2) * 38;
      ctx.fillStyle = 'rgba(42,32,74,0.92)'; circle(ctx, ex + 15, ey, 17.5); ctx.fill();
      ctx.strokeStyle = 'rgba(255,205,130,0.5)'; ctx.lineWidth = 1.4;
      circle(ctx, ex + 15, ey, 17.5); ctx.stroke();
      drawIcon(ctx, glyphs[e.id] || 'lantern', ex + 15, ey, 16.5); // event glyphs fill their discs
      const short = e.title.replace('The Critic Is Coming', 'Critic Visit').replace('Lantern Festival', 'Festival').replace('Combo Rush Hour', 'Combo Rush').replace('Lantern Blackout', 'Blackout').replace('Wedding Banquet', 'Wedding').replace('Food Tour Stop', 'Food Tour').replace('Midnight Sale', 'Sale Night').replace('Heatwave Night', 'Heatwave').replace('Exam Night', 'Exam Night');
      text(ctx, short, ex + 36, ey, fitFontSize(ctx, short, 90, 13.5, 800), 'rgba(242,233,255,0.96)', 'left', 800);
    });
    text(ctx, 'one may strike each shift', x + 134, 496, 12.5, 'rgba(255,233,191,0.96)', 'center', 750);
  }
  if (G.shot === 'atlas') {
    // dawn ledger strip: atlas + settlement in one frame, real run numbers
    const run = G.run;
    panel(ctx, 86, 528, 1108, 116, 'rgba(52,34,8,0.97)', '#ffd93d');
    text(ctx, 'DAWN LEDGER — PERMIT APPROVED ★★★', 640, 554, 22, '#ffe9bf');
    const ledgerLine = `SERVED ${run.stats.served} · FUSED ${run.stats.fused} · GOLD ${run.gold} · REP ${run.rep}/${run.maxRep} · FRESH ${run.fresh}/${run.maxFresh} · DECK ${run.deck.length} · RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`;
    // Ledger text stays left of the phase pips: the pips must never paint
    // over DECK / RELICS at the end of the line.
    text(ctx, ledgerLine, 340, 588, fitFontSize(ctx, ledgerLine, 500, 16, 850),
      '#ffffff', 'center', 850);
    text(ctx, 'DAWN BOSS · 3 PHASES · FINAL TASTE PASSED',
      340, 618, 15, 'rgba(255,240,220,0.95)', 'center', 800);
    BOSS_PHASES.forEach((ph, i) => { // phase pips: appetite + phase name, from the real boss data
      const px = 624 + i * 54;
      ctx.fillStyle = '#3fae62'; circle(ctx, px, 604, 18); ctx.fill();
      ctx.strokeStyle = '#ffe9bf'; ctx.lineWidth = 2; circle(ctx, px, 604, 18); ctx.stroke();
      text(ctx, String(ph.appetite), px, 605, 15, '#ffffff', 'center', 900);
      text(ctx, ph.name.replace(/^Phase \d+ · /, '').replace(' Check', '').replace('Ledger ', '').toUpperCase(),
        px, 630, 10.5, 'rgba(255,240,220,0.92)', 'center', 850); // phase names readable, inside the ledger panel
      if (i < 2) text(ctx, '→', px + 28, 605, 15, '#ffe9bf', 'center', 900);
    });
    // Boss live proof: dawn window, inspector close-up, APPROVED stamp —
    // the final fight is a scene, not a line of ledger text.
    // boss climax scene: dawn window frame, queue silhouettes, steam pots
    ctx.save();
    rr(ctx, 940, 532, 214, 106, 10); ctx.clip(); // dawn scene clipped inside its window
    const dawnG = ctx.createRadialGradient(992, 578, 6, 992, 578, 82);
    dawnG.addColorStop(0, 'rgba(255,224,160,0.95)');
    dawnG.addColorStop(0.55, 'rgba(255,170,100,0.45)');
    dawnG.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = dawnG; circle(ctx, 992, 578, 82); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; circle(ctx, 984, 588, 22); ctx.fill(); // sun disc clear of the inspector
    for (const qx of [970, 994]) { // queue silhouettes with dawn rim light, not black blobs
      ctx.fillStyle = 'rgba(38,26,58,0.85)'; circle(ctx, qx, 606, 10); ctx.fill(); rr(ctx, qx - 11, 614, 22, 18, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,150,0.75)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(qx, 606, 10, -0.9, 0.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(qx + 11, 618); ctx.lineTo(qx + 11, 630); ctx.stroke();
    }
    drawSteam(ctx, 982, 600, 56, t, 1.1);
    // Inspector inside the window: hat, raised stamp arm and clipboard all
    // clear of the right frame edge (a clipped boss reads as a crop error).
    drawPerson(ctx, 1064, 618, 0.9, { type: 'boss', look: 9, hue: 220, build: 1, mood: 'delighted', patience: 4 }, t); // inspector close-up fills the dawn window
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,160,0.75)'; ctx.lineWidth = 3;
    rr(ctx, 940, 532, 214, 106, 10); ctx.stroke(); // boss scene window: inspector close-up, no divider through his arm
    ctx.save(); ctx.translate(856, 606); ctx.rotate(-0.13); // stamp clear of ledger numbers, phase names and the window
    ctx.strokeStyle = '#3fae62'; ctx.lineWidth = 4;
    rr(ctx, -58, -16, 116, 32, 7); ctx.stroke();
    text(ctx, 'APPROVED', 0, 1, 20, '#3fae62', 'center', 900);
    ctx.restore();
  }
  if (G.shot !== 'atlas') {
  panel(ctx, 86, 532, 1108, 104, 'rgba(24,18,50,0.95)');
  text(ctx, 'ROUTE + BOSS PROOF', 640, 556, 16, '#ffd93d');
  text(ctx, ACTS.map((a) => a.name).join('  →  '), 640, 584, 15, '#ffe9bf');
  text(ctx, BOSS_PHASES.map((p, i) => `${i + 1}. ${p.name.replace(/^Phase \d+ · /, '')} (${p.appetite})`).join('   ·   '),
    640, 612, 14, 'rgba(240,235,255,0.94)');
  }
  if (!G.shot) text(ctx, 'Press A or Esc to close', 640, 662, 12, 'rgba(240,235,255,0.72)');
}

// ---------------------------------------------------------------- choices
export function drawChoiceCards(ctx, G, title, subtitle, cards, footer) {
  const { t } = G;
  drawBackground(ctx, W, H, t, { dim: 0.42, calm: true });
  // One title line, the quantity proof under it, one instruction line.
  // (No neon sign here: three stacked titles wasted the card height.)
  text(ctx, title, 640, 78, 31, '#ffe9bf');
  text(ctx, quantityLabelFor(G.run), 640, 104, 19, '#ffd93d');
  if (subtitle) text(ctx, subtitle, 640, 128, 13.5, 'rgba(240,235,255,0.92)', 'center', 600);
  const n = cards.length;
  const w = 224, h = 310;
  const gap = n <= 3 ? 252 : 240;
  const x0 = (W - (gap * (n - 1) + w)) / 2;
  const top = 182;
  // In the shop the signature dish is the one bright focal; the rest sit
  // a shade darker so the eye lands on the gold card first.
  const isShop = cards.some((c) => c.price != null);
  cards.forEach((entry, i) => {
    const x = x0 + i * gap;
    const y = top + (G.hoverCard === i ? -10 : 0);
    if (entry.sold) ctx.globalAlpha = 0.4;
    drawCard(ctx, entry.inst, x, y, w, h, {
      t, selected: G.hoverCard === i && !entry.sold,
      muted: isShop && cardDef(entry.inst).kind !== 'signature' && G.hoverCard !== i,
    });
    ctx.globalAlpha = 1;
    // synergy tag: why this card fits the deck you already built
    {
      const syn = synergyLabel(G.run, entry.inst);
      ctx.font = `900 11px ${FONT}`;
      const sw = ctx.measureText(syn).width + 22;
      ctx.fillStyle = isShop && cardDef(entry.inst).kind !== 'signature' ? 'rgba(24,32,30,0.82)' : 'rgba(16,42,34,0.96)';
      rr(ctx, x + w / 2 - sw / 2, y - 31, sw, 23, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(94,224,138,0.55)'; ctx.lineWidth = 1.3;
      rr(ctx, x + w / 2 - sw / 2, y - 31, sw, 23, 11); ctx.stroke();
      text(ctx, syn, x + w / 2, y - 19, 11, 'rgba(184,255,210,0.88)');
    }
    if (entry.price != null) {
      const afford = G.run.gold >= entry.price && !entry.sold;
      panel(ctx, x + w / 2 - 84, y + h + 10, 168, 48,
        afford && cardDef(entry.inst).kind === 'signature' ? 'rgba(60,40,8,0.94)' : 'rgba(34,28,48,0.92)',
        afford ? 'rgba(255,205,110,0.85)' : 'rgba(255,255,255,0.25)');
      text(ctx, entry.sold ? 'SOLD' : `\u{1FA99} ${entry.price} gold`, x + w / 2, y + h + 25, 15,
        afford ? '#ffd93d' : '#9a94ac');
      text(ctx, entry.sold ? 'already in your deck'
        : afford ? `after buying: ${G.run.gold - entry.price} gold left`
        : `need ${entry.price - G.run.gold} more gold`,
        x + w / 2, y + h + 44, 11.5, afford ? '#ffe9bf' : '#c47a68', 'center', 800);
    }
  });
  if (footer) text(ctx, footer, 640, 640, 13.5, 'rgba(240,235,255,0.85)', 'center', 600);
  drawTopBar(ctx, G);
  return cards.map((entry, i) => ({ x: x0 + i * gap, y: top - 10, w, h: h + 10 + (entry.price != null ? 60 : 0) })); // reward rect ends at the card foot: Skip below stays clickable
}

// ---------------------------------------------------------------- poster cover
// Shot-mode cover is a poster: ONE RULE banner, central ferment math with
// real numbers (Dumplings 11 + ferment 6 = 17, craving match +9 = 26),
// right-side ledger is drawn by drawBattle, scale footer + relic progress.
export function drawPosterCover(ctx, G) {
  const run = G.run;
  // ONE RULE banner under the title block, clear of intent cards (y>=96 sides)
  const bw = 560, bx = 640 - bw / 2, by = 48;
  const grad = ctx.createLinearGradient(0, by, 0, by + 96);
  grad.addColorStop(0, '#8a4608'); grad.addColorStop(1, '#5e2c04');
  ctx.save();
  ctx.shadowColor = 'rgba(5,3,14,0.55)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
  ctx.fillStyle = grad; rr(ctx, bx, by, bw, 96, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, 96, 16); ctx.stroke();
  const bannerGlow = ctx.createRadialGradient(640, by + 48, 40, 640, by + 48, 340);
  bannerGlow.addColorStop(0, 'rgba(255,190,80,0.20)'); bannerGlow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = bannerGlow;
  ctx.beginPath(); ctx.ellipse(640, by + 48, bw / 2 + 72, 86, 0, 0, Math.PI * 2); ctx.fill(); // elliptical glow: no rectangular halo edge around the one bright focal
  text(ctx, 'THE ONE RULE: KEPT CARDS FERMENT', 640, by + 24, 24, '#ffe9bf');
  ctx.font = `900 52px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('11 → 17 → 26', 640, by + 64);
  text(ctx, 'DUMPLINGS + FERMENT 6 · CRAVING MATCH', 640, by + 88, 14.5, '#ffd93d', 'center', 850); // subline legible at thumbnail
  // scale footer + relic progress row
  ctx.fillStyle = 'rgba(10,7,26,0.94)'; ctx.fillRect(0, 694, W, 26);
  ctx.fillStyle = 'rgba(255,205,110,0.5)'; ctx.fillRect(0, 694, W, 1.6);
  text(ctx, quantityLabelFor(run), 24, 707, 15, '#ffd93d', 'left', 900);
  text(ctx, `STOP ${run.tier + 1}/${runStops(run)} · DECK ${run.deck.length} · RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`, 1256, 707, 15, '#ffe9bf', 'right', 900);
  // owned relic icons as progress, right of footer label area
  (run.relics || []).filter((id) => Object.hasOwn(RELICS, id)).forEach((id, i) => { // forged/inherited relic id safe in footer
    const cx = 952 - i * 36;
    ctx.fillStyle = 'rgba(42,32,74,0.95)'; circle(ctx, cx, 707, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.8)'; ctx.lineWidth = 1.6; circle(ctx, cx, 707, 11); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, cx, 707, 8);
  });
}

// What a relic pairs with, in one line: the pick is a build decision,
// not three paragraphs competing at the same size.
export function relicSynergyLabel(id) {
  const map = {
    brass_ladle: 'PAIRS WITH FUSION', golden_wok: 'PAIRS WITH NAMED RECIPES',
    recipe_scroll: 'PAIRS WITH NAMED RECIPES', three_lamps: 'PAIRS WITH FUSION',
    iron_tongs: 'PAIRS WITH GRILL LANE', clay_jar: 'PAIRS WITH FERMENT',
    combo_bell: 'PAIRS WITH COMBO LANTERNS', dawn_stamp: 'PAIRS WITH THE DAWN BOSS',
    dawn_lantern: 'PAIRS WITH THE DAWN BOSS', jade_spoon: 'PAIRS WITH SIGNATURES',
    red_lantern: 'PAIRS WITH BIG HANDS', paper_menu: 'PAIRS WITH BIG HANDS',
    gold_chopsticks: 'PAIRS WITH CRAVING MATCHES', tip_jar: 'PAIRS WITH CRAVING MATCHES',
    rain_tarp: 'COVERS THE DESSERT LANE', old_scale: 'PAIRS WITH MARKETS',
    queue_rope: 'PAIRS WITH SLOW QUEUES', patience_clock: 'PAIRS WITH SLOW QUEUES',
    thermos: 'COVERS FRESHNESS', copper_kettle: 'COVERS FRESHNESS',
  };
  if (map[id]) return map[id];
  const tag = { chili_string: 'SPICY', sugar_jar: 'SWEET', spice_pouch: 'HOT', smoke_hook: 'SMOKY', fresh_basket: 'FRESH', fancy_ribbon: 'FANCY', cheap_ledger: 'CHEAP' }[id];
  return tag ? `PAIRS WITH ${tag} SERVES` : 'WORKS ALL NIGHT';
}

// The relic's number, in one line: the pick is arithmetic, not prose.
// Every value mirrors the relic text in data.js exactly.
export function relicValueLabel(id) {
  const map = {
    brass_ladle: '+2 / FUSION', red_lantern: '+1 FIRST-TURN FLAME',
    paper_menu: '+1 DRAW / TURN', clay_jar: 'FERMENT +1 MORE',
    gold_chopsticks: 'TIPS +50%', rain_tarp: 'DESSERT NEVER CLOSES',
    old_scale: 'SHOP PRICES -25%', chili_string: '+3 SPICY SERVES',
    sugar_jar: '+3 SWEET SERVES', queue_rope: '+1 PATIENCE',
    thermos: '+2 FRESH / SHIFT', three_lamps: 'FUSION DRAWS 1',
    combo_bell: '+12g / 3RD LANTERN', golden_wok: '+4 / NAMED RECIPE',
    dawn_stamp: '+4 / BOSS DISH', jade_spoon: '+3 SIGNATURES',
    iron_tongs: '+3 GRILL FUSIONS', copper_kettle: '+1 FRESH / SHIFT',
    spice_pouch: '+3 HOT SERVES', smoke_hook: '+3 SMOKY SERVES',
    fresh_basket: '+3 FRESH SERVES', fancy_ribbon: '+3 FANCY SERVES',
    cheap_ledger: '+3 CHEAP SERVES', tip_jar: '+4g / CUSTOMER',
    patience_clock: '+1 PATIENCE', recipe_scroll: '+2 / NAMED RECIPE',
    dawn_lantern: 'BOSS DISHES +3',
  };
  return Object.hasOwn(map, id) ? map[id] : 'WORKS ALL NIGHT';
}

// ---------------------------------------------------------------- relic choice
export function drawRelicChoice(ctx, G) {
  const run = G.run, t = G.t;
  drawBackground(ctx, W, H, t, { dim: 0.55 }); // background recedes; the three picks own the frame
  // foreground stall posts frame the picks: no dead dark margins
  for (const px of [86, 1194]) {
    const postG = ctx.createLinearGradient(px - 10, 0, px + 10, 0);
    postG.addColorStop(0, '#2c1a0e'); postG.addColorStop(0.45, '#6e4525'); postG.addColorStop(1, '#241408');
    ctx.fillStyle = postG; rr(ctx, px - 10, 120, 20, 470, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,140,0.30)'; ctx.lineWidth = 1.5; rr(ctx, px - 10, 120, 20, 470, 8); ctx.stroke();
    drawLantern(ctx, px, 168, 15, px < 640 ? '#ff5a47' : '#ffb347', t, px / 100);
    drawLantern(ctx, px, 470, 12, px < 640 ? '#ffb347' : '#ff8fb3', t, px / 90);
  }
  text(ctx, 'PICK A RELIC', 640, 72, 48, '#ffe9bf');
  text(ctx, `Challenge cleared · stop ${run.tier + 1} of ${runStops(run)} · deck ${run.deck.length} · you hold ${run.relics.length} of ${CONTENT_COUNTS.relics} · it works all night`, 640, 110, 16.5, 'rgba(240,235,255,0.94)', 'center', 650);
  const rects = [];
  (G.relicChoices || []).forEach((id, i) => {
    const x = 178 + i * 318, y = 132, w = 292, h = 392; // cards fill the frame, no dead side margins
    rects.push({ x, y, w, h });
    const hot = G.hoverCard === i;
    const focal = hot || (G.shot && i === 0);
    panel(ctx, x, y + (focal ? 0 : 6), w, h - (focal ? 0 : 6), focal ? 'rgba(74,48,10,0.97)' : 'rgba(20,15,42,0.94)',
      focal ? '#ffd93d' : 'rgba(255,190,120,0.28)'); // focal relic raised; the other two recede
    // pedestal glow + big modelled icon
    const glow = ctx.createRadialGradient(x + w / 2, y + 134, 8, x + w / 2, y + 134, 104);
    glow.addColorStop(0, focal ? 'rgba(255,205,110,0.62)' : 'rgba(255,205,110,0.34)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; circle(ctx, x + w / 2, y + 134, 104); ctx.fill();
    // pedestal: contact shadow and plinth first, icon modelled on top
    ctx.fillStyle = 'rgba(5,3,14,0.55)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + 210, 66, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = focal ? 'rgba(122,82,26,0.95)' : 'rgba(52,40,82,0.95)';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 56, y + 210); ctx.lineTo(x + w / 2 + 56, y + 210);
    ctx.lineTo(x + w / 2 + 43, y + 193); ctx.lineTo(x + w / 2 - 43, y + 193);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(42,32,74,0.95)'; circle(ctx, x + w / 2, y + 134, 70); ctx.fill();
    ctx.strokeStyle = focal ? '#ffd93d' : 'rgba(255,205,130,0.45)'; ctx.lineWidth = focal ? 2.6 : 1.8; circle(ctx, x + w / 2, y + 134, 70); ctx.stroke(); // one gold ring: the focal relic
    ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 134, 64, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
    ctx.save(); if (!focal) ctx.globalAlpha = 0.62; // non-focal icons recede; alpha restored below, never leaks into the next card
    drawIcon(ctx, RELICS[id].icon, x + w / 2, y + 134, focal ? 70 : 64); // focal relic modelled largest
    ctx.restore();
    if (focal) { // sparkle motes around the focal relic, deterministic in t
      ctx.fillStyle = 'rgba(255,217,61,0.9)';
      for (let k = 0; k < 7; k++) {
        const a = t * 0.9 + k * 0.9, rad = 74 + Math.sin(t * 2.4 + k * 1.7) * 7;
        const sx2 = x + w / 2 + Math.cos(a) * rad, sy2 = y + 134 + Math.sin(a) * rad * 0.72;
        ctx.save(); ctx.translate(sx2, sy2); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(1.8, -1.8); ctx.lineTo(6, 0); ctx.lineTo(1.8, 1.8);
        ctx.lineTo(0, 6); ctx.lineTo(-1.8, 1.8); ctx.lineTo(-6, 0); ctx.lineTo(-1.8, -1.8);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    if (focal) { // one recommended pick, named before the descriptions compete
      ctx.fillStyle = '#ffd93d'; rr(ctx, x + w / 2 - 66, y + 204, 132, 22, 11); ctx.fill();
      text(ctx, 'RECOMMENDED', x + w / 2, y + 215.5, 12, '#4a2c05', 'center', 900);
    }
    text(ctx, RELICS[id].name.toUpperCase(), x + w / 2, y + 240, 28, focal ? '#ffe9bf' : 'rgba(226,218,246,0.82)');
    // Description block ends well above the key pill even at three lines.
    text(ctx, relicSynergyLabel(id), x + w / 2, y + 258, 12.5,
      focal ? '#ffd93d' : 'rgba(255,233,191,0.72)', 'center', 900);
    wrapText(ctx, RELICS[id].text, x + w / 2, y + 279, w - 44, 20, 17.5,
      focal ? 'rgba(255,248,232,0.98)' : 'rgba(226,218,246,0.88)');
    // value ledger strip: the pick as arithmetic, filling the card foot
    // where three paragraphs used to trail into dead space.
    ctx.save(); ctx.globalAlpha = 0.10; // watermark relic ghost behind the value strip
    drawIcon(ctx, RELICS[id].icon, x + w / 2, y + h - 58, 38); ctx.restore();
    panel(ctx, x + 26, y + h - 82, w - 52, 38,
      focal ? 'rgba(58,38,8,0.96)' : 'rgba(16,12,38,0.92)',
      focal ? '#ffd93d' : 'rgba(255,205,130,0.4)');
    text(ctx, 'VALUE', x + 42, y + h - 63, 11, 'rgba(255,233,191,0.75)', 'left', 900);
    text(ctx, relicValueLabel(id), x + w - 42, y + h - 63,
      fitFontSize(ctx, relicValueLabel(id), w - 130, 17, 900),
      focal ? '#ffd93d' : '#ffe9bf', 'right', 900);
    // collection dots: all 27 slots, filled = held + this pick
    for (let d = 0; d < CONTENT_COUNTS.relics; d++) {
      const dx = x + w / 2 - (CONTENT_COUNTS.relics - 1) * 4.5 + d * 9;
      ctx.fillStyle = d < run.relics.length ? 'rgba(255,217,61,0.95)' : d === run.relics.length ? (focal ? '#ffd93d' : 'rgba(255,205,130,0.8)') : 'rgba(255,255,255,0.16)';
      circle(ctx, dx, y + h - 32, d === run.relics.length ? 4.2 : 3.2); ctx.fill();
    }
    text(ctx, `${run.relics.length + 1} OF ${CONTENT_COUNTS.relics} AFTER THIS PICK`, x + w / 2, y + h - 14, 11,
      focal ? 'rgba(255,233,191,0.9)' : 'rgba(220,212,246,0.66)', 'center', 850);
    // key hint in the card corner: the foot belongs to the value ledger
    ctx.fillStyle = 'rgba(16,12,38,0.92)'; rr(ctx, x + w - 76, y + 14, 62, 24, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.45)'; ctx.lineWidth = 1.2;
    rr(ctx, x + w - 76, y + 14, 62, 24, 12); ctx.stroke();
    text(ctx, `KEY ${i + 1}`, x + w - 45, y + 26, 12, 'rgba(255,217,61,0.95)', 'center', 900);
  });
  // owned progress row
  panel(ctx, 178, 540, 924, 76, 'rgba(16,12,38,0.92)');
  text(ctx, `YOUR RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`, 640, 560, 15, '#ffd93d');
  { // owned row centred; past four relics names give way to icons + count
    const owned = (run.relics || []).filter((id) => Object.hasOwn(RELICS, id));
    ctx.font = `700 12px ${FONT}`;
    const namedW = owned.reduce((a, id) => a + 46 + ctx.measureText(RELICS[id].name).width + 18, 0);
    if (owned.length && namedW <= 880) drawRelics(ctx, run, 640 - namedW / 2, 572, 880, true);
    else drawRelics(ctx, run, 640 - Math.min(owned.length, 19) * 23, 572, 880, false);
  }
  text(ctx, quantityLabelFor(run), 640, 664, 16, '#ffd93d');
  drawTopBar(ctx, G);
  return rects;
}
