// Rendering: title, one-night route map, the serving battle (queueing
// customers with intents, three lane pots, a fanned hand), market/reward
// choices and the dawn-inspection boss. Layout rects are exported so main.js
// hit-tests exactly what is drawn.

import { CARDS, RELICS, LANES, TAGS, RARITY, NODE_TYPES, BOSS_PHASES } from './data.js';
import { cardDef, serveValue, cardCost, fusionPreview, legalTargets } from './logic.js';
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

// ---------------------------------------------------------------- layout
export function customerPos(battle, i) {
  if (battle.isBoss) return { x: 600, y: 326, s: 1.08 };
  const xs = [330, 640, 950];
  return { x: xs[i] || 640, y: 316, s: 0.98 };
}
export function potRect(i) {
  const xs = [330, 640, 950];
  return { x: xs[i] - 118, y: 404, w: 236, h: 92, cx: xs[i] };
}
export function handRects(n) {
  const w = 124, h = 172;
  const gap = n <= 5 ? 132 : Math.max(76, Math.min(132, 760 / n));
  const total = gap * (n - 1) + w;
  const x0 = (W - total) / 2;
  const rects = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    rects.push({ x: x0 + i * gap, y: H - h - 8 + Math.abs(f) * 14, w, h, rot: f * 0.045 });
  }
  return rects;
}
export const END_TURN_RECT = { x: 1108, y: 566, w: 152, h: 64 };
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
  const { hover, disabled, primary, sub } = opts;
  const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  if (disabled) { grad.addColorStop(0, '#4a4458'); grad.addColorStop(1, '#353040'); }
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
  if (opts.selected) {
    ctx.strokeStyle = 'rgba(255,217,61,0.45)'; ctx.lineWidth = 9;
    rr(ctx, -2, -2, w + 4, h + 4, 15 * scale); ctx.stroke();
  }

  // header band
  ctx.save();
  rr(ctx, 3, 3, w - 6, h - 6, 11 * scale); ctx.clip();
  ctx.fillStyle = kindColor;
  ctx.fillRect(0, 0, w, 40 * scale);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 0, w, 13 * scale);
  // illustration window
  const artGrad = ctx.createRadialGradient(w / 2, 72 * scale, 6, w / 2, 72 * scale, 62 * scale);
  artGrad.addColorStop(0, '#4a3566');
  artGrad.addColorStop(0.7, '#2b1f4d');
  artGrad.addColorStop(1, '#1d1538');
  ctx.fillStyle = artGrad;
  ctx.fillRect(6 * scale, 43 * scale, w - 12 * scale, 60 * scale);
  // tiny lanterns in the art window
  drawLantern(ctx, 17 * scale, 58 * scale, 6.4 * scale, '#ff5a47', opts.t || 0, x);
  drawLantern(ctx, w - 17 * scale, 58 * scale, 6.4 * scale, '#ffb347', opts.t || 0, x + 9);
  ctx.restore();
  drawIcon(ctx, def.icon, w / 2, 74 * scale, 27 * scale);

  // name (up to two lines) + cost orb
  ctx.textBaseline = 'middle';
  const nameSize = (def.name.length > 17 ? 12.4 : 13.6) * scale;
  wrapText(ctx, def.name + (inst.up ? ' +' : ''), w / 2 + 8 * scale, 13 * scale, w - 34 * scale, 14 * scale, nameSize, '#ffffff');
  const cost = cardCost(inst);
  const orb = ctx.createRadialGradient(14 * scale, 12 * scale, 2, 17 * scale, 16 * scale, 17 * scale);
  orb.addColorStop(0, '#ffe9a8'); orb.addColorStop(0.55, '#ffb347'); orb.addColorStop(1, '#e06a1e');
  ctx.fillStyle = orb;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.fill();
  ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 2;
  circle(ctx, 17 * scale, 16 * scale, 14.5 * scale); ctx.stroke();
  text(ctx, String(cost), 17 * scale, 17 * scale, 17 * scale, '#4a2405');
  text(ctx, 'FLAME', 17 * scale, 35 * scale, 7.4 * scale, 'rgba(255,255,255,0.9)');

  // kind line
  const kindFull = `${KIND_LABEL[def.kind]} · ${rarity.label}${def.cn ? ' · ' + def.cn : ''}`;
  ctx.font = `700 ${9.6 * scale}px ${FONT}`;
  const kindLine = ctx.measureText(kindFull).width <= w - 46 * scale
    ? kindFull : `${KIND_LABEL[def.kind]} · ${rarity.label}`;
  text(ctx, kindLine, w / 2 - 6 * scale, 112 * scale, 9.2 * scale, kindColor);

  // rules text
  wrapText(ctx, def.text, w / 2, 126 * scale, w - 16 * scale, 13 * scale, 11 * scale, '#3d2f22', 'center', 600);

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
    ctx.fillStyle = '#c73e2e';
    circle(ctx, w - 16 * scale, 96 * scale, 15 * scale); ctx.fill();
    ctx.strokeStyle = '#fff3df'; ctx.lineWidth = 2.2;
    circle(ctx, w - 16 * scale, 96 * scale, 15 * scale); ctx.stroke();
    text(ctx, String(val), w - 16 * scale, 97 * scale, 16 * scale, '#ffffff');
  }
  // ferment badge
  if (inst.ferment > 0) {
    ctx.fillStyle = '#2e8a4d';
    rr(ctx, 5 * scale, 46 * scale, 56 * scale, 19 * scale, 9 * scale); ctx.fill();
    text(ctx, `FERMENT+${inst.ferment}`, 33 * scale, 56 * scale, 9 * scale, '#eaffef');
  }
  ctx.restore();
}

