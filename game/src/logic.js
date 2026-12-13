// Night Market Stall: Three Lanterns — pure game rules.
// No DOM, no canvas: the browser shell renders this state, and
// tests/run.mjs drives the exact same functions under node.
//
// Core loop: customers queue with a craving, patience and pay (their intent).
// You spend Flame (energy) to serve cards, or drop two ingredients into one
// of three lane pots — Wok, Grill, Dessert — to FUSE them into a new dish
// card that goes to your discard pile and is shuffled back into your deck.
// Cards left in hand at end of turn FERMENT: they grow stronger but clog
// your draw, because you only draw back up to your hand size.

import { CARDS, CARD_IDS, STARTER_DECK, FUSION_RECIPES, RELICS, RELIC_IDS, CUSTOMERS, LANES, BOSS_PHASES, EVENTS } from './data.js';

// ---------------------------------------------------------------- RNG
export class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + this.int(b - a + 1); }
  pick(arr) { return arr[this.int(arr.length)]; }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  chance(p) { return this.next() < p; }
}

// ---------------------------------------------------------------- cards
let nextUid = 1;
export function makeCard(id, extra = {}) {
  return { uid: nextUid++, id, up: false, ferment: 0, ...extra };
}
export function cardDef(inst) {
  if (inst.id === '__dish') {
    return {
      name: inst.dishName, kind: 'signature', rarity: 'dish',
      cost: 1, serve: inst.dishServe, tags: inst.dishTags || [], icon: 'platter',
      text: `Serve ${inst.dishServe}. Fused at your stall; shuffled back in.`,
    };
  }
  return CARDS[inst.id];
}
export function serveValue(inst) {
  const def = cardDef(inst);
  if (def.serve == null) return 0;
  return def.serve + (inst.up ? 3 : 0) + (inst.ferment || 0);
}
export function cardCost(inst) {
  const def = cardDef(inst);
  return Math.max(0, def.cost - (inst.up && def.kind === 'signature' && def.cost > 1 ? 1 : 0));
}

// ---------------------------------------------------------------- run / map
export function newRun(seed, heat = 0, quick = false) {
  const rng = new Rng(seed);
  const run = {
    seed, heat, quick,
    rngState: rng.s,
    gold: 60, rep: 20, maxRep: 20, fresh: 10, maxFresh: 12,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    tier: -1, // next choice is tier 0
    visited: [],
    stats: { served: 0, fused: 0, goldEarned: 0, shifts: 0 },
    over: null,
  };
  run.map = genMap(rng, quick);
  run.rngState = rng.s;
  return run;
}

export function genMap(rng, quick) {
  const tiers = quick ? 8 : 12;
  const map = [];
  for (let t = 0; t < tiers; t++) {
    if (t === 0) { map.push([{ type: 'open', tier: t, idx: 0, act: 0 }]); continue; }
    if (t === tiers - 1) { map.push([{ type: 'boss', tier: t, idx: 0, act: Math.floor(t / 4) }]); continue; }
    if (t === tiers - 2) {
      map.push([
        { type: 'shelter', tier: t, idx: 0, act: Math.floor(t / 4) },
        { type: 'market', tier: t, idx: 1, act: Math.floor(t / 4) },
      ]);
      continue;
    }
    const count = rng.chance(0.55) ? 3 : 2;
    const pool = ['stall', 'stall', 'stall', 'market', 'shelter', 'regular', 'challenge'];
    if (t < 2) pool.splice(pool.indexOf('challenge'), 1);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type = rng.pick(pool);
      if (nodes.some((n) => n.type === type) && rng.chance(0.7)) type = 'stall';
      nodes.push({ type, tier: t, idx: i, act: Math.floor(t / 4) });
    }
    if (t === 2 && !nodes.some((n) => n.type === 'market')) nodes[0].type = 'market';
    map.push(nodes);
  }
  return map;
}

export function runRng(run) {
  const rng = new Rng(run.rngState);
  return rng;
}
export function commitRng(run, rng) { run.rngState = rng.s; }

export function hasRelic(run, id) { return run.relics.includes(id); }

