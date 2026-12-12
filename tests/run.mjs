// Automated tests for Night Market Stall: Three Lanterns.
// Run: node tests/run.mjs   (pure logic, no browser needed)

import {
  Rng, newRun, genMap, startBattle, drawCards, drawUpTo, fermentHand,
  fusionPreview, cookPot, serveTo, playCard, endTurn, legalTargets,
  rewardChoices, shopStock, addCardToDeck, removeCardFromDeck,
  upgradeCardInDeck, collectDeckAfterBattle, serializeRun, deserializeRun,
  makeCard, cardDef, serveValue, checkBattleEnd,
} from '../game/src/logic.js';
import { CARDS, CARD_IDS, RELIC_IDS, CUSTOMERS, BOSS_PHASES } from '../game/src/data.js';

let passed = 0;
let failed = 0;
function ok(cond, name) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
function eq(a, b, name) { ok(a === b, `${name} (got ${a}, want ${b})`); }

// ---- data sanity --------------------------------------------------------
eq(CARD_IDS.length, 36, 'exactly 36 card definitions');
eq(RELIC_IDS.length, 12, 'exactly 12 relics');
const kinds = {};
for (const id of CARD_IDS) kinds[CARDS[id].kind] = (kinds[CARDS[id].kind] || 0) + 1;
eq(kinds.ingredient, 12, '12 ingredients');
eq(kinds.fire, 6, '6 fire cards');
eq(kinds.seasoning, 6, '6 seasoning cards');
eq(kinds.signature, 6, '6 signature dishes');
eq(kinds.equipment, 6, '6 equipment cards');
for (const id of CARD_IDS) {
  const c = CARDS[id];
  ok(c.name && c.text && c.icon && c.cost >= 0, `card ${id} has name/text/icon/cost`);
}
eq(BOSS_PHASES.length, 3, 'boss has three phases');
ok(Object.keys(CUSTOMERS).length >= 9, 'at least 9 customer archetypes');

// ---- RNG + seed reproducibility -----------------------------------------
const r1 = new Rng(42), r2 = new Rng(42);
const seq1 = Array.from({ length: 20 }, () => r1.next());
const seq2 = Array.from({ length: 20 }, () => r2.next());
ok(JSON.stringify(seq1) === JSON.stringify(seq2), 'same seed, same RNG sequence');
const runA = newRun(1234, 0, false);
const runB = newRun(1234, 0, false);
eq(JSON.stringify(runA.map), JSON.stringify(runB.map), 'same seed, same map');
eq(runA.deck.length, 12, 'starter deck has 12 cards');
const runC = newRun(999, 0, false);
ok(JSON.stringify(runA.map) !== JSON.stringify(runC.map), 'different seed, different map');

// ---- map structure --------------------------------------------------------
const map = genMap(new Rng(7), false);
eq(map.length, 9, 'full night has 9 tiers');
eq(map[0][0].type, 'open', 'first room opens the stall');
eq(map[8][0].type, 'boss', 'last room is the boss');
eq(genMap(new Rng(7), true).length, 6, 'quick night has 6 tiers');
for (let seed = 1; seed <= 40; seed++) {
  const m = genMap(new Rng(seed), seed % 2 === 0);
  ok(m[m.length - 1][0].type === 'boss', `seed ${seed} map ends at boss`);
  ok(m.flat().some((n) => n.type === 'market'), `seed ${seed} map has a market`);
}