// ---------------------------------------------------------------- top bar
export function drawTopBar(ctx, G) {
  const { run, battle, t } = G;
  ctx.fillStyle = 'rgba(14,10,32,0.92)';
  ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = 'rgba(255,190,120,0.35)';
  ctx.fillRect(0, 47, W, 1.6);
  drawLantern(ctx, 30, 24, 13, '#ff5a47', t, 0);
  text(ctx, 'THREE LANTERNS', 52, 24, 16, '#ffe9bf', 'left');
  text(ctx, '夜市摊主', 236, 25, 13, 'rgba(255,220,190,0.75)', 'left', 600);

  const stats = [
    ['🪙 GOLD', String(run.gold), '#ffd93d'],
    ['★ REPUTATION', `${run.rep}/${run.maxRep}`, '#ff8fb3'],
    ['🌿 FRESHNESS', `${run.fresh}/${run.maxFresh}`, '#5ee08a'],
  ];
  let x = 318;
  for (const [label, val, color] of stats) {
    text(ctx, label, x, 15, 10.5, 'rgba(230,225,255,0.75)', 'left');
    text(ctx, val, x, 34, 17, color, 'left');
    x += label.length > 11 ? 138 : 104;
  }
  if (battle) {
    text(ctx, battle.isBoss ? 'DAWN INSPECTION' : `SERVED ${battle.served}/${battle.quota}`,
      742, 15, 10.5, 'rgba(230,225,255,0.75)', 'left');
    // quota pips
    for (let i = 0; i < battle.quota; i++) {
      ctx.fillStyle = i < battle.served ? '#ffd93d' : 'rgba(255,255,255,0.22)';
      circle(ctx, 748 + i * 17, 34, 6); ctx.fill();
    }
    text(ctx, `DECK ${battle.drawPile.length}`, 872, 15, 10.5, 'rgba(230,225,255,0.75)', 'left');
    text(ctx, `DISCARD ${battle.discard.length}`, 872, 34, 13, '#cdbcf5', 'left', 600);
    text(ctx, `TURN ${battle.turn}`, 972, 24, 14, '#ffe9bf', 'left');
  } else {
    text(ctx, `MENU-DECK ${run.deck.length} cards`, 760, 24, 14, '#cdbcf5', 'left', 600);
    text(ctx, run.quick ? 'QUICK NIGHT' : 'ONE NIGHT', 920, 24, 13, '#ffe9bf', 'left', 600);
    if (run.heat > 0) text(ctx, `HEAT ${'🌶'.repeat(run.heat)}`, 1028, 24, 13, '#ff8a7a', 'left');
  }
  drawButton(ctx, MUTE_RECT, G.muted ? '✕' : '♪', { hover: G.hover === 'mute', size: 17 });
  drawButton(ctx, PAUSE_RECT, '❚❚', { hover: G.hover === 'pause', size: 13 });
}