// Stall level grows with customers served + relics: the awning, sign and
// lantern string visibly upgrade as the night goes on (1..5).
export function stallLevel(run) {
  return Math.min(5, 1 + Math.floor((run.stats?.served || 0) / 6) + Math.floor(run.relics.length / 3));
}
export function relicChoices(run, rng, n = 3) {
  const left = RELIC_IDS.filter((id) => !run.relics.includes(id));
  const out = [];
  while (left.length && out.length < n) out.push(left.splice(rng.int(left.length), 1)[0]);
  return out;
}
export function gainRelic(run, rng) {
  const left = RELIC_IDS.filter((id) => !run.relics.includes(id));
  if (!left.length) return null;
  const id = rng.pick(left);
  run.relics.push(id);
  return id;
}

// ---------------------------------------------------------------- battle setup
const QUEUE_POOLS = [
  ['student', 'auntie', 'grandpa', 'worker', 'couple', 'baker', 'monk'],
  ['student', 'driver', 'spicefan', 'auntie', 'worker', 'couple', 'tourist', 'nurse', 'busker'],
  ['driver', 'spicefan', 'tourist', 'worker', 'influencer', 'auntie', 'critic', 'sailor', 'gambler'],
  ['sailor', 'gambler', 'critic', 'influencer', 'spicefan', 'tourist', 'nurse', 'driver'],
];

export function makeCustomer(rng, type, depth, run, eventId) {
  const base = CUSTOMERS[type];
  let craving = base.craving;
  if (eventId === 'heatwave' && rng.chance(0.6)) craving = rng.pick(['sweet', 'fresh']);
  if (eventId === 'exam_night' && rng.chance(0.7)) craving = 'cheap';
  if (eventId === 'food_tour' && rng.chance(0.7)) craving = 'fancy';
  const scale = 1 + depth * 0.09 + (run ? run.heat * 0.14 : 0);
  return {
    uid: nextUid++, type, name: base.name,
    craving,
    appetite: Math.round(base.appetite * scale),
    filled: 0,
    patience: Math.max(2, base.patience - (run && run.heat >= 2 ? 1 : 0)
      - (eventId === 'influencer' ? 1 : 0)
      + (run && hasRelic(run, 'queue_rope') ? 1 : 0) + (run && hasRelic(run, 'patience_clock') ? 1 : 0) - (eventId === 'midnight_sale' ? 1 : 0)),
    maxPatience: 0, // filled below
    pay: base.pay + depth * 2 + (eventId === 'festival' ? 4 : 0) + (eventId === 'wedding' ? 6 : 0) + (eventId === 'food_tour' ? 5 : 0) + (eventId === 'midnight_sale' ? 4 : 0) + (eventId === 'blackout' ? 2 : 0),
    critic: !!base.critic, influencer: !!base.influencer,
    matched: false, mood: 'waiting', look: rng.int(100000),
    hue: base.hue, build: base.build,
  };
}