// ---- draw / shuffle -------------------------------------------------------
{
  const run = newRun(5, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  eq(battle.hand.length, 5, 'opening hand is 5');
  eq(battle.drawPile.length, 7, 'draw pile holds the rest');
  const rng = new Rng(run.rngState);
  drawCards(run, battle, rng, 20);
  eq(battle.hand.length, 12, 'drawing past the pile stops at deck size');
  battle.discard.push(...battle.hand.splice(0, 6));
  const before = battle.hand.length;
  drawUpTo(run, battle, rng, 5);
  ok(battle.hand.length >= before, 'reshuffle from discard keeps drawing');
  const total = battle.hand.length + battle.drawPile.length + battle.discard.length;
  eq(total, 12, 'no cards created or destroyed by draw/shuffle');
}

// ---- fusion ---------------------------------------------------------------
{
  const run = newRun(11, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 2, idx: 0 });
  battle.hand = [makeCard('chili'), makeCard('pork'), makeCard('fan')];
  battle.flame = 3;
  ok(playCard(run, battle, 0, { type: 'pot', idx: 0 }).ok, 'ingredient into wok pot');
  ok(playCard(run, battle, 0, { type: 'pot', idx: 0 }).ok, 'second ingredient into wok pot');
  const preview = fusionPreview(run, battle, 0);
  ok(preview, 'fusion preview exists with two ingredients');
  eq(preview.name, 'Firecracker Pork', 'named recipe fusion');
  ok(preview.serve > serveValue(makeCard('chili')) + serveValue(makeCard('pork')),
    'fused dish serves more than its ingredients');
  ok(preview.tags.includes('spicy') && preview.tags.includes('fancy') && preview.tags.includes('hot'),
    'fusion tags union + lane tag + fancy');
  const discardBefore = battle.discard.length;
  const cooked = cookPot(run, battle, 0, false);
  ok(cooked.ok, 'cook the fusion');
  eq(battle.discard.length, discardBefore + 1, 'dish card goes to discard (shuffled back in)');
  eq(cardDef(battle.discard[battle.discard.length - 1]).rarity, 'dish', 'dish card rarity');
  eq(battle.pots[0].items.length, 0, 'pot empties after cooking');
  eq(battle.flame, 0, 'ingredients + cooking spent 3 flame');
  ok(!cookPot(run, battle, 0, false).ok, 'empty pot cannot cook');
  // generic (unnamed) fusion
  battle.hand = [makeCard('ginger'), makeCard('egg')];
  battle.flame = 3;
  playCard(run, battle, 0, { type: 'pot', idx: 1 });
  playCard(run, battle, 0, { type: 'pot', idx: 1 });
  const generic = fusionPreview(run, battle, 1);
  ok(generic && generic.serve >= 11, 'generic fusion still strong');
  // fused dishes persist in the run deck after the battle
  collectDeckAfterBattle(run, battle);
  ok(run.deck.some((c) => c.id === '__dish'), 'fused dish stays in menu-deck after battle');
}