// Relic strip (small icons with tooltip-less labels on hover handled in main).
export function drawRelics(ctx, run, x, y, maxW) {
  if (!run.relics.length) {
    text(ctx, 'No relics yet — win a Challenge.', x, y + 16, 12, 'rgba(230,225,255,0.55)', 'left', 600);
    return;
  }
  run.relics.forEach((id, i) => {
    const rx = x + i * 46;
    if (rx > x + maxW - 40) return;
    ctx.fillStyle = 'rgba(42,32,74,0.9)';
    circle(ctx, rx + 19, y + 19, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.65)'; ctx.lineWidth = 1.6;
    circle(ctx, rx + 19, y + 19, 19); ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, y + 19, 14);
  });
}

// ---------------------------------------------------------------- battle
function drawIntent(ctx, cust, x, y, battle) {
  const tag = TAGS[cust.craving];
  const w = 232, h = 86;
  const bx = x - w / 2, by = y;
  ctx.fillStyle = 'rgba(5,3,14,0.4)';
  rr(ctx, bx + 3, by + 4, w, h, 13); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,234,0.97)';
  rr(ctx, bx, by, w, h, 13); ctx.fill();
  ctx.strokeStyle = cust.critic ? '#c77dff' : 'rgba(160,110,50,0.55)';
  ctx.lineWidth = cust.critic ? 3 : 1.8;
  rr(ctx, bx, by, w, h, 13); ctx.stroke();
  // speech tail
  ctx.fillStyle = 'rgba(255,248,234,0.97)';
  ctx.beginPath();
  ctx.moveTo(x - 10, by + h - 2); ctx.lineTo(x + 2, by + h + 13); ctx.lineTo(x + 13, by + h - 2);
  ctx.closePath(); ctx.fill();

  text(ctx, cust.name.toUpperCase(), x, by + 15, 13.5, '#33241a');
  // intent line: craving chip + patience + pay
  const label = `INTENT: wants ${tag.label}`;
  ctx.font = `700 12.5px ${FONT}`;
  const lw = ctx.measureText(label).width;
  ctx.fillStyle = tag.color;
  rr(ctx, x - lw / 2 - 7, by + 25, lw + 14, 21, 10); ctx.fill();
  text(ctx, label, x, by + 36, 12.5, '#241428');
  const patienceTxt = cust.type === 'boss'
    ? `phase patience ${cust.patience}`
    : `leaves in ${cust.patience} turn${cust.patience === 1 ? '' : 's'} · pays ${cust.pay}g${cust.critic ? ' · DISHES ONLY' : ''}${cust.influencer ? ' · LIVE!' : ''}`;
  text(ctx, patienceTxt, x, by + 56, 11.5, cust.patience <= 1 ? '#c92a1d' : '#6a5138', 'center', 700);
  // satisfaction bar
  const bw = w - 34;
  ctx.fillStyle = 'rgba(60,40,20,0.18)';
  rr(ctx, x - bw / 2, by + 66, bw, 11, 5.5); ctx.fill();
  const frac = Math.min(1, cust.filled / cust.appetite);
  const grad = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
  grad.addColorStop(0, '#f59a3c'); grad.addColorStop(1, '#57c785');
  ctx.fillStyle = grad;
  if (frac > 0) { rr(ctx, x - bw / 2, by + 66, Math.max(11, bw * frac), 11, 5.5); ctx.fill(); }
  text(ctx, `${Math.min(cust.filled, cust.appetite)}/${cust.appetite}`, x, by + 72, 10, '#33241a');
}

