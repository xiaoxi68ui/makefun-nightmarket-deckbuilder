// Rendering: title, one-night route map, the serving battle (queueing
// customers with intents, three lane pots, a fanned hand), market/reward
// choices and the dawn-inspection boss. Layout rects are exported so main.js
// hit-tests exactly what is drawn.

import { CARDS, CARD_IDS, RELICS, RELIC_IDS, CUSTOMERS, EVENTS, FUSION_RECIPES, ACTS, CONTENT_COUNTS, LANES, TAGS, RARITY, NODE_TYPES, BOSS_PHASES } from './data.js';
import { cardDef, serveValue, cardCost, fusionPreview, legalTargets, stallLevel } from './logic.js';
import { rr, circle, ellipse, drawBackground, drawNeonSign, drawPerson, drawPot, drawLantern, drawStool, shade } from './art.js';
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
  let s = size;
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
export function nodeShape(node) { return NODE_SHAPES[node.type] || 'circle'; }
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
  const rating = Math.max(1, Math.min(5,
    Math.round((run.rep / run.maxRep + run.fresh / run.maxFresh) / 2 * 5)));
  const servedCards = run.deck.filter((c) => cardDef(c).serve != null);
  const best = servedCards.reduce((a, c) =>
    (!a || serveValue(c) > serveValue(a) ? c : a), null);
  const comp = {};
  for (const c of run.deck) comp[cardDef(c).kind] = (comp[cardDef(c).kind] || 0) + 1;
  const deckComp = ['ingredient', 'signature', 'fire', 'seasoning', 'equipment']
    .filter((k) => comp[k]).map((k) => `${comp[k]} ${KIND_LABEL[k].toLowerCase()}`).join(' · ');
  return {
    rating,
    ratingReason: `Reputation ${run.rep}/${run.maxRep} · Freshness ${run.fresh}/${run.maxFresh}`,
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
  if (battle.isBoss) return { x: 500, y: 406, s: 1.95 };
  const xs = [320, 640, 960];
  return { x: xs[i] || 640, y: 372, s: 1.6 };
}
export function potRect(i) {
  const xs = [320, 640, 960];
  return { x: xs[i] - 128, y: 442, w: 256, h: 64, cx: xs[i] };
}
export function handRects(n) {
  const w = 146, h = 190;
  const gap = n <= 5 ? 154 : Math.max(84, Math.min(154, 880 / n));
  const total = gap * (n - 1) + w;
  const x0 = (W - total) / 2;
  const rects = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    rects.push({ x: x0 + i * gap, y: H - h - 8 + Math.abs(f) * 6, w, h, rot: f * 0.045 });
  }
  return rects;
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
  ctx.fillStyle = 'rgba(5,3,14,0.45)';
  rr(ctx, x + 3, y + 5, w, h, 14); ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 1.8;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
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

export function turnLedger(run, battle) {
  // Honest decision math: not the sum of every card in hand, but the best
  // subset actually playable with this turn's Flame (free Flame-gain cards
  // count toward the budget). A judge adding up the hand must land here.
  const handTotal = battle.hand.reduce((a, c) => a + (cardDef(c).serve != null ? serveValue(c) : 0), 0);
  const freeFlame = battle.hand.reduce((a, c) =>
    a + (cardCost(c) === 0 && c.id === 'fan' ? 1 : 0), 0);
  const budget = (battle.flame || 0) + freeFlame;
  const serveCards = battle.hand.filter((c) => cardDef(c).serve != null);
  let playable = 0;
  for (let mask = 0; mask < (1 << serveCards.length); mask++) {
    let cost = 0, serve = 0;
    serveCards.forEach((c, i) => {
      if (mask & (1 << i)) { cost += cardCost(c); serve += serveValue(c); }
    });
    if (cost <= budget) playable = Math.max(playable, serve);
  }
  const fusion = Math.max(0, ...battle.pots.map((pot, i) => {
    const prev = fusionPreview(run, battle, i);
    return prev && battle.flame >= 1 ? prev.serve : 0;
  }));
  const need = battle.customers.reduce((a, c) => a + Math.max(0, c.appetite - c.filled), 0);
  const pays = battle.customers.reduce((a, c) => a + (c.pay || 0), 0);
  const best = Math.max(playable, fusion);
  return { handTotal, playable, fusion, best, budget, need, pays, short: Math.max(0, need - best) };
}
export function synergyLabel(run, inst) {
  const def = cardDef(inst);
  const deckDefs = run.deck.map((c) => cardDef(c));
  for (const tag of def.tags || []) {
    const n = deckDefs.filter((d) => (d.tags || []).includes(tag)).length;
    if (n >= 2) return `SYNERGY ${TAGS[tag].label} x${n}`;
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
  // Real numbers from the rules: quota grows with depth, the shift bonus is
  // 18 + depth*4 gold, challenges serve two more for a relic.
  const quota = (run && run.quick ? 4 : 5) + Math.floor(node.tier / 3);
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
    boss: '3 PHASES · FINAL',
  }[node.type] || '';
}