export function startBattle(run, node) {
  const rng = runRng(run);
  const depth = node.tier;
  const isBoss = node.type === 'boss';
  const isChallenge = node.type === 'challenge';
  let event = null;
  if (!isBoss && depth >= 2 && rng.chance(isChallenge ? 0.75 : 0.4)) {
    event = rng.pick(EVENTS);
  }
  const quota = isBoss ? 3 : (run.quick ? 4 : 5) + (isChallenge ? 2 : 0) + Math.floor(depth / 4);
  const pool = QUEUE_POOLS[Math.min(3, Math.floor(depth / 3))];
  const queue = [];
  if (isBoss) {
    queue.push(bossCustomer(rng, 0, run));
  } else {
    const total = quota + 4;
    for (let i = 0; i < total; i++) {
      let type = rng.pick(pool);
      if (queue.length && queue[queue.length - 1].type === type) type = rng.pick(pool);
      if (event && event.id === 'critic_visit' && i === 2) type = 'critic';
      if (event && event.id === 'influencer' && i % 3 === 1) type = 'influencer';
      if (isChallenge && i === total - 2) type = rng.pick(['critic', 'tourist', 'spicefan']);
      queue.push(makeCustomer(rng, type, depth, run, event && event.id));
    }
  }
  for (const c of queue) c.maxPatience = c.patience;

  const battle = {
    node, depth, isBoss, isChallenge, event,
    quota, served: 0, lost: 0, turn: 1,
    customers: [], queue,
    pots: LANES.map((lane) => ({
      lane: lane.id, items: [], heat: 0, bonus: 0, tags: [],
      closed: !!((event && event.id === 'rain' && lane.id === 'dessert' && !hasRelic(run, 'rain_tarp')) || (event && event.id === 'typhoon' && lane.id === 'grill')),
    })),
    hand: [], drawPile: rng.shuffle(run.deck.map((c) => ({ ...c, ferment: 0 }))),
    discard: [], exhaust: [],
    flame: 3, maxFlame: 3,
    powers: {}, servedThisTurn: 0, combo: 0, comboBest: 0, combosLit: 0,
    bossPhase: isBoss ? 0 : -1,
    log: [], result: null, goldEarned: 0,
  };
  if (hasRelic(run, 'red_lantern')) battle.flame += 1;
  if (hasRelic(run, 'thermos')) run.fresh = Math.min(run.maxFresh, run.fresh + 2);
  if (hasRelic(run, 'copper_kettle')) run.fresh = Math.min(run.maxFresh, run.fresh + 1);
  if (event && event.id === 'blackout') battle.flame = Math.max(1, battle.flame - 1);
  while (battle.customers.length < 3 && battle.queue.length) {
    battle.customers.push(battle.queue.shift());
  }
  drawUpTo(run, battle, rng, 5);
  if (hasRelic(run, 'paper_menu')) drawCards(run, battle, rng, 1);
  commitRng(run, rng);
  log(battle, isBoss
    ? 'The dawn inspector steps up to your stall. Three phases of scrutiny.'
    : `Shift ${depth + 1}: serve ${quota} customers before your reputation runs out.`);
  if (event) log(battle, `${event.title} — ${event.text}`);
  return battle;
}

export function bossCustomer(rng, phase, run) {
  const p = BOSS_PHASES[phase];
  const c = {
    uid: nextUid++, type: 'boss', name: 'Dawn Inspector',
    craving: p.craving, appetite: p.appetite + (run ? run.heat * 6 : 0), filled: 0, // atlas: 34/38/42 at heat 0
    patience: 9, maxPatience: 9, pay: 0,
    critic: !!p.critic, influencer: false, matched: false, mood: 'stern',
    look: 777, hue: 220, build: 1.1, bossPhase: phase,
  };
  return c;
}

function log(battle, text) {
  battle.log.push(text);
  if (battle.log.length > 40) battle.log.shift();
}

// ---------------------------------------------------------------- deck ops
export function drawCards(run, battle, rng, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (!battle.drawPile.length) {
      if (!battle.discard.length) break;
      battle.drawPile = rng.shuffle(battle.discard.splice(0));
      log(battle, 'Discard shuffled back into your menu-deck.');
    }
    battle.hand.push(battle.drawPile.pop());
    drawn++;
  }
  return drawn;
}
export function drawUpTo(run, battle, rng, size) {
  return drawCards(run, battle, rng, Math.max(0, size - battle.hand.length));
}

export function fermentHand(run, battle, extra = 0) {
  const gain = 1 + extra
    + (battle.powers.icebox ? 1 : 0)
    + (battle.powers.ferment_crock ? 1 : 0)
    + (hasRelic(run, 'clay_jar') ? 1 : 0);
  let grown = 0;
  for (const inst of battle.hand) {
    const def = cardDef(inst);
    if (def.serve == null) continue;
    const g = gain + (inst.id === 'tofu' ? 2 : 0); // card text: Ferments +2 extra
    const before = inst.ferment || 0;
    inst.ferment = Math.min(8, before + g);
    if (inst.ferment > before) grown++;
  }
  return grown;
}

