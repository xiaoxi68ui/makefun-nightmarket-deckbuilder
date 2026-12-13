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

import { CARDS, CARD_IDS, STARTER_DECK, FUSION_RECIPES, RELICS, RELIC_IDS, CUSTOMERS, LANES, BOSS_PHASES, EVENTS, TAGS } from './data.js';

// ---------------------------------------------------------------- RNG
// Inherited Object.prototype keys ('constructor', '__proto__', 'toString')
// are not cards, relics, customers or tags: every data lookup is own-key.
const own = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);

export class Rng {
  constructor(seed) {
    let n = 0;
    try { n = Number(seed); } catch { n = 0; } // Symbol/BigInt seeds never throw
    this.s = (Number.isFinite(n) ? (n >>> 0) : 0) || 1;
  }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { n = Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0; return n ? Math.floor(this.next() * n) : 0; }
  range(a, b) { a = Number.isFinite(a) ? a : 0; b = Number.isFinite(b) ? b : a; return a + this.int(Math.max(0, b - a + 1)); }
  pick(arr) { return Array.isArray(arr) && arr.length ? arr[this.int(arr.length)] : undefined; }
  shuffle(arr) {
    if (!Array.isArray(arr)) return [];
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
  // extra carries dish fields only: it must never override identity
  // (a forged uid/id would duplicate or orphan the card in the deck).
  const { uid: _uid, id: _id, up, ferment, ...rest } = (extra && typeof extra === 'object') ? extra : {};
  return { uid: nextUid++, id, up: !!up, ferment: Number.isFinite(ferment) ? Math.max(0, Math.min(8, ferment)) : 0, ...rest };
}
export function cardDef(inst) {
  if (!inst || typeof inst !== 'object') return null;
  if (inst.id === '__dish') {
    // A fused dish from a hand-edited save must still read as a real card:
    // finite serve, a printable name, string tags only.
    const serve = Number.isFinite(inst.dishServe) ? Math.max(0, Math.min(200, inst.dishServe)) : 0; // save cap: a dish above it could never be re-saved
    return {
      name: typeof inst.dishName === 'string' && inst.dishName ? inst.dishName : 'Fused Dish',
      kind: 'signature', rarity: 'dish',
      cost: 1, serve, tags: Array.isArray(inst.dishTags) ? inst.dishTags.filter((t) => own(TAGS, t)) : [], // unknown/inherited tag would crash chip rendering
      icon: 'platter',
      text: `Serve ${serve}. Fused at your stall; shuffled back in.`,
    };
  }
  return own(CARDS, inst.id) ? CARDS[inst.id] : undefined;
}
export function serveValue(inst) {
  const def = cardDef(inst);
  if (!def || def.serve == null) return 0;
  const ferment = Number.isFinite(inst.ferment) ? Math.max(0, Math.min(8, inst.ferment)) : 0; // ferment cap is a rule, not just a save limit
  return def.serve + (inst.up ? 3 : 0) + ferment;
}
export function cardCost(inst) {
  const def = cardDef(inst);
  if (!def) return 0;
  // An upgrade must always do something: serve cards gain +3 serve,
  // utility cards (fire / equipment / pricey signatures) cost 1 less.
  const discount = inst.up && def.cost > 0
    && (def.serve == null || (def.kind === 'signature' && def.cost > 1)) ? 1 : 0;
  return Math.max(0, fin(def.cost) - discount);
}

// ---------------------------------------------------------------- run / map
export function newRun(seed, heat = 0, quick = false) {
  // Sanitize entry points: a NaN seed must serialize as a real seed and
  // heat is a 0..3 dial, never a negative appetite discount.
  seed = Number.isFinite(seed) ? Math.trunc(seed) : 1;
  heat = Number.isFinite(heat) ? Math.max(0, Math.min(3, Math.trunc(heat))) : 0;
  quick = !!quick;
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
  if (!rng || typeof rng.chance !== 'function' || typeof rng.pick !== 'function') rng = new Rng(1);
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
  return new Rng(run && Number.isFinite(run.rngState) ? run.rngState : 1);
}
export function commitRng(run, rng) { if (run && typeof run === 'object' && rng && Number.isFinite(rng.s)) run.rngState = rng.s; } // forged run value never throws

export function hasRelic(run, id) { return !!run && Array.isArray(run.relics) && run.relics.includes(id); }

// Stall level grows with customers served + relics: the awning, sign and
// lantern string visibly upgrade as the night goes on (1..5).
export function stallLevel(run) {
  if (!run) return 1;
  const served = Number.isFinite(run.stats?.served) ? Math.max(0, run.stats.served) : 0;
  const relics = Array.isArray(run.relics) ? run.relics.length : 0;
  return Math.min(5, 1 + Math.floor(served / 6) + Math.floor(relics / 3));
}
export function relicChoices(run, rng, n = 3) {
  if (!run || typeof run !== 'object' || !Array.isArray(run.relics) || !rng || typeof rng.int !== 'function') return []; // primitive run/rng never throws
  n = Number.isFinite(n) ? Math.max(0, Math.min(27, Math.trunc(n))) : 3;
  const left = RELIC_IDS.filter((id) => !run.relics.includes(id));
  const out = [];
  while (left.length && out.length < n) {
    const i = rng.int(left.length);
    if (!Number.isInteger(i) || i < 0 || i >= left.length) break; // forged rng must not mint undefined relics
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
export function gainRelic(run, rng) {
  if (!run || typeof run !== 'object' || !Array.isArray(run.relics) || !rng || typeof rng.pick !== 'function') return null; // primitive run/rng never throws
  const left = RELIC_IDS.filter((id) => !run.relics.includes(id));
  if (!left.length) return null;
  const id = rng.pick(left);
  if (!left.includes(id)) return null; // forged rng must not mint a relic that does not exist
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
  if (!rng || typeof rng.int !== 'function' || typeof rng.chance !== 'function' || typeof rng.pick !== 'function') rng = new Rng(1); // a missing/partial rng never crashes the queue
  depth = Number.isFinite(depth) ? Math.max(0, Math.min(11, Math.trunc(depth))) : 0;
  if (!own(CUSTOMERS, type)) type = 'student'; // corrupt/unknown/inherited type never crashes the queue
  const base = CUSTOMERS[type];
  const heat = run ? Math.max(0, Math.min(3, fin(run.heat))) : 0;
  let craving = base.craving;
  if (eventId === 'heatwave' && rng.chance(0.6)) craving = rng.pick(['sweet', 'fresh']);
  if (eventId === 'exam_night' && rng.chance(0.7)) craving = 'cheap';
  if (eventId === 'food_tour' && rng.chance(0.7)) craving = 'fancy';
  if (!own(TAGS, craving)) craving = base.craving; // a forged rng pick is not a craving
  const scale = 1 + depth * 0.09 + heat * 0.14;
  return {
    uid: nextUid++, type, name: base.name,
    craving,
    appetite: Math.round(base.appetite * scale),
    filled: 0,
    patience: Math.max(1, base.patience - (heat >= 2 ? 1 : 0) // event patience penalty really applies, floor 1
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
  if (!run || typeof run !== 'object') run = newRun(1);
  if (!Array.isArray(run.deck)) run.deck = [];
  run.deck = run.deck.filter((c) => cardDef(c)); // inherited/unknown ids are not menu cards
  if (run.deck.length < 5) run.deck = STARTER_DECK.map((id) => makeCard(id));
  if (!Array.isArray(run.relics)) run.relics = [];
  run.relics = run.relics.filter((id) => own(RELICS, id));
  run.heat = Math.max(0, Math.min(3, fin(run.heat)));
  run.maxFresh = fin(run.maxFresh, 12) > 0 ? fin(run.maxFresh, 12) : 12;
  run.fresh = Math.max(0, Math.min(run.maxFresh, fin(run.fresh, 10)));
  run.maxRep = fin(run.maxRep, 20) > 0 ? fin(run.maxRep, 20) : 20;
  run.rep = Math.max(0, Math.min(run.maxRep, fin(run.rep, 20)));
  run.gold = Math.max(0, fin(run.gold));
  if (!node || typeof node !== 'object') node = { type: 'stall', tier: 0, idx: 0 };
  const rng = runRng(run);
  const depth = Number.isFinite(node.tier) ? Math.max(0, Math.min(11, Math.trunc(node.tier))) : 0;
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
  if (hasRelic(run, 'copper_kettle')) run.fresh = Math.min(fin(run.maxFresh, 12), fin(run.fresh) + 1);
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
  phase = Math.max(0, Math.min(BOSS_PHASES.length - 1, Math.floor(fin(phase)) || 0));
  const p = BOSS_PHASES[phase];
  const c = {
    uid: nextUid++, type: 'boss', name: 'Dawn Inspector',
    craving: p.craving, appetite: p.appetite + (run ? Math.max(0, Math.min(3, fin(run.heat))) * 6 : 0), filled: 0, // atlas: 34/38/42 at heat 0
    patience: 9, maxPatience: 9, pay: 0,
    critic: !!p.critic, influencer: false, matched: false, mood: 'stern',
    look: 777, hue: 220, build: 1.1, bossPhase: phase,
  };
  return c;
}

function log(battle, text) {
  if (!battle) return;
  if (!Array.isArray(battle.log)) battle.log = []; // forged/legacy battle never crashes on its log
  battle.log.push(text);
  if (battle.log.length > 40) battle.log.shift();
}

// ---------------------------------------------------------------- deck ops
export function drawCards(run, battle, rng, n) {
  if (!battle || !Array.isArray(battle.hand) || !Array.isArray(battle.drawPile) || !Array.isArray(battle.discard)) return 0;
  if (!rng || typeof rng.shuffle !== 'function') rng = new Rng(1);
  // Hand cap: layout clamps at 60, and a forged pile must not be able to
  // force a hundred-thousand-card hand (memory + frame death).
  n = Number.isFinite(n) ? Math.max(0, Math.min(60 - battle.hand.length, Math.trunc(n))) : 0;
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
  if (!battle || !Array.isArray(battle.hand)) return 0;
  const target = Number.isFinite(size) ? Math.max(0, Math.min(60, Math.trunc(size))) : battle.hand.length;
  return drawCards(run, battle, rng, Math.max(0, target - battle.hand.length));
}

export function fermentHand(run, battle, extra = 0) {
  if (!battle || !Array.isArray(battle.hand) || !battle.powers) return 0;
  extra = Number.isFinite(extra) ? Math.max(0, Math.min(4, Math.trunc(extra))) : 0;
  const gain = 1 + extra
    + (battle.powers.icebox ? 1 : 0)
    + (battle.powers.ferment_crock ? 1 : 0)
    + (hasRelic(run, 'clay_jar') ? 1 : 0);
  let grown = 0;
  for (const inst of battle.hand) {
    const def = cardDef(inst);
    if (!def || def.serve == null) continue; // unknown card never crashes ferment
    const g = gain + (inst.id === 'tofu' ? 2 : 0); // card text: Ferments +2 extra
    const before = Number.isFinite(inst.ferment) ? Math.max(0, Math.min(8, inst.ferment)) : 0;
    inst.ferment = Math.min(8, before + g); // negative/string ferment heals instead of sticking
    if (inst.ferment > before) grown++;
  }
  return grown;
}

// ---------------------------------------------------------------- fusion
export function fusionPreview(run, battle, potIdx) {
  if (!battle || !Array.isArray(battle.pots)) return null;
  const pot = battle.pots[potIdx];
  if (!pot || !Array.isArray(pot.items) || pot.items.length !== 2) return null;
  const [a, b] = pot.items;
  const da = cardDef(a), db = cardDef(b);
  const lane = LANES[potIdx];
  if (!da || !db || !lane) return null; // unknown ingredient cannot fuse
  const key = [a.id, b.id].sort().join('+');
  // Recipe keys are canonical sorted pairs; the reverse fallback keeps a
  // future hand-authored key from silently making its recipe unreachable.
  const recipe = FUSION_RECIPES[key]
    || FUSION_RECIPES[[a.id, b.id].join('+')]
    || FUSION_RECIPES[[b.id, a.id].join('+')];
  const laneFit = [da, db].filter((d) => d.lane === lane.id || d.lane === 'any').length;
  const serve = serveValue(a) + serveValue(b)
    + 4 + (recipe ? recipe.bonus : 0) + (laneFit === 2 ? 2 : 0)
    + Math.max(0, Math.min(30, fin(pot.heat))) + Math.max(0, Math.min(30, fin(pot.bonus))) // forged heat/bonus cannot poison or inflate the dish past the save cap
    + (battle.powers?.bigwok ? 3 : 0)
    + (recipe && hasRelic(run, 'golden_wok') ? 4 : 0) + (recipe && hasRelic(run, 'recipe_scroll') ? 2 : 0) + (lane.id === 'grill' && hasRelic(run, 'iron_tongs') ? 3 : 0)
    + (hasRelic(run, 'brass_ladle') ? 2 : 0);
  const tags = [...new Set([...(da.tags || []), ...(db.tags || []), ...(Array.isArray(pot.tags) ? pot.tags.filter((t) => own(TAGS, t)) : []), lane.tag, 'fancy'])];
  const name = recipe ? recipe.name : `${da.name.split(' ').pop()} & ${db.name.split(' ').pop()} ${lane.name === 'DESSERT' ? 'Sundae' : lane.name === 'GRILL' ? 'Skewer Plate' : 'Wok Toss'}`;
  return { name, serve: Math.max(0, Math.min(200, serve)), tags, recipe: !!recipe, laneFit };
}

export function cookPot(run, battle, potIdx, free = false) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object' || battle.result) return { ok: false, why: 'This shift is already settled.' };
  if (!Array.isArray(battle.discard)) battle.discard = [];
  if (!battle.powers || typeof battle.powers !== 'object') battle.powers = {};
  if (!Number.isFinite(battle.flame)) battle.flame = 0;
  if (!Array.isArray(battle.pots)) return { ok: false, why: 'A pot needs exactly two ingredients to fuse.' };
  const pot = battle.pots[potIdx];
  if (pot && pot.closed) return { ok: false, why: 'That lane is closed this shift.' };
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
  if (!run.stats || typeof run.stats !== 'object') run.stats = { served: 0, fused: 0, goldEarned: 0, shifts: 0 };
  run.stats.fused = (Number.isFinite(run.stats.fused) ? run.stats.fused : 0) + 1;
  log(battle, `FUSED ${preview.name} (serve ${preview.serve}) — shuffled into your deck via discard.`);
  const events = [{ kind: 'fuse', pot: potIdx, dish }];
  const fusionDraws = (hasRelic(run, 'three_lamps') ? 1 : 0)
    + (battle.powers.steam_basket ? 1 : 0); // relic + power stack: each text promises a draw
  if (fusionDraws) {
    const rng = runRng(run);
    const drawn = drawCards(run, battle, rng, fusionDraws);
    commitRng(run, rng);
    if (drawn) events.push({ kind: 'draw', n: drawn });
  }
  return { ok: true, events, dish };
}

// ---------------------------------------------------------------- serving
// The one dealt-value rule, shared by serving, the turn ledger and the
// EXACT intent marker: a preview can never promise a number the serve
// itself would not deal. Pure: reads combo/powers/relics, mutates none.
export function dealtValue(run, battle, cust, inst) {
  const def = cardDef(inst);
  if (!def || def.serve == null || !cust || typeof cust !== 'object') return null;
  const isDish = inst.id === '__dish' || def.kind === 'signature';
  if (cust.critic && !isDish) return { dealt: 0, matched: false, refused: true };
  const value = serveValue(inst);
  const tags = Array.isArray(def.tags) ? def.tags.filter((t) => own(TAGS, t)) : [];
  const matched = own(TAGS, cust.craving) && tags.includes(cust.craving);
  let dealt = value;
  if (inst.id === 'combo_feast') dealt += Math.min(12, Math.max(0, fin(battle?.combo)) * 4);
  if (battle?.isBoss && hasRelic(run, 'dawn_stamp')) dealt += 4; // text: every dish, raw ingredients included
  if (battle?.isBoss && isDish && hasRelic(run, 'dawn_lantern')) dealt += 3;
  if (def.kind === 'signature' && hasRelic(run, 'jade_spoon')) dealt += 3;
  if (def.kind === 'signature' && battle?.powers?.menu_board) dealt += 3;
  if (matched) dealt += Math.ceil(value * 0.5);
  const tagRelics = { spicy: 'chili_string', sweet: 'sugar_jar', hot: 'spice_pouch', smoky: 'smoke_hook', fresh: 'fresh_basket', fancy: 'fancy_ribbon', cheap: 'cheap_ledger' };
  for (const [tag, relic] of Object.entries(tagRelics)) if (tags.includes(tag) && hasRelic(run, relic)) dealt += 3;
  return { dealt, matched, refused: false };
}
export function serveTo(run, battle, custIdx, value, tags, sourceKind, cardId = null) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object' || battle.result) return { ok: false, why: 'This shift is already settled.' };
  if (!Array.isArray(battle.customers) || !Number.isInteger(custIdx)) return { ok: false, why: 'No customer there.' };
  battle.combo = Math.max(0, fin(battle.combo));
  battle.comboBest = Math.max(battle.combo, fin(battle.comboBest));
  battle.combosLit = Math.max(0, Math.trunc(fin(battle.combosLit)));
  battle.flame = Math.max(0, fin(battle.flame));
  battle.goldEarned = fin(battle.goldEarned);
  battle.servedThisTurn = Math.max(0, fin(battle.servedThisTurn));
  run.gold = Math.max(0, fin(run.gold));
  if (!battle.powers || typeof battle.powers !== 'object') battle.powers = {};
  if (!run.stats || typeof run.stats !== 'object') run.stats = { served: 0, fused: 0, goldEarned: 0, shifts: 0 };
  const cust = battle.customers[custIdx];
  if (!cust || typeof cust !== 'object') return { ok: false, why: 'No customer there.' };
  // Forged customer numbers fail safe instead of poisoning filled/pay.
  cust.appetite = Number.isFinite(cust.appetite) && cust.appetite > 0 ? cust.appetite : 1;
  cust.filled = Number.isFinite(cust.filled) ? Math.max(0, cust.filled) : 0;
  cust.pay = Number.isFinite(cust.pay) ? Math.max(0, cust.pay) : 0;
  cust.patience = Number.isFinite(cust.patience) ? cust.patience : 3;
  cust.maxPatience = Number.isFinite(cust.maxPatience) ? cust.maxPatience : cust.patience;
  if (typeof cust.name !== 'string' || !cust.name) cust.name = 'Customer';
  if (!own(TAGS, cust.craving)) cust.craving = 'hot';
  // A NaN/negative serve must never poison filled/appetite math.
  value = Number.isFinite(value) ? Math.max(0, Math.min(999, value)) : 0; // dealt stays a printable, saveable number
  tags = Array.isArray(tags) ? tags.filter((t) => own(TAGS, t)) : []; // a string/forged tag list never matches by substring
  const events = [];
  let dealt = value;
  const isDish = sourceKind === 'fused' || sourceKind === 'signature';
  if (cust.critic && !isDish) {
    log(battle, `${cust.name} sniffs and pushes it back. Only fused or signature dishes count.`);
    return { ok: true, dealt: 0, refused: true, events: [{ kind: 'refused', cust: custIdx }] };
  }
  const matched = tags.includes(cust.craving);
  if (cardId === 'combo_feast') dealt += Math.min(12, (battle.combo || 0) * 4);
  if (battle.isBoss && hasRelic(run, 'dawn_stamp')) dealt += 4; // text: every dish, raw ingredients included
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
    for (const c of battle.customers) {
      if (!c || typeof c !== 'object') continue; // a forged queue slot never crashes the soup
      c.patience = fin(c.patience, 3) + 1; c.maxPatience = fin(c.maxPatience, c.patience) + 1;
    }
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
    // A forged/out-of-range phase must not index past the phase table.
    const phase = Math.max(0, Math.min(BOSS_PHASES.length - 1, Math.trunc(fin(battle.bossPhase))));
    battle.bossPhase = phase;
    battle.served = Math.max(0, Math.trunc(fin(battle.served)));
    log(battle, `${BOSS_PHASES[phase].name} — passed!`);
    events.push({ kind: 'bossPhase', phase });
    battle.served++;
    if (phase >= 2) {
      battle.customers.splice(custIdx, 1);
      battle.result = 'won';
      run.stats.served = Math.max(0, fin(run.stats.served)) + 1;
      return events;
    }
    battle.bossPhase = phase + 1;
    const rng = runRng(run);
    battle.customers[custIdx] = bossCustomer(rng, battle.bossPhase, run);
    commitRng(run, rng);
    log(battle, `${BOSS_PHASES[battle.bossPhase].name}: ${BOSS_PHASES[battle.bossPhase].intent}`);
    return events;
  }
  cust.pay = Number.isFinite(cust.pay) ? Math.max(0, cust.pay) : 0;
  if (!run.stats || typeof run.stats !== 'object') run.stats = { served: 0, fused: 0, goldEarned: 0, shifts: 0 };
  let tip = cust.matched ? Math.ceil(cust.pay * 0.3) : 0;
  if (hasRelic(run, 'gold_chopsticks')) tip = Math.ceil(tip * 1.5);
  let pay = cust.pay + tip + (battle.powers.neonsign ? 3 : 0) + (hasRelic(run, 'tip_jar') ? 4 : 0);
  if (battle.event && battle.event.id === 'influencer') pay *= 2;
  run.gold = Math.max(0, fin(run.gold)) + pay;
  battle.goldEarned = fin(battle.goldEarned) + pay;
  run.stats.goldEarned = fin(run.stats.goldEarned) + pay;
  run.stats.served++;
  battle.served++;
  if (battle.served % 3 === 0) run.rep = Math.min(fin(run.maxRep, 20), fin(run.rep) + 1);
  log(battle, `${cust.name} leaves happy and pays ${pay} gold${tip ? ` (tip ${tip})` : ''}. Served ${battle.served}/${battle.quota}.`);
  events.push({ kind: 'paid', cust: custIdx, pay, name: cust.name });
  battle.customers.splice(custIdx, 1);
  refillQueue(run, battle);
  return events;
}

function refillQueue(run, battle) {
  if (!Array.isArray(battle.customers)) battle.customers = [];
  if (!Array.isArray(battle.queue)) battle.queue = [];
  if (!battle.powers || typeof battle.powers !== 'object') battle.powers = {};
  while (battle.customers.length < 3 && battle.queue.length && battle.served < battle.quota) {
    const c = battle.queue.shift();
    if (!c || typeof c !== 'object') continue;
    if (!Number.isFinite(c.patience)) c.patience = 3;
    if (!Number.isFinite(c.maxPatience)) c.maxPatience = c.patience;
    if (typeof c.name !== 'string' || !c.name) c.name = 'Customer';
    if (!own(TAGS, c.craving)) c.craving = 'hot';
    if (!Number.isFinite(c.pay)) c.pay = 0;
    if (battle.powers.stools) { c.patience += 1; c.maxPatience += 1; }
    battle.customers.push(c);
    log(battle, `${c.name} steps up: wants ${c.craving.toUpperCase()}, patience ${c.patience}, pays ${c.pay}g.`);
  }
}

export function checkBattleEnd(run, battle) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object') return null; // primitive run/battle never throws
  if (battle.result) return battle.result;
  if (!Array.isArray(battle.customers)) battle.customers = [];
  if (!Array.isArray(battle.queue)) battle.queue = [];
  run.rep = Math.max(0, fin(run.rep, 20));
  run.fresh = Math.max(0, fin(run.fresh, 10));
  battle.served = Math.max(0, fin(battle.served));
  battle.quota = Math.max(1, fin(battle.quota, 5));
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
  if (!battle || !def || !Array.isArray(battle.pots) || !Array.isArray(battle.customers)) return { customers: [], pots: [], self: false };
  const custIdx = battle.customers.map((c, i) => (c && typeof c === 'object') ? i : -1).filter((i) => i >= 0);
  const isPot = (p) => !!p && typeof p === 'object' && !Array.isArray(p) && !p.closed; // a primitive pot slot is not a pot
  if (def.kind === 'ingredient') {
    const pots = battle.pots.map((p, i) => (isPot(p) && Array.isArray(p.items) && p.items.length < 2) ? i : -1).filter((i) => i >= 0);
    return { customers: custIdx, pots, self: false };
  }
  if (def.kind === 'signature') return { customers: custIdx, pots: [], self: false };
  if (def.kind === 'seasoning') return { customers: [], pots: battle.pots.map((p, i) => (isPot(p) ? i : -1)).filter((i) => i >= 0), self: false };
  if (def.kind === 'equipment') {
    // A second copy of an installed power does nothing: never promise a
    // play that only exhausts the card and burns Flame.
    return { customers: [], pots: [], self: !(battle.powers && battle.powers[inst.id]) };
  }
  // fire
  if (inst.id === 'woktoss') {
    // Only a full pot can be tossed: legal targets must never promise a
    // play that playCard then refunds.
    return { customers: [], pots: battle.pots.map((p, i) => (isPot(p) && Array.isArray(p.items) && p.items.length === 2) ? i : -1).filter((i) => i >= 0), self: false };
  }
  if (inst.id === 'highheat') {
    return { customers: [], pots: battle.pots.map((p, i) => (isPot(p) ? i : -1)).filter((i) => i >= 0), self: false };
  }
  return { customers: [], pots: [], self: true };
}

export function playCard(run, battle, handIdx, target) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object' || battle.result) return { ok: false, why: 'This shift is already settled.' };
  if (!Array.isArray(battle.hand)) battle.hand = [];
  if (!Array.isArray(battle.discard)) battle.discard = [];
  if (!Array.isArray(battle.exhaust)) battle.exhaust = [];
  if (!Array.isArray(battle.pots)) battle.pots = LANES.map((lane) => ({ lane: lane.id, items: [], heat: 0, bonus: 0, tags: [], closed: false }));
  if (!battle.powers || typeof battle.powers !== 'object') battle.powers = {};
  if (!Number.isFinite(battle.flame)) battle.flame = 0;
  if (!run.stats || typeof run.stats !== 'object') run.stats = { served: 0, fused: 0, goldEarned: 0, shifts: 0 };
  if (!target || typeof target !== 'object') target = { type: 'self' };
  const inst = battle.hand[handIdx];
  if (!inst) return { ok: false, why: 'No such card.' };
  const def = cardDef(inst);
  if (!def) return { ok: false, why: 'That card is not on the menu.' };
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
    if (!Array.isArray(pot.tags)) pot.tags = [];
    pot.bonus = fin(pot.bonus); pot.heat = fin(pot.heat);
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
      if (inst.id === 'mint') run.fresh = Math.min(fin(run.maxFresh, 12), fin(run.fresh) + 1);
      if (def.draw) drawCards(run, battle, rng, def.draw);
      if (def.ferment) fermentHand(run, battle, def.ferment - 1);
      if (def.fresh) run.fresh = Math.min(fin(run.maxFresh, 12), fin(run.fresh) + def.fresh);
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
      if (inst.up) { // upgraded fire draws, like every other upgraded fire card
        const drawn = drawCards(run, battle, rng, 1);
        if (drawn) events.push({ kind: 'draw', n: drawn });
      }
    }
    commitRng(run, rng);
    checkBattleEnd(run, battle);
    return { ok: true, events };
  }

  // self-target: fire & equipment
  if (!legal.self) return { ok: false, why: def.kind === 'equipment' ? `${def.name} is already installed.` : 'This card needs a target.' };
  spend();
  if (def.kind === 'equipment') {
    battle.powers[inst.id] = true;
    if (inst.id === 'stools') for (const c of battle.customers) {
      if (!c || typeof c !== 'object') continue; // forged queue slot never crashes the install
      c.patience = fin(c.patience, 3) + 1; c.maxPatience = fin(c.maxPatience, c.patience) + 1;
    }
    battle.exhaust.push(inst);
    log(battle, `${def.name} installed. ${def.text}`);
    events.push({ kind: 'power', id: inst.id });
  } else {
    if (inst.id === 'fan') { battle.flame += 1; drawCards(run, battle, rng, 1); }
    if (inst.id === 'charcoal') { battle.flame += 2; for (const p of battle.pots) if (p && typeof p === 'object') p.heat = fin(p.heat) + 1; }
    if (inst.id === 'simmer') { drawCards(run, battle, rng, 2); fermentHand(run, battle, 0); }
    if (inst.id === 'blueflame') { battle.flame += 3; drawCards(run, battle, rng, 2); }
    if (def.flame) battle.flame += def.flame;
    if (def.draw) drawCards(run, battle, rng, def.draw);
    if (def.heatAll) for (const p of battle.pots) if (p && typeof p === 'object') p.heat = fin(p.heat) + def.heatAll;
    if (def.combo) {
      battle.combo = (battle.combo || 0) + def.combo;
      battle.comboBest = Math.max(battle.comboBest || 0, battle.combo);
      if (battle.combo % 3 === 0) {
        battle.combosLit = (battle.combosLit || 0) + 1;
        battle.flame += 1 + (battle.powers.dawn_bell ? 1 : 0);
        drawCards(run, battle, rng, 1);
        // Combo Bell pays on every burst, however the third lantern lit:
        // a Sparkler burst is still a burst (text: every 3rd lantern).
        let gold = 0;
        if (hasRelic(run, 'combo_bell')) { gold = 12; run.gold = Math.max(0, fin(run.gold)) + gold; battle.goldEarned = fin(battle.goldEarned) + gold; }
        events.push({ kind: 'comboBurst', combo: battle.combo, gold });
      } else events.push({ kind: 'combo', combo: battle.combo, cust: 0 });
    }
    if (inst.up) drawCards(run, battle, rng, 1);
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
  if (!battle || battle.result || !Array.isArray(battle.pots)) return false;
  if (!Array.isArray(battle.hand)) battle.hand = [];
  const pot = battle.pots[potIdx];
  if (!pot || pot.closed || !Array.isArray(pot.items) || pot.items.length !== 1) return false;
  battle.hand.push(pot.items.pop());
  return true;
}