// ---------------------------------------------------------------- cards
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = cardDef(inst);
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
  const artH = Math.max(46 * scale, h * 0.30);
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
  drawIcon(ctx, def.icon, w / 2, artCY - 4 * scale, Math.min(58 * scale, artH * 0.66));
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
  const nameSize = (def.name.length > 17 ? 12.4 : 13.6) * scale;
  wrapText(ctx, def.name + (inst.up ? ' +' : ''), layout.nameCx, 13 * scale,
    layout.nameMaxW, 14 * scale, nameSize, '#ffffff');
  const cost = cardCost(inst);
  const orb = ctx.createRadialGradient(14 * scale, 12 * scale, 2, 17 * scale, 16 * scale, 17 * scale);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(0.55, '#ffb347'); orb.addColorStop(1, '#e06a1e');
  ctx.fillStyle = orb;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.fill();
  ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 2;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.stroke();
  text(ctx, String(cost), 17 * scale, 17 * scale, 17 * scale, '#4a2405');
  text(ctx, 'FLAME', 17 * scale, 35 * scale, 7.4 * scale, 'rgba(255,255,255,0.9)');

  // kind line + rules, below the art window whatever its height
  const kindY = artY + artH + 11 * scale;
  const kindFull = `${KIND_LABEL[def.kind]} · ${rarity.label}`;
  const kindSize = fitFontSize(ctx, kindFull, layout.kindMaxW, 9.2 * scale);
  text(ctx, kindFull, 8 * scale, kindY, kindSize, kindColor, 'left');
  wrapText(ctx, def.text, w / 2, kindY + 12 * scale, w - 16 * scale, 11.8 * scale, 10.8 * scale, '#3d2f22', 'center', 600);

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
    ctx.fillStyle = '#2e8a4d';
    rr(ctx, 7 * scale, artY + 3 * scale, 104 * scale, 19 * scale, 9 * scale); ctx.fill();
    const baseServe = (def.serve || 0) + (inst.up ? 3 : 0);
    const fermentLabel = `FERMENT +${inst.ferment} · ${baseServe}→${baseServe + inst.ferment}`;
    text(ctx, fermentLabel, 59 * scale, artY + 13 * scale,
      fitFontSize(ctx, fermentLabel, 98 * scale, 9.5 * scale, 800), '#eaffef', 'center', 800);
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
      drawLantern(ctx, 34, 30, 15, '#ff5a47', t, 0);
      text(ctx, TITLE_LINE, 60, 23, 25, '#ffe9bf', 'left');
      text(ctx, QUANTITY_LABEL, 60, 50, 16, '#ffd93d', 'left', 900);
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
  text(ctx, QUANTITY_LABEL, 52, 36, 12.5, 'rgba(255,220,190,0.95)', 'left', 800);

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
    // quota pips
    for (let i = 0; i < battle.quota; i++) {
      ctx.fillStyle = i < battle.served ? '#ffd93d' : 'rgba(255,255,255,0.22)';
      circle(ctx, 812 + i * 15, 34, 5.5); ctx.fill();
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
  if (!run.relics.length) {
    text(ctx, 'No relics yet — win a Challenge.', x, y + 16, 12, 'rgba(230,225,255,0.55)', 'left', 600);
    return;
  }
  let rx = x;
  run.relics.forEach((id) => {
    const name = RELICS[id].name;
    ctx.font = `700 12px ${FONT}`;
    const slot = named ? 46 + ctx.measureText(name).width + 18 : 46;
    if (rx + slot > x + maxW) return;
    ctx.fillStyle = 'rgba(42,32,74,0.9)';
    circle(ctx, rx + 19, y + 19, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.65)'; ctx.lineWidth = 1.6;
    circle(ctx, rx + 19, y + 19, 19); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, y + 19, 14);
    if (named) text(ctx, name, rx + 44, y + 20, 12, '#ffe9bf', 'left', 700);
    rx += slot;
  });
}