// ---------------------------------------------------------------- fusion
export function fusionPreview(run, battle, potIdx) {
  const pot = battle.pots[potIdx];
  if (!pot || pot.items.length !== 2) return null;
  const [a, b] = pot.items;
  const da = cardDef(a), db = cardDef(b);
  const lane = LANES[potIdx];
  const key = [a.id, b.id].sort().join('+');
  const recipe = FUSION_RECIPES[key];
  const laneFit = [da, db].filter((d) => d.lane === lane.id || d.lane === 'any').length;
  const serve = serveValue(a) + serveValue(b)
    + 4 + (recipe ? recipe.bonus : 0) + (laneFit === 2 ? 2 : 0)
    + pot.heat + pot.bonus
    + (battle.powers.bigwok ? 3 : 0)
    + (recipe && hasRelic(run, 'golden_wok') ? 4 : 0) + (recipe && hasRelic(run, 'recipe_scroll') ? 2 : 0) + (lane.id === 'grill' && hasRelic(run, 'iron_tongs') ? 3 : 0)
    + (hasRelic(run, 'brass_ladle') ? 2 : 0);
  const tags = [...new Set([...(da.tags || []), ...(db.tags || []), ...pot.tags, lane.tag, 'fancy'])];
  const name = recipe ? recipe.name : `${da.name.split(' ').pop()} & ${db.name.split(' ').pop()} ${lane.name === 'DESSERT' ? 'Sundae' : lane.name === 'GRILL' ? 'Skewer Plate' : 'Wok Toss'}`;
  return { name, serve, tags, recipe: !!recipe, laneFit };
}

export function cookPot(run, battle, potIdx, free = false) {
  const pot = battle.pots[potIdx];
  const preview = fusionPreview(run, battle, potIdx);
  if (!preview) return { ok: false, why: 'A pot needs exactly two ingredients to fuse.' };
  if (!free && battle.flame < 1) return { ok: false, why: 'Cooking costs 1 Flame.' };
  if (!free) battle.flame -= 1;
  const dish = makeCard('__dish', {
    dishName: preview.name, 
    dishServe: preview.serve, dishTags: preview.tags,
  });
  pot.items = []; pot.heat = 0; pot.bonus = 0; pot.tags = [];
  battle.discard.push(dish);
  run.stats.fused++;
  log(battle, `FUSED ${preview.name} (serve ${preview.serve}) — shuffled into your deck via discard.`);
  const events = [{ kind: 'fuse', pot: potIdx, dish }];
  if (hasRelic(run, 'three_lamps') || battle.powers.steam_basket) {
    const rng = runRng(run);
    drawCards(run, battle, rng, 1);
    commitRng(run, rng);
    events.push({ kind: 'draw', n: 1 });
  }
  return { ok: true, events, dish };
}

// ---------------------------------------------------------------- serving
export function serveTo(run, battle, custIdx, value, tags, sourceKind, cardId = null) {
  const cust = battle.customers[custIdx];
  if (!cust) return { ok: false, why: 'No customer there.' };
  const events = [];
  let dealt = value;
  const isDish = sourceKind === 'fused' || sourceKind === 'signature';
  if (cust.critic && !isDish) {
    log(battle, `${cust.name} sniffs and pushes it back. Only fused or signature dishes count.`);
    return { ok: true, dealt: 0, refused: true, events: [{ kind: 'refused', cust: custIdx }] };
  }
  const matched = tags.includes(cust.craving);
  if (cardId === 'combo_feast') dealt += Math.min(12, (battle.combo || 0) * 4);
  if (battle.isBoss && isDish && hasRelic(run, 'dawn_stamp')) dealt += 4;
  if (battle.isBoss && isDish && hasRelic(run, 'dawn_lantern')) dealt += 3;
  if (sourceKind === 'signature' && hasRelic(run, 'jade_spoon')) dealt += 3;
  if (sourceKind === 'signature' && battle.powers.menu_board) dealt += 3;
  if (matched) {
    dealt += Math.ceil(value * 0.5);
    cust.matched = true;
    // Lantern Combo: every craving match lights one of the three lanterns.
    const comboGain = battle.event && battle.event.id === 'combo_rush' ? 2 : 1;
    const comboBefore = battle.combo || 0;
    battle.combo = comboBefore + comboGain;
    battle.comboBest = Math.max(battle.comboBest || 0, battle.combo);
    events.push({ kind: 'combo', combo: battle.combo, cust: custIdx });
    if (Math.floor(battle.combo / 3) > Math.floor(comboBefore / 3)) {
      battle.combosLit = (battle.combosLit || 0) + 1;
      battle.flame += 1 + (battle.powers.dawn_bell ? 1 : 0);
      const rng = runRng(run);
      drawCards(run, battle, rng, 1);
      commitRng(run, rng);
      let gold = 0;
      if (hasRelic(run, 'combo_bell')) { gold = 12; run.gold += gold; battle.goldEarned += gold; }
      log(battle, `COMBO x${battle.combo}: all three lanterns blaze! +1 Flame, draw 1${gold ? `, +${gold} gold` : ''}.`);
      events.push({ kind: 'comboBurst', combo: battle.combo, gold });
    }
  } else if (!battle.powers.ferment_crock) {
    battle.combo = 0;
  }
  if (tags.includes('spicy') && hasRelic(run, 'chili_string')) dealt += 3;
  if (tags.includes('sweet') && hasRelic(run, 'sugar_jar')) dealt += 3;
  const tagRelics = { hot: 'spice_pouch', smoky: 'smoke_hook', fresh: 'fresh_basket', fancy: 'fancy_ribbon', cheap: 'cheap_ledger' };
  for (const [tag, relic] of Object.entries(tagRelics)) if (tags.includes(tag) && hasRelic(run, relic)) dealt += 3;
  if (cardId === 'herbal_soup') {
    for (const c of battle.customers) { c.patience += 1; c.maxPatience += 1; }
    log(battle, 'Herbal soup restores the whole queue: everyone +1 patience.');
  }
  cust.filled += dealt;
  cust.mood = matched ? 'delighted' : 'pleased';
  events.push({ kind: 'serve', cust: custIdx, dealt, matched });
  log(battle, `Served ${cust.name} for ${dealt}${matched ? ' (craving matched!)' : ''} — ${Math.min(cust.filled, cust.appetite)}/${cust.appetite}.`);

  if (battle.powers.luckycat && battle.servedThisTurn === 0) {
    const rng = runRng(run);
    drawCards(run, battle, rng, 1);
    commitRng(run, rng);
    events.push({ kind: 'draw', n: 1 });
  }
  battle.servedThisTurn++;

  if (cust.filled >= cust.appetite) {
    events.push(...customerSatisfied(run, battle, custIdx));
  }
  checkBattleEnd(run, battle);
  return { ok: true, dealt, matched, events };
}