export function drawBattle(ctx, G) {
  const { run, battle, t } = G;
  drawBackground(ctx, W, H, t, {
    rain: battle.event && battle.event.id === 'rain',
    boss: battle.isBoss,
  });
  drawNeonSign(ctx, 640, 86, t);

  // boss phase tracker / event banner
  if (battle.isBoss) {
    const phase = BOSS_PHASES[battle.bossPhase];
    panel(ctx, 330, 118, 620, 54, 'rgba(30,16,44,0.92)', 'rgba(255,120,120,0.6)');
    text(ctx, `${phase.name}  ${phase.cn}`, 640, 136, 17, '#ffd7d7');
    text(ctx, phase.intent, 640, 157, 12.5, 'rgba(255,235,220,0.9)', 'center', 600);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < battle.bossPhase ? '#57c785' : i === battle.bossPhase ? '#ffd93d' : 'rgba(255,255,255,0.25)';
      circle(ctx, 596 + i * 44, 186, 9); ctx.fill();
      text(ctx, String(i + 1), 596 + i * 44, 187, 11, '#241428');
    }
  } else if (battle.event) {
    panel(ctx, 392, 116, 496, 40, 'rgba(30,16,44,0.85)', 'rgba(199,125,255,0.55)');
    text(ctx, `⚠ ${battle.event.title}`, 640, 137, 15, '#e6ccff');
  }

  // queue preview (right) and shift log (left)
  if (!battle.isBoss && battle.queue.length) {
    panel(ctx, 1088, 118, 178, 34 + Math.min(4, battle.queue.length) * 21, 'rgba(18,14,40,0.82)');
    text(ctx, 'NEXT IN QUEUE', 1177, 136, 11, 'rgba(230,225,255,0.8)');
    battle.queue.slice(0, 4).forEach((c, i) => {
      text(ctx, `${c.name} · ${TAGS[c.craving].label}`, 1100, 158 + i * 21, 11, '#e9e2ff', 'left', 600);
    });
  }
  panel(ctx, 14, 118, 192, 132, 'rgba(18,14,40,0.78)');
  text(ctx, 'STALL LOG', 26, 134, 11, 'rgba(230,225,255,0.8)', 'left');
  let logY = 153;
  for (const l of battle.log.slice(-5)) {
    if (logY > 238) break;
    const n = wrapText(ctx, l, 26, logY, 170, 13, 10.5, 'rgba(240,235,255,0.88)', 'left', 600);
    logY += n * 13 + 4;
  }

  // customers + intents
  const sel = G.sel != null ? battle.hand[G.sel] : null;
  const legal = sel ? legalTargets(battle, sel) : null;
  battle.customers.forEach((cust, i) => {
    const pos = customerPos(battle, i);
    const targetable = legal && legal.customers.includes(i);
    if (targetable) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
      ctx.lineWidth = 3.4;
      ellipse(ctx, pos.x, pos.y + 88, 66, 15); ctx.stroke();
    }
    drawPerson(ctx, pos.x, pos.y, pos.s, cust, t);
    drawIntent(ctx, cust, battle.isBoss ? 935 : pos.x, battle.isBoss ? 206 : 146, battle);
    if (targetable) {
      const tabX = battle.isBoss ? 935 : pos.x;
      const tabY = battle.isBoss ? 202 : 142;
      ctx.fillStyle = '#ffd93d';
      rr(ctx, tabX - 42, tabY - 13, 84, 24, 12); ctx.fill();
      text(ctx, '▼ SERVE', tabX, tabY, 13, '#4a2c05');
    }
  });

  // counter
  const counter = ctx.createLinearGradient(0, 486, 0, 548);
  counter.addColorStop(0, '#8a5a34');
  counter.addColorStop(0.14, '#6e4525');
  counter.addColorStop(1, '#452a16');
  ctx.fillStyle = counter;
  ctx.fillRect(150, 486, 980, 62);
  ctx.fillStyle = 'rgba(255,210,150,0.35)';
  ctx.fillRect(150, 486, 980, 4);
  ctx.strokeStyle = 'rgba(40,22,10,0.5)'; ctx.lineWidth = 2;
  for (let x = 210; x < 1130; x += 82) {
    ctx.beginPath(); ctx.moveTo(x, 492); ctx.lineTo(x, 544); ctx.stroke();
  }
  // menu board on the counter front
  panel(ctx, 505, 514, 270, 30, 'rgba(255,248,234,0.95)', 'rgba(140,90,40,0.7)');
  text(ctx, `MENU = YOUR DECK · ${run.deck.length} cards tonight`, 640, 530, 12, '#6a3a14');

  // pots
  battle.pots.forEach((pot, i) => {
    const r = potRect(i);
    const lane = LANES[i];
    const targetable = legal && legal.pots.includes(i);
    if (targetable) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
      ctx.lineWidth = 3.4;
      rr(ctx, r.x - 8, r.y - 40, r.w + 16, r.h + 52, 16); ctx.stroke();
      text(ctx, sel && cardDef(sel).kind === 'ingredient' ? '▼ ADD TO POT' : '▼ USE ON POT',
        r.cx, r.y - 52, 13.5, '#ffd93d');
    }
    drawPot(ctx, lane.id, r.x + 18, r.y + 6, r.w - 36, t, pot.heat, pot.closed);
    // lane label plate
    ctx.fillStyle = lane.dark;
    rr(ctx, r.cx - 74, r.y + 84, 148, 26, 13); ctx.fill();
    ctx.strokeStyle = lane.color; ctx.lineWidth = 1.8;
    rr(ctx, r.cx - 74, r.y + 84, 148, 26, 13); ctx.stroke();
    text(ctx, `${lane.name} ${lane.cn}`, r.cx, r.y + 98, 14, '#fff3df');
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
    if (pot.items.length === 1 && !pot.closed) {
      text(ctx, 'add 1 more to FUSE', r.cx, r.y - 48, 12, 'rgba(255,240,210,0.92)', 'center', 700);
    }
    if (pot.heat > 0 || pot.bonus > 0 || pot.tags.length) {
      const bits = [];
      if (pot.heat) bits.push(`heat +${pot.heat}`);
      if (pot.bonus) bits.push(`season +${pot.bonus}`);
      if (pot.tags.length) bits.push(pot.tags.map((tg) => TAGS[tg].label).join(' '));
      text(ctx, bits.join(' · '), r.cx, r.y + 74, 11.5, '#ffd9a8', 'center', 700);
    }
    // fusion preview banner
    const preview = fusionPreview(run, battle, i);
    if (preview) {
      const bw = 292;
      const bx = Math.max(12, Math.min(W - bw - 12, r.cx - bw / 2));
      const by = r.y - 94;
      const pulse = 0.75 + 0.25 * Math.sin(t * 5);
      ctx.fillStyle = `rgba(90,44,8,${0.94 * pulse + 0.06})`;
      rr(ctx, bx, by, bw, 52, 13); ctx.fill();
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.6;
      rr(ctx, bx, by, bw, 52, 13); ctx.stroke();
      text(ctx, `FUSION → ${preview.name}`, bx + bw / 2, by + 16, 14.5, '#ffe9bf');
      text(ctx, `new dish card · SERVE ${preview.serve} · ${preview.tags.map((tg) => TAGS[tg].label).join(' ')}`,
        bx + bw / 2, by + 36, 11, '#ffd9a8', 'center', 700);
      text(ctx, 'click pot to COOK (1 Flame)', bx + bw / 2, by + 63, 11.5, '#ffd93d', 'center', 700);
    }
    if (pot.closed) {
      text(ctx, '🌧 RAIN — LANE CLOSED', r.cx, r.y + 30, 15, '#bfe3ff');
    }
  });

  // energy lanterns (left) + deck/discard piles
  panel(ctx, 18, 470, 122, 150, 'rgba(18,14,40,0.85)');
  text(ctx, 'ENERGY', 79, 488, 11, 'rgba(230,225,255,0.85)');
  text(ctx, '炉火 FLAME', 79, 505, 11.5, '#ffb347');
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

  // end turn
  drawButton(ctx, END_TURN_RECT, 'END TURN', {
    hover: G.hover === 'endTurn', primary: true, size: 19,
    sub: 'kept cards ferment',
  });
  text(ctx, 'Space', END_TURN_RECT.x + END_TURN_RECT.w / 2, END_TURN_RECT.y + END_TURN_RECT.h + 16, 11,
    'rgba(240,235,255,0.7)', 'center', 600);

  // hand
  const rects = handRects(battle.hand.length);
  battle.hand.forEach((inst, i) => {
    const r = rects[i];
    const affordable = battle.flame >= cardCost(inst);
    const lift = G.sel === i ? 30 : (G.hoverCard === i ? 16 : 0);
    drawCard(ctx, inst, r.x, r.y, r.w, r.h, {
      rot: r.rot, lift, t, selected: G.sel === i, dim: !affordable,
    });
    // number key hint
    ctx.fillStyle = 'rgba(20,14,40,0.85)';
    circle(ctx, r.x + r.w / 2, r.y + r.h + 2 - lift, 10); ctx.fill();
    text(ctx, String(i + 1), r.x + r.w / 2, r.y + r.h + 3 - lift, 11, '#ffe9bf');
  });
  if (!battle.hand.length) {
    text(ctx, 'Hand empty — end the turn to draw.', 640, 620, 16, 'rgba(255,240,220,0.9)');
  }

  // powers in play
  const powerIds = Object.keys(battle.powers);
  if (powerIds.length) {
    panel(ctx, 1052, 330, 208, 34 + powerIds.length * 22, 'rgba(18,14,40,0.82)');
    text(ctx, 'EQUIPMENT IN PLAY', 1156, 348, 11, 'rgba(230,225,255,0.8)');
    powerIds.forEach((id, i) => {
      drawIcon(ctx, CARDS[id].icon, 1074, 370 + i * 22, 10);
      text(ctx, CARDS[id].name, 1092, 370 + i * 22, 11.5, '#e9e2ff', 'left', 600);
    });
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
  const ys = count === 1 ? [372] : count === 2 ? [282, 462] : [222, 372, 522];
  return { x, y: ys[node.idx] || 372 };
}
const NODE_COLORS = {
  open: '#ffb347', stall: '#57c785', challenge: '#ff5252', market: '#ffd93d',
  shelter: '#4aa8ff', regular: '#c77dff', boss: '#ff5a8a',
};