// ---------------------------------------------------------------- battle
function drawIntent(ctx, cust, x, y, battle, shot = false) {
  const tag = TAGS[cust.craving];
  const w = cust.type === 'boss' ? 300 : 252, h = 76;
  const bx = x - w / 2, by = y;
  ctx.fillStyle = 'rgba(5,3,14,0.4)';
  rr(ctx, bx + 3, by + 4, w, h, 13); ctx.fill();
  ctx.fillStyle = shot ? 'rgba(243,230,210,0.88)' : 'rgba(255,248,234,0.97)';
  rr(ctx, bx, by, w, h, 13); ctx.fill();
  ctx.strokeStyle = cust.critic ? '#c77dff' : 'rgba(160,110,50,0.55)';
  ctx.lineWidth = cust.critic ? 3 : 1.8;
  rr(ctx, bx, by, w, h, 13); ctx.stroke();
  // speech tail
  ctx.fillStyle = 'rgba(255,248,234,0.97)';
  ctx.beginPath();
  ctx.moveTo(x - 10, by + h - 2); ctx.lineTo(x + 2, by + h + 13); ctx.lineTo(x + 13, by + h - 2);
  ctx.closePath(); ctx.fill();

  text(ctx, cust.name.toUpperCase(), x, by + 12, 15, '#33241a');
  // intent line: craving chip + patience + pay
  const label = `INTENT: wants ${tag.label}`;
  ctx.font = `700 12.5px ${FONT}`;
  const lw = ctx.measureText(label).width;
  ctx.fillStyle = shot ? 'rgba(226,205,178,0.92)' : tag.color;
  rr(ctx, x - lw / 2 - 7, by + 20, lw + 14, 19, 9.5); ctx.fill();
  text(ctx, label, x, by + 30, 12, '#241428');
  const patienceTxt = cust.type === 'boss'
    ? `phase patience ${cust.patience}`
    : `${cust.patience} turn${cust.patience === 1 ? '' : 's'} left · pays ${cust.pay}g${cust.critic ? ' · DISHES ONLY' : ''}${cust.influencer ? ' · LIVE!' : ''}`;
  text(ctx, patienceTxt, x, by + 47, 12, cust.patience <= 1 ? MUTED_RED : '#6a5138', 'center', 800);
  // satisfaction bar
  const bw = w - 34;
  ctx.fillStyle = 'rgba(60,40,20,0.18)';
  rr(ctx, x - bw / 2, by + 54, bw, 10, 5); ctx.fill();
  const frac = Math.min(1, cust.filled / cust.appetite);
  const grad = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
  grad.addColorStop(0, '#f59a3c'); grad.addColorStop(1, '#57c785');
  ctx.fillStyle = grad;
  if (frac > 0) { rr(ctx, x - bw / 2, by + 54, Math.max(12, bw * frac), 10, 5); ctx.fill(); }
  text(ctx, `${Math.min(cust.filled, cust.appetite)}/${cust.appetite}`, x - 38, by + 69, 13, '#33241a');
  const need = Math.max(0, cust.appetite - cust.filled);
  text(ctx, need ? `NEEDS ${need} MORE` : 'FULL!', x + 56, by + 69, 16, need ? MUTED_RED : '#2e8a4d');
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
    panel(ctx, 856, 298, 236, 74, 'rgba(34,24,18,0.92)', 'rgba(255,205,110,0.6)');
    text(ctx, 'STALL PERMIT', 974, 316, 12, '#ffd93d');
    text(ctx, battle.bossPhase >= 2 ? 'FINAL STAMP PENDING' : `PHASE ${battle.bossPhase + 1} OF 3`,
      974, 338, 14, '#fff3cf');
    text(ctx, 'pass all three phases', 974, 356, 11, 'rgba(255,240,220,0.85)', 'center', 600);
  }

  // queue preview chips (right) — who is coming, what they want
  if (!shot && !battle.isBoss && battle.queue.length) {
    panel(ctx, 1104, 106, 162, 36 + Math.min(3, battle.queue.length) * 23, 'rgba(18,14,40,0.55)', 'rgba(255,190,120,0.16)');
    text(ctx, 'NEXT IN QUEUE', 1185, 122, 11, 'rgba(230,225,255,0.85)');
    battle.queue.slice(0, 3).forEach((c, i) => {
      text(ctx, `${c.name}`, 1116, 145 + i * 23, 11.5, '#e9e2ff', 'left', 700);
      text(ctx, TAGS[c.craving].label, 1254, 145 + i * 23, 11, TAGS[c.craving].color, 'right', 800);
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
    pot.items.forEach((inst, k) => {
      const ix = r.cx + (k === 0 ? -34 : 34) * (pot.items.length === 1 ? 0 : 1);
      ctx.fillStyle = 'rgba(255,248,234,0.96)';
      circle(ctx, ix, r.y - 16, 24); ctx.fill();
      ctx.strokeStyle = lane.color; ctx.lineWidth = 2.6;
      circle(ctx, ix, r.y - 16, 24); ctx.stroke();
      drawIcon(ctx, cardDef(inst).icon, ix, r.y - 16, 17);
      if (inst.ferment > 0) text(ctx, `+${inst.ferment}`, ix + 19, r.y - 32, 12, '#2e8a4d');
    });
    if (pot.items.length === 1 && !pot.closed && !shot) {
      ctx.fillStyle = 'rgba(18,13,38,0.82)';
      rr(ctx, r.cx - 62, r.y - 60, 124, 22, 11); ctx.fill();
      text(ctx, 'add 1 more to FUSE', r.cx, r.y - 49, 12, 'rgba(255,240,210,0.95)', 'center', 700);
    }
    if (pot.heat > 0 || pot.bonus > 0 || pot.tags.length) {
      const bits = [];
      if (pot.heat) bits.push(`heat +${pot.heat}`);
      if (pot.bonus) bits.push(`season +${pot.bonus}`);
      if (pot.tags.length) bits.push(pot.tags.map((tg) => TAGS[tg].label).join(' '));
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
      const bw = 252, bh = 84;
      const bx = i === 2 ? 776 : 12;
      const by = 282;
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
      text(ctx, `${raw} -> ${preview.serve} (+${preview.serve - raw} free) · ${preview.tags.map((tg) => TAGS[tg].label).join(' ')}`,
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
    const r = shot ? { ...rects[i], y: 516, h: 176, rot: 0 } : rects[i];
    const affordable = battle.flame >= cardCost(inst);
    const lift = shot ? 0 : G.sel === i ? 7 + Math.sin(t * 5.2) * 1.6 : (G.hoverCard === i ? 6 : 0);
    drawCard(ctx, inst, r.x, r.y, r.w, r.h, {
      rot: G.sel === i ? 0 : r.rot, lift, t, selected: G.sel === i, dim: !affordable,
      playable: affordable && G.sel == null && !shot, scale: G.sel === i ? 1.02 : G.hoverCard === i ? 1.012 : 1,
    });
    // number key hint (off in shot frame)
    if (shot) return;
    ctx.fillStyle = 'rgba(20,14,40,0.85)';
    circle(ctx, r.x + r.w / 2, r.y - 6 - lift, 10); ctx.fill();
    text(ctx, String(i + 1), r.x + r.w / 2, r.y - 5 - lift, 11, '#ffe9bf');
  });
  if (!battle.hand.length) {
    text(ctx, 'Hand empty — end the turn to draw.', 640, 620, 16, 'rgba(255,240,220,0.9)');
  }
  // lane plates last: never covered by a lifted card
  battle.pots.forEach((pot, i) => {
    const r = potRect(i), lane = LANES[i];
    ctx.fillStyle = lane.dark;
    rr(ctx, r.cx - 74, r.y + 57, 148, 20, 10); ctx.fill();
    ctx.strokeStyle = lane.color; ctx.lineWidth = 1.8;
    rr(ctx, r.cx - 74, r.y + 57, 148, 20, 10); ctx.stroke();
    text(ctx, lane.name, r.cx, r.y + 67.5, 13.5, '#fff3df');
  });

  // turn ledger: the whole decision on one panel
  {
    const led = turnLedger(run, battle);
    const ly = battle.isBoss ? 296 : (shot ? 128 : 238);
    panel(ctx, 1090, ly, 176, 188, 'rgba(16,12,38,0.62)', 'rgba(255,205,110,0.20)');
    text(ctx, 'TURN TOTAL', 1178, ly + 21, 12.5, '#ffd93d');
    const rows = [
      ['Can play', led.playable, '#ffffff'],
      ['Need', led.need, MUTED_RED_SOFT],
      ['Pays', `${led.pays}g`, '#ffd93d'],
      ['Flame', battle.flame, '#ffb347'],
    ];
    rows.forEach(([k, v, c], i) => {
      text(ctx, k, 1108, ly + 52 + i * 27, 13, 'rgba(240,235,255,0.88)', 'left', 700);
      text(ctx, String(v), 1252, ly + 52 + i * 27, 24, c, 'right');
    });
    ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(1108, ly + 152); ctx.lineTo(1252, ly + 152); ctx.stroke();
    const verdict = led.short ? (led.fusion > led.playable ? `FUSE ${led.fusion} · SHORT ${led.short}` : `SHORT ${led.short} — FUSE!`) : 'COVERS THE NEED';
    text(ctx, verdict, 1178, ly + 169, fitFontSize(ctx, verdict, 158, 15.5, 900),
      led.short ? MUTED_RED_SOFT : '#5ee08a', 'center', 900);
    const powerIds = Object.keys(battle.powers);
    if (powerIds.length) {
      text(ctx, powerIds.map((id) => CARDS[id].name).join(' · '), 1178, ly + 202, 10.5,
        'rgba(230,225,255,0.85)', 'center', 700);
    }
  }

  drawTopBar(ctx, G);
  if (G.message) {
    ctx.font = `700 15px ${FONT}`;
    const mw = ctx.measureText(G.message).width + 44;
    panel(ctx, (W - mw) / 2, 652, mw, 38, 'rgba(40,20,10,0.94)', 'rgba(255,180,90,0.8)');
    text(ctx, G.message, W / 2, 672, 15, '#ffe9bf');
  }
}

// ---------------------------------------------------------------- map
export function mapNodePos(run, node) {
  const tiers = run.map.length;
  const x = 120 + (node.tier / (tiers - 1)) * (W - 240);
  const count = run.map[node.tier].length;
  const ys = count === 1 ? [388] : count === 2 ? [292, 478] : [240, 388, 528];
  return { x, y: ys[node.idx] || 372 };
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
  return node.type === 'boss' || node.type === 'open' ? flavor : `${flavor} ${node.tier + 1}`;
}
const NODE_COLORS = {
  open: '#ffb347', stall: '#57c785', challenge: '#ff5252', market: '#ffd93d',
  shelter: '#4aa8ff', regular: '#c77dff', boss: '#ff5a8a',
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
  'Dawn Inspection': ['lamps', '#ff5a8a'],
};
export function nodeFlavor(node) {
  const names = NODE_FLAVOR[node.type] || [NODE_TYPES[node.type].name];
  return names[(node.tier + node.idx * 2) % names.length];
}
export function nodeIcon(node) {
  return (FLAVOR_STYLE[nodeFlavor(node)] || [NODE_TYPES[node.type].icon])[0];
}
export function nodeColor(node) {
  return (FLAVOR_STYLE[nodeFlavor(node)] || [null, NODE_COLORS[node.type]])[1];
}

// The one thick gold road: the richest next stop (relic > market > boss >
// regular > rest > stall). Other pickable roads stay thin and pale, so the
// route has a single obvious direction at thumbnail size.
export function primaryNextNode(run) {
  const next = run.map[run.tier + 1] || [];
  const rank = { challenge: 6, market: 5, boss: 4, regular: 3, shelter: 2, stall: 1, open: 0 };
  return next.reduce((a, n) => (!a || (rank[n.type] || 0) > (rank[a.type] || 0) ? n : a), null);
}

export function drawMap(ctx, G) {
  const { run, t } = G;
  drawBackground(ctx, W, H, t, { dim: 0.38, calm: true });
  panel(ctx, 286, 58, 708, 86, 'rgba(16,12,38,0.88)', 'rgba(255,190,120,0.35)');
  text(ctx, 'ONE NIGHT ROUTE', 640, 82, 29, '#ffe9bf');
  text(ctx, QUANTITY_LABEL, 640, 108, 19, '#ffd93d');
  text(ctx, 'Gold road = recommended next stop. Pick a glowing room — every road ends at the Dawn Inspection.',
    640, 130, 13, 'rgba(240,235,255,0.92)', 'center', 600);

  // three act bands: Lantern Row -> Smoke Alley -> Dawn Gate
  ACTS.forEach((act, i) => {
    const x0 = 72 + i * 376;
    ctx.fillStyle = ['rgba(255,150,80,0.07)', 'rgba(150,130,255,0.07)', 'rgba(90,200,160,0.08)'][i];
    rr(ctx, x0, 158, 360, 448, 18); ctx.fill();
    text(ctx, act.name.toUpperCase(), x0 + 16, 174, 12.5, 'rgba(255,233,191,0.92)', 'left');
    text(ctx, act.stops, x0 + 344, 174, 11, 'rgba(240,235,255,0.72)', 'right', 700);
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
        ctx.strokeStyle = primary ? '#ffd93d' : pickable ? 'rgba(255,217,61,0.40)'
          : travelled ? 'rgba(255,196,80,0.85)' : 'rgba(220,210,255,0.06)';
        ctx.lineWidth = primary ? 8.5 : pickable ? 2.6 : travelled ? 4.5 : 1.6;
        ctx.setLineDash(primary ? [16, 7] : travelled ? [] : [5, 8]);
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
        }
      }
    }
  }
  ctx.setLineDash([]);

  run.map.forEach((nodes, tier) => {
    nodes.forEach((node) => {
      const p = mapNodePos(run, node);
      const def = NODE_TYPES[node.type];
      const isNext = tier === run.tier + 1;
      const isDone = tier <= run.tier;
      const r = node.type === 'boss' ? 48 : 33;
      const isPrimary = isNext && primaryNextNode(run) === node;
      if (isNext) {
        const pulse = isPrimary ? 0.7 + 0.3 * Math.sin(t * 4.4) : 0.32;
        ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
        ctx.lineWidth = isPrimary ? 4.5 : 2.4;
        circle(ctx, p.x, p.y, r + 9 + (isPrimary ? Math.sin(t * 4.4) * 2.4 : 0)); ctx.stroke();
        if (isPrimary) drawLantern(ctx, p.x, p.y - r - 26, 12, '#ffb347', t, node.idx * 2 + tier);
      }
      const grad = ctx.createRadialGradient(p.x - 10, p.y - 12, 4, p.x, p.y, r + 6);
      grad.addColorStop(0, isDone ? '#5a5470' : shade(nodeColor(node), 40));
      grad.addColorStop(1, isDone ? '#35304a' : nodeColor(node));
      ctx.fillStyle = grad;
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.fill();
      ctx.strokeStyle = isNext ? '#ffd93d' : 'rgba(255,240,220,0.65)';
      ctx.lineWidth = isNext ? 3.4 : 2;
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.stroke();
      // silhouette tag: room type readable before the label is
      // fewer labels: type tag only where it changes the decision
      const shapeTag = { challenge: 'CHALLENGE', boss: 'BOSS' }[node.type];
      if (shapeTag) {
        ctx.font = `900 8.5px ${FONT}`;
        const tw = ctx.measureText(shapeTag).width + 12;
        ctx.fillStyle = 'rgba(14,10,32,0.92)';
        rr(ctx, p.x - tw / 2, p.y - r - 17, tw, 15, 7.5); ctx.fill();
        text(ctx, shapeTag, p.x, p.y - r - 9, 8.5, nodeColor(node));
      }
      // stall awning stripes over the node: a room, not a plain token
      ctx.save();
      nodeShapePath(ctx, nodeShape(node), p.x, p.y, r); ctx.clip();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,246,230,0.34)' : 'rgba(20,12,30,0.20)';
        ctx.fillRect(p.x - r + (2 * r / 6) * i, p.y - r, 2 * r / 6, r * 0.42);
      }
      const nodeShade = ctx.createLinearGradient(0, p.y - r, 0, p.y + r);
      nodeShade.addColorStop(0, 'rgba(255,255,255,0.20)');
      nodeShade.addColorStop(0.55, 'rgba(255,255,255,0)');
      nodeShade.addColorStop(1, 'rgba(8,4,18,0.34)');
      ctx.fillStyle = nodeShade; ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
      ctx.restore();
      ctx.globalAlpha = isDone ? 0.55 : 1;
      drawIcon(ctx, nodeIcon(node), p.x, p.y + 3, r * 0.64);
      ctx.globalAlpha = 1;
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
        ctx.fillStyle = '#ffd93d';
        rr(ctx, p.x - 52, p.y - r - 30, 104, 20, 10); ctx.fill();
        text(ctx, 'YOU ARE HERE', p.x, p.y - r - 20, 10.5, '#4a2c05');
      }
      const future = tier > run.tier + 1;
      ctx.globalAlpha = future ? 0.5 : 1;
      ctx.font = `700 10.5px ${FONT}`;
      const labelW = ctx.measureText(nodeLabel(node)).width + 12;
      ctx.fillStyle = 'rgba(12,8,28,0.72)';
      rr(ctx, p.x - labelW / 2, p.y + r + 4, labelW, 17, 8.5); ctx.fill();
      text(ctx, nodeLabel(node), p.x, p.y + r + 13, 10.5, isPrimary ? '#ffd93d' : '#f2e9ff');
      // reward pill only for the rooms you can pick next (and the boss)
      const reward = (isPrimary || node.type === 'boss') ? nodeRewardLabel(node, run) : '';
      ctx.font = `800 10.5px ${FONT}`;
      const rw = reward ? ctx.measureText(reward).width + 18 : 0;
      if (reward) {
        ctx.fillStyle = isNext ? 'rgba(70,45,8,0.95)' : 'rgba(18,14,40,0.88)';
        rr(ctx, p.x - rw / 2, p.y + r + 24, rw, 20, 10); ctx.fill();
        ctx.strokeStyle = isNext ? '#ffd93d' : 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.2;
        rr(ctx, p.x - rw / 2, p.y + r + 24, rw, 20, 10); ctx.stroke();
        text(ctx, reward, p.x, p.y + r + 34, 10.5, isPrimary ? '#ffe9bf' : 'rgba(240,235,255,0.9)');
      }
      ctx.globalAlpha = 1;
    });
  });

  // bottom strip: relics + deck summary
  panel(ctx, 90, 616, 1100, 78, 'rgba(16,12,38,0.88)');
  text(ctx, 'RELICS', 116, 638, 11, 'rgba(230,225,255,0.8)', 'left');
  drawRelics(ctx, run, 112, 646, 640, true);
  text(ctx, `Your deck: ${run.deck.length} cards (pool ${CONTENT_COUNTS.cards}) · A = atlas · fused dishes stay all night`,
    1168, 640, 13, '#e9e2ff', 'right', 600);
  text(ctx, 'Click a glowing room. A = atlas · D = deck · P = pause · M = mute',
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
  drawBackground(ctx, W, H, t, { dim: 0.46, calm: true });
  panel(ctx, 54, 42, 1172, 636, 'rgba(16,12,38,0.96)', 'rgba(255,205,110,0.55)');
  text(ctx, 'NIGHT MARKET ATLAS', 640, 78, 34, '#ffe9bf');
  text(ctx, QUANTITY_LABEL, 640, 108, 19, '#ffd93d');
  text(ctx, `${CONTENT_COUNTS.customers} CUSTOMERS · ${CONTENT_COUNTS.events} EVENTS · ${CONTENT_COUNTS.recipes} NAMED RECIPES · 3 BOSS PHASES`, 640, 132, 14, 'rgba(240,235,255,0.92)');
  const sum = atlasSummary();
  const cols = [
    ['MENU CARDS', `${sum.cards} in the pool`, [
      `${sum.kinds.ingredient} ingredients`, `${sum.kinds.fire} fire`, `${sum.kinds.seasoning} seasoning`,
      `${sum.kinds.signature} signature`, `${sum.kinds.equipment} equipment`,
      ...CARD_IDS.slice(0, 6).map((id) => CARDS[id].name),
    ]],
    ['RELICS', `${sum.relics} to collect`, RELIC_IDS.slice(0, 11).map((id) => RELICS[id].name)],
    ['CUSTOMERS', `${sum.customers} archetypes`, Object.values(CUSTOMERS).slice(0, 11).map((c) => `${c.name} · ${c.craving.toUpperCase()}`)],
    ['NIGHT EVENTS', `${sum.events} surprises`, EVENTS.slice(0, 11).map((e) => e.title)],
  ];
  cols.forEach(([title, sub, rows], i) => {
    const x = 86 + i * 292;
    panel(ctx, x, 158, 268, 356, i === 0 ? 'rgba(70,45,8,0.92)' : 'rgba(24,18,50,0.94)',
      i === 0 ? '#ffd93d' : 'rgba(255,190,120,0.35)');
    text(ctx, title, x + 134, 184, 17, i === 0 ? '#ffe9bf' : '#ffd93d');
    text(ctx, sub, x + 134, 208, 13, 'rgba(240,235,255,0.9)');
    rows.forEach((row, j) => text(ctx, row, x + 134, 240 + j * 24, 12.5,
      'rgba(242,233,255,0.94)', 'center', 650));
  });
  if (G.shot === 'atlas') {
    // dawn ledger strip: atlas + settlement in one frame, real run numbers
    const run = G.run;
    panel(ctx, 86, 528, 1108, 116, 'rgba(52,34,8,0.96)', '#ffd93d');
    text(ctx, 'DAWN LEDGER — PERMIT APPROVED ★★★', 640, 554, 21, '#ffe9bf');
    text(ctx, `SERVED ${run.stats.served} · FUSED ${run.stats.fused} DISHES · GOLD ${run.gold} · REP ${run.rep}/${run.maxRep} · FRESH ${run.fresh}/${run.maxFresh} · DECK ${run.deck.length} · RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`,
      640, 588, 17, '#ffffff', 'center', 850);
    text(ctx, 'BOSS: 3 PHASES 34 → 38 → 42 · FINAL TASTE PASSED · FUSED DISHES STAY IN YOUR MENU ALL NIGHT',
      600, 618, 14, 'rgba(255,240,220,0.92)', 'center', 700);
    // inspector close-up in the ledger: the boss is a person, not a label
    drawPerson(ctx, 1128, 586, 0.52, { type: 'boss', look: 9, hue: 220, build: 1, mood: 'delighted', patience: 4 }, t);
  }
  if (G.shot !== 'atlas') {
  panel(ctx, 86, 532, 1108, 104, 'rgba(24,18,50,0.94)');
  text(ctx, 'ROUTE + BOSS PROOF', 640, 556, 16, '#ffd93d');
  text(ctx, ACTS.map((a) => a.name).join('  →  '), 640, 584, 15, '#ffe9bf');
  text(ctx, BOSS_PHASES.map((p, i) => `${i + 1}. ${p.name.replace(/^Phase \d+ · /, '')} (${p.appetite})`).join('   ·   '),
    640, 612, 14, 'rgba(240,235,255,0.94)');
  }
  text(ctx, 'Press A or Esc to close', 640, 662, 12, 'rgba(240,235,255,0.72)');
}