function customerSatisfied(run, battle, custIdx) {
  const cust = battle.customers[custIdx];
  const events = [];
  if (battle.isBoss) {
    const phase = battle.bossPhase;
    log(battle, `${BOSS_PHASES[phase].name} — passed!`);
    events.push({ kind: 'bossPhase', phase });
    battle.served++;
    if (phase >= 2) {
      battle.customers.splice(custIdx, 1);
      battle.result = 'won';
      run.stats.served++;
      return events;
    }
    battle.bossPhase = phase + 1;
    const rng = runRng(run);
    battle.customers[custIdx] = bossCustomer(rng, battle.bossPhase, run);
    commitRng(run, rng);
    log(battle, `${BOSS_PHASES[battle.bossPhase].name}: ${BOSS_PHASES[battle.bossPhase].intent}`);
    return events;
  }
  let tip = cust.matched ? Math.ceil(cust.pay * 0.3) : 0;
  if (hasRelic(run, 'gold_chopsticks')) tip = Math.ceil(tip * 1.5);
  let pay = cust.pay + tip + (battle.powers.neonsign ? 3 : 0) + (hasRelic(run, 'tip_jar') ? 4 : 0);
  if (battle.event && battle.event.id === 'influencer') pay *= 2;
  run.gold += pay;
  battle.goldEarned += pay;
  run.stats.goldEarned += pay;
  run.stats.served++;
  battle.served++;
  if (battle.served % 3 === 0) run.rep = Math.min(run.maxRep, run.rep + 1);
  log(battle, `${cust.name} leaves happy and pays ${pay} gold${tip ? ` (tip ${tip})` : ''}. Served ${battle.served}/${battle.quota}.`);
  events.push({ kind: 'paid', cust: custIdx, pay, name: cust.name });
  battle.customers.splice(custIdx, 1);
  refillQueue(run, battle);
  return events;
}

function refillQueue(run, battle) {
  while (battle.customers.length < 3 && battle.queue.length && battle.served < battle.quota) {
    const c = battle.queue.shift();
    if (battle.powers.stools) { c.patience += 1; c.maxPatience += 1; }
    battle.customers.push(c);
    log(battle, `${c.name} steps up: wants ${c.craving.toUpperCase()}, patience ${c.patience}, pays ${c.pay}g.`);
  }
}