export function drawMap(ctx, G) {
  const { run, t } = G;
  drawBackground(ctx, W, H, t, { dim: 0.34 });
  text(ctx, 'ONE NIGHT ROUTE', 640, 84, 30, '#ffe9bf');
  text(ctx, 'Pick the next room — every road ends at the Dawn Inspection. Your menu-deck, gold and relics carry over.',
    640, 112, 14, 'rgba(240,235,255,0.9)', 'center', 600);

  // edges
  for (let tier = 0; tier < run.map.length - 1; tier++) {
    for (const a of run.map[tier]) {
      for (const b of run.map[tier + 1]) {
        const pa = mapNodePos(run, a), pb = mapNodePos(run, b);
        const travelled = tier < run.tier;
        ctx.strokeStyle = travelled ? 'rgba(255,205,120,0.75)' : 'rgba(220,210,255,0.28)';
        ctx.lineWidth = travelled ? 3 : 2;
        ctx.setLineDash(travelled ? [] : [6, 7]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + 26, pb.x, pb.y);
        ctx.stroke();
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
      const r = node.type === 'boss' ? 46 : 36;
      if (isNext) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 4.4);
        ctx.strokeStyle = `rgba(255,217,61,${pulse})`;
        ctx.lineWidth = 4;
        circle(ctx, p.x, p.y, r + 9 + Math.sin(t * 4.4) * 2.4); ctx.stroke();
        drawLantern(ctx, p.x, p.y - r - 26, 11, '#ffb347', t, node.idx * 2 + tier);
      }
      const grad = ctx.createRadialGradient(p.x - 10, p.y - 12, 4, p.x, p.y, r + 6);
      grad.addColorStop(0, isDone ? '#5a5470' : shade(NODE_COLORS[node.type], 40));
      grad.addColorStop(1, isDone ? '#35304a' : NODE_COLORS[node.type]);
      ctx.fillStyle = grad;
      circle(ctx, p.x, p.y, r); ctx.fill();
      ctx.strokeStyle = isNext ? '#ffd93d' : 'rgba(255,240,220,0.65)';
      ctx.lineWidth = isNext ? 3.4 : 2;
      circle(ctx, p.x, p.y, r); ctx.stroke();
      ctx.globalAlpha = isDone ? 0.55 : 1;
      drawIcon(ctx, def.icon, p.x, p.y, r * 0.52);
      ctx.globalAlpha = 1;
      if (isDone) text(ctx, '✓', p.x + r - 4, p.y - r + 6, 20, '#57c785');
      text(ctx, def.name, p.x, p.y + r + 16, 13.5, isNext ? '#ffd93d' : '#f2e9ff');
      text(ctx, def.cn, p.x, p.y + r + 33, 11.5, 'rgba(240,235,255,0.75)', 'center', 600);
    });
  });

  // bottom strip: relics + deck summary
  panel(ctx, 90, 616, 1100, 78, 'rgba(16,12,38,0.88)');
  text(ctx, 'RELICS', 116, 638, 11, 'rgba(230,225,255,0.8)', 'left');
  drawRelics(ctx, run, 112, 646, 560);
  text(ctx, `Menu-deck: ${run.deck.length} cards · fused dishes stay in your deck all night`,
    1168, 640, 13, '#e9e2ff', 'right', 600);
  text(ctx, 'Click a glowing room to go there. D = view deck · P = pause · M = mute',
    1168, 666, 12, 'rgba(240,235,255,0.7)', 'right', 600);
  drawTopBar(ctx, G);
}