// ---- fermentation ---------------------------------------------------------
{
  const run = newRun(13, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  battle.hand = [makeCard('tofu'), makeCard('noodle'), makeCard('fan')];
  const tofuBefore = serveValue(battle.hand[0]);
  fermentHand(run, battle, 0);
  eq(battle.hand[0].ferment, 2, 'stinky tofu ferments +2');
  eq(battle.hand[1].ferment, 1, 'noodle ferments +1');
  eq(battle.hand[2].ferment, 0, 'fire cards do not ferment');
  ok(serveValue(battle.hand[0]) === tofuBefore + 2, 'ferment raises serve value');
  battle.powers.icebox = true;
  fermentHand(run, battle, 0);
  eq(battle.hand[1].ferment, 3, 'ice box makes fermentation stronger');
  for (let i = 0; i < 12; i++) fermentHand(run, battle, 0);
  ok(battle.hand[1].ferment <= 8, 'ferment is capped');
}

// ---- serving, craving match, payment, critic rule -------------------------
{
  const run = newRun(17, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  battle.customers = [{
    uid: 1, type: 'spicefan', name: 'Spice Hunter', craving: 'spicy',
    appetite: 10, filled: 0, patience: 4, maxPatience: 4, pay: 20,
    critic: false, influencer: false, matched: false, mood: 'waiting', look: 1, hue: 0, build: 1,
  }];
  battle.queue = [];
  const goldBefore = run.gold;
  const res = serveTo(run, battle, 0, 8, ['spicy'], 'ingredient');
  eq(res.dealt, 12, 'craving match adds +50% satisfaction');
  eq(battle.served, 1, 'satisfied customer counts as served');
  ok(run.gold > goldBefore + 20, 'payment includes craving tip');
  // critic refuses raw ingredients, accepts dishes
  battle.customers = [{
    uid: 2, type: 'critic', name: 'Picky Critic', craving: 'fancy',
    appetite: 20, filled: 0, patience: 5, maxPatience: 5, pay: 34,
    critic: true, influencer: false, matched: false, mood: 'stern', look: 2, hue: 260, build: 1,
  }];
  const refused = serveTo(run, battle, 0, 9, ['cheap'], 'ingredient');
  eq(refused.dealt, 0, 'critic refuses raw ingredient');
  eq(battle.customers[0].filled, 0, 'refused serve adds nothing');
  const accepted = serveTo(run, battle, 0, 10, ['fancy'], 'fused');
  ok(accepted.dealt >= 15, 'critic accepts fused dish with craving bonus');
}

// ---- patience / storm-off / end turn --------------------------------------
{
  const run = newRun(19, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  battle.customers[0].patience = 1;
  const repBefore = run.rep;
  const name = battle.customers[0].name;
  endTurn(run, battle);
  ok(run.rep === repBefore - 2, 'patience expiry costs 2 reputation');
  ok(!battle.customers.some((c) => c.name === name && c.patience === 0),
    'stormed-off customer leaves the queue');
  eq(battle.turn, 2, 'turn counter advances');
  ok(battle.flame >= 3, 'flame refills at turn start');
  ok(battle.hand.length >= 5, 'hand draws back up (kept cards clog)');
}

// ---- boss phases ------------------------------------------------------------
{
  const run = newRun(23, 0, false);
  const battle = startBattle(run, { type: 'boss', tier: 8, idx: 0 });
  ok(battle.isBoss && battle.bossPhase === 0, 'boss starts at phase 1');
  eq(battle.customers[0].craving, 'fresh', 'phase 1 wants FRESH');
  serveTo(run, battle, 0, 60, ['fresh'], 'fused');
  eq(battle.bossPhase, 1, 'phase 1 passed -> ledger audit');
  eq(battle.customers[0].craving, 'fancy', 'phase 2 wants FANCY');
  const goldBefore = run.gold;
  endTurn(run, battle);
  eq(run.gold, goldBefore - 6, 'phase 2 taxes 6 gold per turn');
  serveTo(run, battle, 0, 80, ['fancy'], 'signature');
  eq(battle.bossPhase, 2, 'phase 2 passed -> final taste');
  ok(battle.customers[0].critic, 'phase 3 accepts dishes only');
  const patienceBefore = battle.customers[0].patience;
  endTurn(run, battle);
  eq(battle.customers[0].patience, patienceBefore - 2, 'phase 3 patience drains twice as fast');
  serveTo(run, battle, 0, 90, ['hot'], 'fused');
  eq(battle.result, 'won', 'passing phase 3 wins the run');
}

// ---- rewards / shop / deck editing -----------------------------------------
{
  const run = newRun(29, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 3, idx: 0 });
  const choices = rewardChoices(run, battle);
  eq(choices.length, 3, 'reward offers 3 cards');
  eq(new Set(choices).size, 3, 'reward choices are distinct');
  const stock = shopStock(run);
  eq(stock.length, 4, 'shop stocks 4 cards');
  ok(stock.every((s) => s.price > 0), 'shop prices are positive');
  const added = addCardToDeck(run, 'pork');
  ok(run.deck.some((c) => c.uid === added.uid), 'bought card joins deck');
  ok(upgradeCardInDeck(run, added.uid), 'upgrade applies');
  ok(!upgradeCardInDeck(run, added.uid), 'double upgrade refused');
  eq(serveValue(added), CARDS.pork.serve + 3, 'upgraded card serves +3');
  ok(removeCardFromDeck(run, added.uid), 'remove applies');
  ok(!run.deck.some((c) => c.uid === added.uid), 'removed card leaves deck');
}

// ---- legal targets ----------------------------------------------------------
{
  const run = newRun(31, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  const ing = legalTargets(battle, makeCard('chili'));
  ok(ing.customers.length === battle.customers.length && ing.pots.length === 3,
    'ingredient can serve or fuse');
  const sig = legalTargets(battle, makeCard('dumplings'));
  ok(sig.customers.length > 0 && sig.pots.length === 0, 'signature serves only');
  const sea = legalTargets(battle, makeCard('chilioil'));
  ok(sea.pots.length === 3 && sea.customers.length === 0, 'seasoning targets pots');
  const eqp = legalTargets(battle, makeCard('bigwok'));
  ok(eqp.self, 'equipment is self-target');
  battle.pots[2].closed = true;
  ok(!legalTargets(battle, makeCard('mango')).pots.includes(2), 'rain-closed lane is not targetable');
}

// ---- save round-trip ---------------------------------------------------------
{
  const run = newRun(37, 2, true);
  run.gold = 777;
  run.relics = ['brass_ladle'];
  addCardToDeck(run, 'platter');
  const text = serializeRun(run);
  const loaded = deserializeRun(text);
  ok(loaded, 'save deserializes');
  eq(loaded.gold, 777, 'gold survives save');
  eq(loaded.deck.length, run.deck.length, 'deck survives save');
  eq(loaded.heat, 2, 'heat survives save');
  eq(deserializeRun('not json'), null, 'corrupt save rejected');
  eq(deserializeRun('{"v":99}'), null, 'wrong-version save rejected');
}

// ---- full-run simulation: a greedy bot must be able to win sometimes --------
function greedyBattle(run, node) {
  const battle = startBattle(run, node);
  let guard = 0;
  while (!battle.result && guard++ < 300) {
    let acted = true;
    let inner = 0;
    while (acted && !battle.result && inner++ < 40) {
      acted = false;
      // cook any full pot
      for (let p = 0; p < 3; p++) {
        if (battle.pots[p].items.length === 2 && battle.flame >= 1) {
          if (cookPot(run, battle, p, false).ok) { acted = true; }
        }
      }
      // play the best affordable card
      for (let i = 0; i < battle.hand.length; i++) {
        const inst = battle.hand[i];
        const def = cardDef(inst);
        if (battle.flame < (def.cost || 0)) continue;
        if (def.kind === 'equipment' || (def.kind === 'fire' && inst.id !== 'highheat' && inst.id !== 'woktoss')) {
          if (playCard(run, battle, i, { type: 'self' }).ok) { acted = true; break; }
        }
        if (def.kind === 'ingredient') {
          const potIdx = battle.pots.findIndex((p) => !p.closed && p.items.length === 1);
          const emptyIdx = battle.pots.findIndex((p) => !p.closed && p.items.length === 0);
          const target = potIdx >= 0 ? potIdx : emptyIdx;
          if (target >= 0 && battle.hand.filter((c) => cardDef(c).kind === 'ingredient').length >= 2) {
            if (playCard(run, battle, i, { type: 'pot', idx: target }).ok) { acted = true; break; }
          }
        }
        if (def.serve != null && battle.customers.length) {
          // serve the customer closest to satisfied whose craving matches
          let best = 0, bestScore = -1;
          battle.customers.forEach((c, ci) => {
            const match = (def.tags || []).includes(c.craving) ? 100 : 0;
            const score = match + c.filled - c.patience * 2;
            if (score > bestScore) { bestScore = score; best = ci; }
          });
          if (playCard(run, battle, i, { type: 'customer', idx: best }).ok) { acted = true; break; }
        }
        if (def.kind === 'seasoning') {
          const potIdx = battle.pots.findIndex((p) => !p.closed && p.items.length > 0);
          if (potIdx >= 0 && playCard(run, battle, i, { type: 'pot', idx: potIdx }).ok) { acted = true; break; }
        }
      }
    }
    if (!battle.result) endTurn(run, battle);
  }
  return battle;
}

let simWins = 0;
let simRuns = 0;
for (let seed = 100; seed < 116; seed++) {
  const run = newRun(seed, 0, false);
  simRuns++;
  let alive = true;
  for (let tier = 0; tier < run.map.length && alive; tier++) {
    const nodes = run.map[tier];
    const node = nodes.find((n) => n.type === 'stall' || n.type === 'open' || n.type === 'boss')
      || nodes[0];
    run.tier = tier;
    if (node.type === 'market' || node.type === 'shelter' || node.type === 'regular') {
      if (node.type === 'shelter') run.fresh = Math.min(run.maxFresh, run.fresh + 4);
      continue;
    }
    const battle = greedyBattle(run, node);
    collectDeckAfterBattle(run, battle);
    if (battle.result !== 'won') { alive = false; break; }
    if (node.type !== 'boss') {
      const choices = rewardChoices(run, battle);
      addCardToDeck(run, choices[0]);
      run.gold += 20;
    }
  }
  if (alive) simWins++;
}
console.log(`greedy-bot full runs won: ${simWins}/${simRuns}`);
ok(simWins >= 3, 'a greedy bot can win full runs (game is beatable)');
ok(simWins < simRuns, 'a greedy bot does not always win (game has teeth)');

// ---- lose condition ---------------------------------------------------------
{
  const run = newRun(41, 0, false);
  const battle = startBattle(run, { type: 'stall', tier: 1, idx: 0 });
  run.rep = 0;
  eq(checkBattleEnd(run, battle), 'lost', 'zero reputation loses');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