export function checkBattleEnd(run, battle) {
  if (battle.result) return battle.result;
  if (run.rep <= 0 || run.fresh <= 0) {
    battle.result = 'lost';
    run.over = run.rep <= 0 ? 'Your reputation hit zero — the street stops coming.' : 'Nothing fresh left to serve.';
  } else if (!battle.isBoss && battle.served >= battle.quota) {
    battle.result = 'won';
  } else if (!battle.isBoss && !battle.customers.length && !battle.queue.length) {
    battle.result = battle.served >= battle.quota ? 'won' : 'lost';
    if (battle.result === 'lost') run.over = 'The queue dried up before quota.';
  }
  return battle.result;
}

// ---------------------------------------------------------------- playing cards
// target: { type: 'customer'|'pot'|'self', idx }
export function legalTargets(battle, inst) {
  const def = cardDef(inst);
  if (def.kind === 'ingredient') {
    const pots = battle.pots.map((p, i) => (!p.closed && p.items.length < 2) ? i : -1).filter((i) => i >= 0);
    return { customers: battle.customers.map((_, i) => i), pots, self: false };
  }
  if (def.kind === 'signature') return { customers: battle.customers.map((_, i) => i), pots: [], self: false };
  if (def.kind === 'seasoning') return { customers: [], pots: battle.pots.map((p, i) => p.closed ? -1 : i).filter((i) => i >= 0), self: false };
  if (def.kind === 'equipment') return { customers: [], pots: [], self: true };
  // fire
  if (inst.id === 'highheat' || inst.id === 'woktoss') {
    return { customers: [], pots: battle.pots.map((p, i) => p.closed ? -1 : i).filter((i) => i >= 0), self: false };
  }
  return { customers: [], pots: [], self: true };
}