// ---------------------------------------------------------------- end of turn
export function endTurn(run, battle) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object' || battle.result) return []; // settled battle: patience/gold never drain twice
  if (!Array.isArray(battle.customers)) battle.customers = [];
  if (!Array.isArray(battle.queue)) battle.queue = [];
  if (!battle.powers || typeof battle.powers !== 'object') battle.powers = {};
  run.gold = Math.max(0, fin(run.gold));
  run.rep = Math.max(0, fin(run.rep));
  run.fresh = Math.max(0, fin(run.fresh));
  battle.maxFlame = Math.max(1, Math.min(9, fin(battle.maxFlame, 3) || 3));
  battle.turn = Math.max(1, Math.trunc(fin(battle.turn, 1)) || 1);
  battle.lost = Math.max(0, Math.trunc(fin(battle.lost)));
  if (battle.isBoss) battle.bossPhase = Math.max(0, Math.min(BOSS_PHASES.length - 1, Math.trunc(fin(battle.bossPhase))));
  const events = [];
  const rng = runRng(run);
  // Boss ledger tax.
  if (battle.isBoss && battle.bossPhase === 1) {
    const tax = Math.min(6, Math.max(0, run.gold));
    run.gold -= tax;
    if (tax < 6) {
      run.rep = Math.max(0, run.rep - 2);
      log(battle, `Ledger tax: paid ${tax} of 6 gold; shortfall costs reputation -2.`);
    } else log(battle, `Ledger audit: 6 gold tax paid.`);
    events.push({ kind: 'tax', tax, short: 6 - tax });
  }
  // Patience drains; the angry leave.
  const drain = battle.isBoss && battle.bossPhase === 2 ? 2 : 1;
  for (let i = battle.customers.length - 1; i >= 0; i--) {
    const c = battle.customers[i];
    if (!c || typeof c !== 'object') { battle.customers.splice(i, 1); continue; }
    if (!Number.isFinite(c.patience)) c.patience = 3;
    if (typeof c.name !== 'string' || !c.name) c.name = 'Customer';
    c.patience -= drain;
    if (c.patience <= 0 && !battle.isBoss) {
      battle.customers.splice(i, 1);
      battle.lost++;
      if (!battle.powers.ferment_crock) battle.combo = 0;
      run.rep = Math.max(0, run.rep - 2);
      run.fresh = Math.max(0, run.fresh - 1);
      log(battle, `${c.name} storms off hungry! Reputation -2, Freshness -1.`);
      events.push({ kind: 'stormOff', name: c.name });
    } else if (c.patience <= 0 && battle.isBoss) {
      run.rep = Math.max(0, run.rep - 3);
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
  if (!run || !battle) return [];
  const depth = Number.isFinite(battle.depth) ? Math.max(0, Math.min(11, Math.trunc(battle.depth))) : 0; // forged depth must not blow up the weighted pool
  const rng = runRng(run);
  const pool = CARD_IDS.filter((id) => CARDS[id].rarity !== 'starter');
  const weighted = [];
  for (const id of pool) {
    const r = CARDS[id].rarity;
    const w = r === 'common' ? 5 : r === 'uncommon' ? 3 : 1 + Math.floor(depth / 3);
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
  if (!own(CARDS, id)) return 0;
  const base = { common: 45, uncommon: 70, rare: 110, starter: 30 }[CARDS[id].rarity] || 50;
  return Math.round(base * (hasRelic(run, 'old_scale') ? 0.75 : 1));
}

export function shopStock(run) {
  if (!run || typeof run !== 'object') return []; // forged run stocks nothing, never throws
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
  if (!run || !Array.isArray(run.deck) || !own(CARDS, id)) return null;
  if (run.deck.length >= 200) return null; // menu cap matches the save cap: the deck must stay re-saveable
  const inst = makeCard(id);
  run.deck.push(inst);
  return inst;
}
export function removeCardFromDeck(run, uid) {
  // Menu floor: thinning below a full opening hand soft-locks the night.
  if (!run || !Array.isArray(run.deck) || run.deck.length <= 5) return false;
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i < 0) return false;
  run.deck.splice(i, 1);
  return true;
}
export function upgradeCardInDeck(run, uid) {
  if (!run || !Array.isArray(run.deck)) return false;
  const c = run.deck.find((x) => x.uid === uid);
  if (!c || c.up) return false;
  c.up = true;
  return true;
}

// After a won battle: fold the battle deck back (fused dishes you created
// stay in your menu-deck for the rest of the night — that is the point).
export function collectDeckAfterBattle(run, battle) {
  if (!run || typeof run !== 'object' || !battle || typeof battle !== 'object') return; // primitive run/battle never throws
  const pile = (a) => (Array.isArray(a) ? a : []);
  const all = [...pile(battle.drawPile), ...pile(battle.hand), ...pile(battle.discard), ...pile(battle.exhaust)];
  for (const pot of pile(battle.pots)) all.push(...pile(pot && pot.items));
  const seen = new Set();
  const collected = [];
  for (const c of all) {
    if (!c || !cardDef(c)) continue;
    // A real duplicate uid is the same card in two piles: keep one.
    // A missing/invalid uid is a distinct card: reissue, never drop it
    // (dropping could shrink the menu below the opening-hand floor).
    if (Number.isInteger(c.uid) && c.uid > 0) {
      if (seen.has(c.uid)) continue;
      seen.add(c.uid);
      collected.push({ ...c, ferment: 0 });
    } else {
      const uid = nextUid++;
      seen.add(uid);
      collected.push({ ...c, uid, ferment: 0 });
    }
  }
  // Menu floor: a forged/empty battle must not soft-lock the night with
  // a deck below a full opening hand. Menu cap: the save rejects decks
  // over 200, so collecting past it would silently lose the checkpoint.
  if (collected.length >= 5) run.deck = collected.slice(0, 200);
  else if (!Array.isArray(run.deck) || run.deck.filter((c) => cardDef(c)).length < 5) {
    run.deck = STARTER_DECK.map((id) => makeCard(id));
  }
  if (!run.stats || typeof run.stats !== 'object') run.stats = { served: 0, fused: 0, goldEarned: 0, shifts: 0 };
  run.stats.shifts = (Number.isFinite(run.stats.shifts) ? run.stats.shifts : 0) + 1;
}

// ---------------------------------------------------------------- save
export function serializeRun(run) {
  try { return JSON.stringify({ v: 1, run, nextUid }); }
  catch { return ''; } // circular/forged run serializes to no-save, never throws
}
export function deserializeRun(text) {
  try {
    const data = JSON.parse(text);
    const run = data && data.v === 1 ? data.run : null;
    if (!run || !Array.isArray(run.deck) || !Array.isArray(run.map) || !run.map.length) return null;
    // A hand-edited or half-written save must fail closed, not crash the
    // map screen: every field the renderer dereferences is checked.
    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    if (![run.gold, run.rep, run.maxRep, run.fresh, run.maxFresh, run.tier, run.rngState].every(num)) return null;
    if (!Array.isArray(run.relics) || !run.relics.every((id) => own(RELICS, id))) return null;
    if (new Set(run.relics).size !== run.relics.length) return null; // no doubled relics
    if (!Array.isArray(run.visited)) return null;
    if (!run.stats || !['served', 'fused', 'goldEarned', 'shifts'].every((k) => Number.isInteger(run.stats[k]) && run.stats[k] >= 0 && run.stats[k] <= 100000)) return null;
    if (![run.gold, run.rep, run.maxRep, run.fresh, run.maxFresh].every(Number.isInteger)) return null; // resources are whole numbers in every reachable state
    if (!run.over && (run.rep <= 0 || run.fresh <= 0)) return null; // a live checkpoint cannot already be dead
    if (!Number.isInteger(run.seed) || !Number.isInteger(run.heat) || run.heat < 0 || run.heat > 3) return null;
    if (!Number.isInteger(run.rngState) || run.rngState < 0 || run.rngState > 4294967295) return null;
    if (run.over != null && (typeof run.over !== 'string' || run.over.length > 160)) return null;
    // Resources and progress must be inside the ranges the game can reach.
    if (run.gold < 0 || run.gold > 100000 || run.maxRep <= 0 || run.maxRep > 999 || run.maxFresh <= 0 || run.maxFresh > 999) return null;
    if (run.rep < 0 || run.rep > run.maxRep || run.fresh < 0 || run.fresh > run.maxFresh) return null;
    if (!Number.isInteger(run.tier)) return null;
    if (run.deck.length < 5 || run.deck.length > 200) return null; // below the menu floor is unplayable; above any reachable menu
    if (new Set(run.deck.map((c) => c && c.uid)).size !== run.deck.length) return null;
    if (typeof run.quick !== 'boolean') return null;
    if (!run.deck.every((c) => c && (own(CARDS, c.id) || c.id === '__dish') && Number.isInteger(c.uid) && c.uid > 0 && c.uid <= 1000000000
      && (c.up == null || typeof c.up === 'boolean')
      && (c.ferment == null || (Number.isInteger(c.ferment) && c.ferment >= 0 && c.ferment <= 8))
      && (c.id !== '__dish' || (typeof c.dishName === 'string' && c.dishName
        && Number.isInteger(c.dishServe) && c.dishServe >= 0
        && Array.isArray(c.dishTags) && c.dishTags.length <= 12 && new Set(c.dishTags).size === c.dishTags.length
        && c.dishTags.every((t) => own(TAGS, t)) && c.dishServe <= 200 && c.dishName.length <= 80)))) return null;
    const nodeTypes = new Set(['open', 'stall', 'challenge', 'market', 'shelter', 'regular', 'boss']);
    if (run.map.length !== (run.quick ? 8 : 12)) return null; // map length must match the night type
    if (!run.map.every((tier, ti) => Array.isArray(tier) && tier.length && tier.length <= 3 // genMap never makes a wider tier
      && tier.every((n, ni) => n && nodeTypes.has(n.type) && n.tier === ti && n.idx === ni
        && n.act === Math.floor(ti / 4)))) return null;
    // The night has a shape: open first, shelter/market before the boss,
    // boss last. A forged map without one can never be won.
    if (run.map[0].length !== 1 || run.map[0][0].type !== 'open') return null;
    // Middle tiers keep the genMap shape: 2-3 rooms, no open/boss, no
    // challenge before tier 2, and a market guaranteed at tier 2.
    for (let ti = 1; ti < run.map.length - 1; ti++) {
      const tier = run.map[ti];
      if (ti < run.map.length - 2 && (tier.length < 2 || tier.length > 3)) return null;
      if (tier.some((n) => n.type === 'open' || n.type === 'boss')) return null;
      if (ti < 2 && tier.some((n) => n.type === 'challenge')) return null;
    }
    if (!run.map[2].some((n) => n.type === 'market')) return null;
    const lastTier = run.map[run.map.length - 1];
    if (lastTier.length !== 1 || lastTier[0].type !== 'boss') return null;
    const preBoss = run.map[run.map.length - 2];
    if (preBoss.length !== 2 || preBoss[0].type !== 'shelter' || preBoss[1].type !== 'market') return null;
    if (run.tier < -1 || run.tier >= run.map.length) return null;
    // Visited stops must name real rooms at or behind the checkpoint tier:
    // a forged save cannot teleport past the boss.
    if (new Set(run.visited).size !== run.visited.length) return null;
    // Exactly one visited room per tier up to the checkpoint, in
    // canonical form: no teleporting to the boss, no '00:0' duplicates.
    if (run.visited.length !== run.tier + 1) return null;
    if (!run.visited.every((v, ti) => {
      const m = typeof v === 'string' && v.match(/^(0|[1-9]\d*):(0|[1-9]\d*)$/);
      return m && +m[1] === ti && run.map[ti] && +m[2] < run.map[ti].length;
    })) return null;
    if (Number.isFinite(data.nextUid) && data.nextUid > 0 && data.nextUid <= 1000000000) nextUid = Math.max(nextUid, Math.trunc(data.nextUid)); // a forged nextUid must not poison uid math with NaN
    nextUid = Math.max(nextUid, ...run.deck.map((c) => c.uid + 1)); // new cards must never reuse a loaded deck uid
    // Checkpoint semantics: choosing the boss node saves with tier already
    // on the last tier, but the battle itself is not saved. Loading that
    // checkpoint must rewind to before the boss, or Continue lands on a
    // map with no next tier to click (a hard soft-lock). A finished boss
    // clears the save, so tier-on-last always means "boss not yet passed".
    if (!run.over && run.tier === run.map.length - 1) {
      run.visited = run.visited.filter((v) => !v.startsWith(`${run.tier}:`));
      run.tier -= 1;
    }
    return run;
  } catch {
    return null;
  }
}

export { CARDS, RELICS, LANES, BOSS_PHASES };