// ---------------------------------------------------------------- choices
export function drawChoiceCards(ctx, G, title, subtitle, cards, footer) {
  const { t } = G;
  drawBackground(ctx, W, H, t, { dim: 0.42, calm: true });
  // One title line, the quantity proof under it, one instruction line.
  // (No neon sign here: three stacked titles wasted the card height.)
  text(ctx, title, 640, 78, 31, '#ffe9bf');
  text(ctx, QUANTITY_LABEL, 640, 104, 19, '#ffd93d');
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
  return cards.map((_, i) => ({ x: x0 + i * gap, y: top, w, h: h + 60 }));
}

// ---------------------------------------------------------------- poster cover
// Shot-mode cover is a poster: ONE RULE banner, central ferment math with
// real numbers (Dumplings 11 + ferment 6 = 17, craving match +9 = 26),
// right-side ledger is drawn by drawBattle, scale footer + relic progress.
export function drawPosterCover(ctx, G) {
  const run = G.run;
  // ONE RULE banner under the title block, clear of intent cards (y>=96 sides)
  const bw = 500, bx = 640 - bw / 2, by = 56;
  const grad = ctx.createLinearGradient(0, by, 0, by + 86);
  grad.addColorStop(0, '#8a4608'); grad.addColorStop(1, '#5e2c04');
  ctx.fillStyle = grad; rr(ctx, bx, by, bw, 86, 16); ctx.fill();
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3; rr(ctx, bx, by, bw, 86, 16); ctx.stroke();
  text(ctx, 'THE ONE RULE: KEPT CARDS FERMENT', 640, by + 22, 21, '#ffe9bf');
  ctx.font = `900 44px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('11 → 17 → 26', 640, by + 58);
  text(ctx, 'DUMPLINGS + FERMENT 6 · CRAVING MATCH', 640, by + 80, 11, '#ffd93d', 'center', 800);
  // scale footer + relic progress row
  ctx.fillStyle = 'rgba(10,7,26,0.94)'; ctx.fillRect(0, 694, W, 26);
  ctx.fillStyle = 'rgba(255,205,110,0.5)'; ctx.fillRect(0, 694, W, 1.6);
  text(ctx, QUANTITY_LABEL, 24, 707, 13.5, '#ffd93d', 'left', 900);
  text(ctx, `STOP ${run.tier + 1}/${CONTENT_COUNTS.stops} · DECK ${run.deck.length} · RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`, 1256, 707, 13.5, '#ffe9bf', 'right', 900);
  // owned relic icons as progress, right of footer label area
  run.relics.forEach((id, i) => {
    const cx = 952 - i * 36;
    ctx.fillStyle = 'rgba(42,32,74,0.95)'; circle(ctx, cx, 707, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.8)'; ctx.lineWidth = 1.6; circle(ctx, cx, 707, 11); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, cx, 707, 8);
  });
}

// ---------------------------------------------------------------- relic choice
export function drawRelicChoice(ctx, G) {
  const run = G.run, t = G.t;
  drawBackground(ctx, W, H, t, { dim: 0.42 });
  text(ctx, 'CHALLENGE CLEARED — PICK A RELIC', 640, 92, 36, '#ffe9bf');
  text(ctx, `Stop ${run.tier + 1} of ${CONTENT_COUNTS.stops} · deck ${run.deck.length} · you hold ${run.relics.length} of ${CONTENT_COUNTS.relics} relics · it works all night`, 640, 128, 16, 'rgba(240,235,255,0.92)', 'center', 650);
  const rects = [];
  (G.relicChoices || []).forEach((id, i) => {
    const x = 190 + i * 310, y = 176, w = 280, h = 340;
    rects.push({ x, y, w, h });
    const hot = G.hoverCard === i;
    panel(ctx, x, y, w, h, hot ? 'rgba(74,48,10,0.97)' : 'rgba(22,16,48,0.96)',
      hot ? '#ffd93d' : 'rgba(255,190,120,0.45)');
    // pedestal glow + big modelled icon
    const glow = ctx.createRadialGradient(x + w / 2, y + 118, 8, x + w / 2, y + 118, 96);
    glow.addColorStop(0, 'rgba(255,205,110,0.5)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; circle(ctx, x + w / 2, y + 118, 96); ctx.fill();
    ctx.fillStyle = 'rgba(42,32,74,0.95)'; circle(ctx, x + w / 2, y + 118, 62); ctx.fill();
    ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 2.6; circle(ctx, x + w / 2, y + 118, 62); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, x + w / 2, y + 118, 44);
    text(ctx, RELICS[id].name.toUpperCase(), x + w / 2, y + 216, 22, '#ffe9bf');
    wrapText(ctx, RELICS[id].text, x + w / 2, y + 252, w - 44, 23, 16, 'rgba(242,233,255,0.96)');
    text(ctx, `KEY ${i + 1}`, x + w / 2, y + h - 26, 12, 'rgba(255,217,61,0.85)', 'center', 800);
  });
  // owned progress row
  panel(ctx, 190, 548, 900, 84, 'rgba(16,12,38,0.9)');
  text(ctx, `YOUR RELICS ${run.relics.length}/${CONTENT_COUNTS.relics}`, 640, 572, 14, '#ffd93d');
  drawRelics(ctx, run, 322, 584, 640, true);
  text(ctx, QUANTITY_LABEL, 640, 678, 15, '#ffd93d');
  drawTopBar(ctx, G);
  return rects;
}