// ---------------------------------------------------------------- choices
export function drawChoiceCards(ctx, G, title, subtitle, cards, footer) {
  const { t } = G;
  drawBackground(ctx, W, H, t, { dim: 0.42 });
  drawNeonSign(ctx, 640, 92, t);
  text(ctx, title, 640, 168, 30, '#ffe9bf');
  if (subtitle) wrapText(ctx, subtitle, 640, 200, 900, 19, 14.5, 'rgba(240,235,255,0.92)', 'center', 600);
  const n = cards.length;
  const w = 196, h = 272;
  const gap = n <= 3 ? 240 : 228;
  const x0 = (W - (gap * (n - 1) + w)) / 2;
  cards.forEach((entry, i) => {
    const x = x0 + i * gap;
    const y = 238 + (G.hoverCard === i ? -12 : 0);
    if (entry.sold) ctx.globalAlpha = 0.4;
    drawCard(ctx, entry.inst, x, y, w, h, { t, selected: G.hoverCard === i && !entry.sold });
    ctx.globalAlpha = 1;
    if (entry.price != null) {
      const afford = G.run.gold >= entry.price && !entry.sold;
      panel(ctx, x + w / 2 - 62, y + h + 12, 124, 34,
        afford ? 'rgba(60,40,8,0.94)' : 'rgba(40,36,52,0.94)',
        afford ? 'rgba(255,205,110,0.85)' : 'rgba(255,255,255,0.25)');
      text(ctx, entry.sold ? 'SOLD' : `🪙 ${entry.price} gold`, x + w / 2, y + h + 30, 15,
        afford ? '#ffd93d' : '#9a94ac');
    }
  });
  if (footer) text(ctx, footer, 640, 640, 13.5, 'rgba(240,235,255,0.85)', 'center', 600);
  drawTopBar(ctx, G);
  return cards.map((_, i) => ({ x: x0 + i * gap, y: 226, w, h: h + 60 }));
}