export function playCard(run, battle, handIdx, target) {
  const inst = battle.hand[handIdx];
  if (!inst) return { ok: false, why: 'No such card.' };
  const def = cardDef(inst);
  const cost = cardCost(inst);
  if (battle.flame < cost) return { ok: false, why: `Needs ${cost} Flame, you have ${battle.flame}.` };
  const legal = legalTargets(battle, inst);
  const rng = runRng(run);
  const events = [{ kind: 'play', card: inst, target }];
  const spend = () => { battle.flame -= cost; battle.hand.splice(handIdx, 1); };

  if (target.type === 'customer') {
    if (!legal.customers.includes(target.idx)) return { ok: false, why: 'That customer cannot take this.' };
    spend();
    const source = inst.id === '__dish' ? 'fused' : def.kind;
    const res = serveTo(run, battle, target.idx, serveValue(inst), def.tags || [], source, inst.id);
    battle.discard.push(inst);
    events.push(...(res.events || []));
    commitRng(run, rng);
    return { ok: true, events, dealt: res.dealt, refused: res.refused };
  }

  if (target.type === 'pot') {
    if (!legal.pots.includes(target.idx)) return { ok: false, why: 'That pot cannot take this.' };
    const pot = battle.pots[target.idx];
    spend();
    if (def.kind === 'ingredient') {
      inst.ferment = inst.ferment || 0;
      pot.items.push(inst);
      log(battle, `${def.name} into the ${LANES[target.idx].name} pot (${pot.items.length}/2).`);
      events.push({ kind: 'pot', pot: target.idx });
      const preview = fusionPreview(run, battle, target.idx);
      if (preview) log(battle, `Fusion ready: ${preview.name} (serve ${preview.serve}). Click the pot to cook for 1 Flame.`);
    } else if (def.kind === 'seasoning') {
      const bonus = (def.potBonus ?? { chilioil: 3, glaze: 3, fivespice: 4, pickled: 2, soy: 2, mint: 2, chilcrisp: 5 }[inst.id] ?? 0) + (inst.up ? 2 : 0);
      pot.bonus += bonus;
      for (const t of def.tags || []) if (!pot.tags.includes(t)) pot.tags.push(t);
      if (inst.id === 'pickled') fermentHand(run, battle, 0);
      if (inst.id === 'soy') drawCards(run, battle, rng, 1);
      if (inst.id === 'mint') run.fresh = Math.min(run.maxFresh, run.fresh + 1);
      if (def.draw) drawCards(run, battle, rng, def.draw);
      if (def.ferment) fermentHand(run, battle, def.ferment - 1);
      if (def.fresh) run.fresh = Math.min(run.maxFresh, run.fresh + def.fresh);
      battle.discard.push(inst);
      log(battle, `${def.name} seasons the ${LANES[target.idx].name} pot (+${bonus}).`);
      events.push({ kind: 'season', pot: target.idx });
    } else if (inst.id === 'highheat') {
      pot.heat += 3 + (inst.up ? 2 : 0);
      battle.discard.push(inst);
      log(battle, `High heat under the ${LANES[target.idx].name} pot (+${pot.heat} heat).`);
      events.push({ kind: 'heat', pot: target.idx });
    } else if (inst.id === 'woktoss') {
      battle.discard.push(inst);
      const res = cookPot(run, battle, target.idx, true);
      if (!res.ok) { // refund: put card back
        battle.hand.splice(handIdx, 0, inst);
        battle.discard.pop();
        battle.flame += cost;
        commitRng(run, rng);
        return { ok: false, why: res.why };
      }
      events.push(...res.events);
    }
    commitRng(run, rng);
    checkBattleEnd(run, battle);
    return { ok: true, events };
  }

  // self-target: fire & equipment
  if (!legal.self) return { ok: false, why: 'This card needs a target.' };
  spend();
  if (def.kind === 'equipment') {
    battle.powers[inst.id] = true;
    if (inst.id === 'stools') for (const c of battle.customers) { c.patience += 1; c.maxPatience += 1; }
    battle.exhaust.push(inst);
    log(battle, `${def.name} installed. ${def.text}`);
    events.push({ kind: 'power', id: inst.id });
  } else {
    if (inst.id === 'fan') { battle.flame += 1; drawCards(run, battle, rng, 1); }
    if (inst.id === 'charcoal') { battle.flame += 2; for (const p of battle.pots) p.heat += 1; }
    if (inst.id === 'simmer') { drawCards(run, battle, rng, 2); fermentHand(run, battle, 0); }
    if (inst.id === 'blueflame') { battle.flame += 3; drawCards(run, battle, rng, 2); }
    if (def.flame) battle.flame += def.flame;
    if (def.draw) drawCards(run, battle, rng, def.draw);
    if (def.heatAll) for (const p of battle.pots) p.heat += def.heatAll;
    if (def.combo) {
      battle.combo = (battle.combo || 0) + def.combo;
      battle.comboBest = Math.max(battle.comboBest || 0, battle.combo);
      if (battle.combo % 3 === 0) {
        battle.combosLit = (battle.combosLit || 0) + 1;
        battle.flame += 1 + (battle.powers.dawn_bell ? 1 : 0);
        drawCards(run, battle, rng, 1);
        events.push({ kind: 'comboBurst', combo: battle.combo, gold: 0 });
      } else events.push({ kind: 'combo', combo: battle.combo, cust: 0 });
    }
    battle.discard.push(inst);
    log(battle, `${def.name}. Flame now ${battle.flame}.`);
    events.push({ kind: 'fire', id: inst.id });
  }
  commitRng(run, rng);
  checkBattleEnd(run, battle);
  return { ok: true, events };
}

// Take a lone ingredient back out of a pot (forgiving misclick insurance).
export function reclaimPot(battle, potIdx) {
  const pot = battle.pots[potIdx];
  if (!pot || pot.items.length !== 1) return false;
  battle.hand.push(pot.items.pop());
  return true;
}

// ---------------------------------------------------------------- end of turn
export function endTurn(run, battle) {
  const events = [];
  const rng = runRng(run);
  // Boss ledger tax.
  if (battle.isBoss && battle.bossPhase === 1) {
    const tax = Math.min(6, run.gold);
    run.gold -= tax;
    if (tax < 6) { run.rep -= 2; log(battle, `Ledger tax unpaid: reputation -2.`); }
    else log(battle, `Ledger audit: 6 gold tax paid.`);
    events.push({ kind: 'tax', tax });
  }
  // Patience drains; the angry leave.
  const drain = battle.isBoss && battle.bossPhase === 2 ? 2 : 1;
  for (let i = battle.customers.length - 1; i >= 0; i--) {
    const c = battle.customers[i];
    c.patience -= drain;
    if (c.patience <= 0 && !battle.isBoss) {
      battle.customers.splice(i, 1);
      battle.lost++;
      if (!battle.powers.ferment_crock) battle.combo = 0;
      run.rep -= 2;
      run.fresh -= 1;
      log(battle, `${c.name} storms off hungry! Reputation -2, Freshness -1.`);
      events.push({ kind: 'stormOff', name: c.name });
    } else if (c.patience <= 0 && battle.isBoss) {
      run.rep -= 3;
      c.patience = 3;
      log(battle, 'The inspector taps the clipboard. Reputation -3, patience reset.');
      events.push({ kind: 'bossImpatient' });
    }
  }
  refillQueue(run, battle);
  // Fermentation: what you kept grows; what you kept clogs.
  const grown = fermentHand(run, battle, 0);
  if (grown) {
    log(battle, `${grown} kept card(s) ferment and grow stronger.`);
    events.push({ kind: 'ferment', n: grown });
  }
  battle.turn++;
  battle.servedThisTurn = 0;
  battle.flame = battle.maxFlame + (battle.powers.burner ? 1 : 0);
  drawUpTo(run, battle, rng, 5);
  if (hasRelic(run, 'paper_menu')) drawCards(run, battle, rng, 1);
  commitRng(run, rng);
  checkBattleEnd(run, battle);
  events.push({ kind: 'newTurn', turn: battle.turn });
  return events;
}

// ---------------------------------------------------------------- rewards & shop
export function rewardChoices(run, battle) {
  const rng = runRng(run);
  const pool = CARD_IDS.filter((id) => CARDS[id].rarity !== 'starter');
  const weighted = [];
  for (const id of pool) {
    const r = CARDS[id].rarity;
    const w = r === 'common' ? 5 : r === 'uncommon' ? 3 : 1 + Math.floor(battle.depth / 3);
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const picks = [];
  while (picks.length < 3) {
    const id = rng.pick(weighted);
    if (!picks.includes(id)) picks.push(id);
  }
  commitRng(run, rng);
  return picks;
}

export function cardPrice(run, id) {
  const base = { common: 45, uncommon: 70, rare: 110, starter: 30 }[CARDS[id].rarity] || 50;
  return Math.round(base * (hasRelic(run, 'old_scale') ? 0.75 : 1));
}

export function shopStock(run) {
  const rng = runRng(run);
  const pool = CARD_IDS.filter((id) => CARDS[id].rarity !== 'starter');
  const ids = [];
  while (ids.length < 4) {
    const id = rng.pick(pool);
    if (!ids.includes(id)) ids.push(id);
  }
  commitRng(run, rng);
  return ids.map((id) => ({ id, price: cardPrice(run, id), sold: false }));
}

export function addCardToDeck(run, id) {
  const inst = makeCard(id);
  run.deck.push(inst);
  return inst;
}
export function removeCardFromDeck(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i < 0) return false;
  run.deck.splice(i, 1);
  return true;
}
export function upgradeCardInDeck(run, uid) {
  const c = run.deck.find((x) => x.uid === uid);
  if (!c || c.up) return false;
  c.up = true;
  return true;
}

// After a won battle: fold the battle deck back (fused dishes you created
// stay in your menu-deck for the rest of the night — that is the point).
export function collectDeckAfterBattle(run, battle) {
  const all = [...battle.drawPile, ...battle.hand, ...battle.discard, ...battle.exhaust];
  for (const pot of battle.pots) all.push(...pot.items);
  run.deck = all.map((c) => ({ ...c, ferment: 0 }));
  run.stats.shifts++;
}

// ---------------------------------------------------------------- save
export function serializeRun(run) {
  return JSON.stringify({ v: 1, run, nextUid });
}
export function deserializeRun(text) {
  try {
    const data = JSON.parse(text);
    if (!data || data.v !== 1 || !data.run || !Array.isArray(data.run.deck)) return null;
    if (data.nextUid) nextUid = Math.max(nextUid, data.nextUid);
    return data.run;
  } catch {
    return null;
  }
}

export { CARDS, RELICS, LANES, BOSS_PHASES };
