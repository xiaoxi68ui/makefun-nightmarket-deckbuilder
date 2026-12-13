// Night Market Stall: Three Lanterns — all card, relic, customer and event data.
// Pure data, no DOM: the browser game and the node test-suite share this file.
//
// The deck is your menu. Three stall lanes (Wok / Grill / Dessert) hold pots;
// two ingredients in one pot fuse into a brand-new dish card that is shuffled
// back into your deck. Cards you keep in hand ferment and grow stronger, but
// they clog your draw. Customers queue with cravings, patience and pay.

export const LANES = [
  { id: 'wok',     name: 'WOK', tag: 'hot',   color: '#ff7a45', dark: '#8a3b1d' },
  { id: 'grill',   name: 'GRILL', tag: 'smoky', color: '#ffb347', dark: '#8a5a1d' },
  { id: 'dessert', name: 'DESSERT', tag: 'sweet', color: '#ff8fb3', dark: '#8a3b57' },
];

export const TAGS = {
  spicy: { label: 'SPICY', color: '#ff5252', glyph: '🌶' },
  sweet: { label: 'SWEET', color: '#ff8fb3', glyph: '🍬' },
  hot:   { label: 'HOT',   color: '#ff9f43', glyph: '♨' },
  smoky: { label: 'SMOKY', color: '#b8a6ff', glyph: '💨' },
  fresh: { label: 'FRESH', color: '#5ee08a', glyph: '🌿' },
  cheap: { label: 'CHEAP', color: '#ffd93d', glyph: '🪙' },
  fancy: { label: 'FANCY', color: '#7ad7ff', glyph: '✦' },
};

export const RARITY = {
  starter:  { label: 'Staple',    border: '#9aa7b8' },
  common:   { label: 'Common',    border: '#57c785' },
  uncommon: { label: 'Uncommon',  border: '#4aa8ff' },
  rare:     { label: 'Rare',      border: '#c77dff' },
  dish:     { label: 'Fused Dish', border: '#ffb347' },
};

// kind: ingredient | fire | seasoning | signature | equipment
// serve: base satisfaction when served straight to a customer.
// lane: preferred pot lane for ingredients ('any' fits everywhere).
export const CARDS = {
  // ---- Ingredients (23) -------------------------------------------------
  chili:    { name: 'Chili Pepper', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'any',     tags: ['spicy'],          icon: 'chili',    text: 'Serve 4. Put in a pot to fuse.' },
  ginger:   { name: 'Old Ginger', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 3, lane: 'wok',     tags: ['hot'],            icon: 'ginger',   text: 'Serve 3. Warms any pot.' },
  scallion: { name: 'Scallion Bunch', kind: 'ingredient', rarity: 'starter',  cost: 0, serve: 2, lane: 'any',     tags: ['fresh'],          icon: 'scallion', text: 'Serve 2. Free garnish.' },
  pork:     { name: 'Pork Belly', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 6, lane: 'grill',   tags: ['fancy'],          icon: 'pork',     text: 'Serve 6. Rich and proud.' },
  squid:    { name: 'Squid Skewer', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'grill',   tags: ['hot'],            icon: 'squid',    text: 'Serve 5. Curls over coals.' },
  corn:     { name: 'Corn Cob', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'grill',   tags: ['sweet'],          icon: 'corn',     text: 'Serve 4. Charred sweetness.' },
  egg:      { name: 'Tea Egg', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'any',     tags: ['cheap'],          icon: 'egg',      text: 'Serve 4. A market classic.' },
  noodle:   { name: 'Noodle Brick', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 5, lane: 'wok',     tags: ['cheap'],          icon: 'noodle',   text: 'Serve 5. Loves a hot wok.' },
  tofu:     { name: 'Stinky Tofu', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'wok',     tags: ['fresh'],          icon: 'tofu',     text: 'Serve 5. Ferments +2 extra.' },
  mango:    { name: 'Mango', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 4, lane: 'dessert', tags: ['sweet', 'fresh'], icon: 'mango',    text: 'Serve 4. Sunshine, sliced.' },
  taro:     { name: 'Taro Root', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'dessert', tags: ['sweet'],          icon: 'taro',     text: 'Serve 5. Silky when simmered.' },
  pepper:   { name: 'Sichuan Pepper', kind: 'ingredient', rarity: 'uncommon', cost: 0, serve: 2, lane: 'any',     tags: ['spicy'],          icon: 'pepper',   text: 'Serve 2. Numbing buzz.' },
  dragonfruit: { name: 'Dragon Fruit', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 5, lane: 'dessert', tags: ['sweet', 'fancy'], icon: 'dragonfruit', text: 'Serve 5. Neon-pink showpiece.' },
  basil:    { name: 'Thai Basil',     kind: 'ingredient', rarity: 'common',   cost: 0, serve: 3, lane: 'wok',     tags: ['fresh', 'spicy'], icon: 'basil', text: 'Serve 3. Wakes up any wok.' },
  mushroom: { name: 'King Mushroom',  kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'grill',   tags: ['smoky', 'fresh'], icon: 'mushroom', text: 'Serve 5. Meaty without meat.' },
  shrimp:   { name: 'River Shrimp', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 6, lane: 'wok', tags: ['fancy', 'fresh'], icon: 'shrimp', text: 'Serve 6. Snaps in hot oil.' },
  beef:     { name: 'Beef Skewer', kind: 'ingredient', rarity: 'uncommon', cost: 2, serve: 8, lane: 'grill', tags: ['smoky', 'fancy'], icon: 'skewer', text: 'Serve 8. Seared over coals.' },
  ricecake: { name: 'Rice Cake', kind: 'ingredient', rarity: 'common', cost: 1, serve: 5, lane: 'wok', tags: ['cheap', 'hot'], icon: 'ricecake', text: 'Serve 5. Chewy and filling.' },
  peanut:   { name: 'Crushed Peanut', kind: 'ingredient', rarity: 'common', cost: 0, serve: 3, lane: 'dessert', tags: ['sweet', 'cheap'], icon: 'peanut', text: 'Serve 3. Crunch for desserts.' },
  coconut:  { name: 'Coconut Milk', kind: 'ingredient', rarity: 'common', cost: 1, serve: 5, lane: 'dessert', tags: ['sweet', 'fresh'], icon: 'coconut', text: 'Serve 5. Cool and silky.' },
  lychee:   { name: 'Lychee Cup', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 6, lane: 'dessert', tags: ['sweet', 'fancy'], icon: 'lychee', text: 'Serve 6. Jewel-bright fruit.' },
  cabbage:  { name: 'Charred Cabbage', kind: 'ingredient', rarity: 'common', cost: 1, serve: 5, lane: 'grill', tags: ['fresh', 'smoky'], icon: 'cabbage', text: 'Serve 5. Sweet at the edges.' },
  lotus:    { name: 'Lotus Root', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 6, lane: 'wok', tags: ['fresh', 'fancy'], icon: 'lotus', text: 'Serve 6. Crisp lace-like slices.' },

  // ---- Fire (10): energy, heat and tempo --------------------------------
  fan:      { name: 'Fan the Flames', kind: 'fire', rarity: 'starter',  cost: 0, icon: 'fan',     text: 'Gain 1 Flame. Draw 1.' },
  highheat: { name: 'High Heat', kind: 'fire', rarity: 'common',   cost: 1, icon: 'flame',   text: 'A pot gains +3 heat: its dish serves +3.' },
  charcoal: { name: 'Charcoal Surge', kind: 'fire', rarity: 'uncommon', cost: 1, icon: 'charcoal', text: 'Gain 2 Flame. All pots +1 heat.' },
  simmer:   { name: 'Gentle Simmer', kind: 'fire', rarity: 'common',   cost: 1, icon: 'pot',     text: 'Draw 2. Ferment your hand +1.' },
  woktoss:  { name: 'Wok Toss', kind: 'fire', rarity: 'uncommon', cost: 0, icon: 'wok',     text: 'Cook a full pot for free, right now.' },
  blueflame:{ name: 'Blue Flame', kind: 'fire', rarity: 'rare',     cost: 2, icon: 'blueflame', text: 'Gain 3 Flame. Draw 2.' },
  bellows:  { name: 'Bamboo Bellows', kind: 'fire', rarity: 'common', cost: 1, icon: 'bellows', flame: 2, text: 'Gain 2 Flame.' },
  ember:    { name: 'Ember Scatter', kind: 'fire', rarity: 'common', cost: 0, icon: 'charcoal', heatAll: 1, text: 'All pots +1 heat.' },
  stockpot: { name: 'Stockpot Peek', kind: 'fire', rarity: 'uncommon', cost: 1, icon: 'pot', draw: 3, text: 'Draw 3.' },
  sparkler: { name: 'Festival Sparkler', kind: 'fire', rarity: 'rare', cost: 1, icon: 'sparkler', flame: 1, combo: 1, text: 'Gain 1 Flame. Light 1 combo lantern.' },

  // ---- Seasoning (11): tags and bonuses, played on a pot -----------------
  chilioil: { name: 'Chili Oil', kind: 'seasoning', rarity: 'starter',  cost: 1, tags: ['spicy'], icon: 'oil',     text: 'A pot: +3 serve, gains SPICY.' },
  glaze:    { name: 'Sugar Glaze', kind: 'seasoning', rarity: 'starter',  cost: 1, tags: ['sweet'], icon: 'glaze',   text: 'A pot: +3 serve, gains SWEET.' },
  fivespice:{ name: 'Five Spice', kind: 'seasoning', rarity: 'common',   cost: 1, tags: ['smoky'], icon: 'spice',   text: 'A pot: +4 serve, gains SMOKY.' },
  pickled:  { name: 'Pickled Greens', kind: 'seasoning', rarity: 'common',   cost: 0, tags: ['fresh'], icon: 'pickle',  text: 'A pot: +2 serve, gains FRESH. Ferment hand +1.' },
  soy:      { name: 'Soy Splash', kind: 'seasoning', rarity: 'common',   cost: 0, tags: [],        icon: 'soy',     text: 'A pot: +2 serve. Draw 1.' },
  mint:     { name: 'Mint Leaves', kind: 'seasoning', rarity: 'uncommon', cost: 1, tags: ['fresh'], icon: 'mint',    text: 'A pot: +2 serve, gains FRESH. +1 Freshness.' },
  chilcrisp:{ name: 'Chili Crisp', kind: 'seasoning', rarity: 'uncommon', cost: 1, tags: ['spicy', 'hot'], icon: 'oil', text: 'A pot: +5 serve, gains SPICY + HOT.' },
  vinegar:  { name: 'Black Vinegar', kind: 'seasoning', rarity: 'common', cost: 0, tags: ['fresh'], icon: 'soy', potBonus: 3, draw: 1, text: 'A pot: +3 serve, gains FRESH. Draw 1.' },
  honey:    { name: 'Wild Honey', kind: 'seasoning', rarity: 'uncommon', cost: 1, tags: ['sweet', 'fancy'], icon: 'honey', potBonus: 5, text: 'A pot: +5 serve, gains SWEET + FANCY.' },
  sesame:   { name: 'Toasted Sesame', kind: 'seasoning', rarity: 'common', cost: 0, tags: ['smoky'], icon: 'spice', potBonus: 3, ferment: 1, text: 'A pot: +3 serve, gains SMOKY. Ferment hand +1.' },
  herbsalt: { name: 'Herb Salt', kind: 'seasoning', rarity: 'uncommon', cost: 1, tags: ['fresh', 'cheap'], icon: 'mint', potBonus: 4, fresh: 1, text: 'A pot: +4 serve, gains FRESH + CHEAP. +1 Freshness.' },

  // ---- Signature dishes (10): serve straight, big numbers ----------------
  lantern_noodles: { name: 'Lantern Noodles', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 13, tags: ['hot', 'spicy'],   icon: 'bowl',     text: 'Serve 13. The house legend.' },
  skewers:         { name: 'Midnight Skewers', kind: 'signature', rarity: 'common',   cost: 1, serve: 8,  tags: ['smoky', 'hot'],   icon: 'skewer',   text: 'Serve 8. Smoke and starlight.' },
  platter:         { name: 'Three-Lantern Platter', kind: 'signature', rarity: 'rare', cost: 3, serve: 20, tags: ['fancy', 'hot'], icon: 'platter',  text: 'Serve 20. All three lanes at once.' },
  taro_soup:       { name: 'Sugar Taro Soup', kind: 'signature', rarity: 'common',   cost: 1, serve: 8,  tags: ['sweet', 'hot'],   icon: 'soup',     text: 'Serve 8. Grandma approved.' },
  corn_ribs:       { name: 'Smoky Corn Ribs', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 12, tags: ['smoky', 'sweet'], icon: 'cornribs', text: 'Serve 12. Curled and charred.' },
  dumplings:       { name: "Grandma's Dumplings", kind: 'signature', rarity: 'starter', cost: 2, serve: 11, tags: ['hot', 'cheap'], icon: 'dumpling', text: 'Serve 11. Folded with love.' },
  combo_feast: { name: 'Lantern Combo Feast', kind: 'signature', rarity: 'rare', cost: 2, serve: 14, tags: ['fancy', 'hot'], icon: 'platter', text: 'Serve 14, +4 per lit combo lantern (max +12).' },
  pepper_buns: { name: 'Pepper Buns', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 13, tags: ['spicy', 'smoky'], icon: 'dumpling', text: 'Serve 13. Crackling clay-oven crust.' },
  mango_sticky: { name: 'Mango Sticky Rice', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 13, tags: ['sweet', 'fancy'], icon: 'stickyrice', text: 'Serve 13. Coconut gloss, ripe mango.' },
  herbal_soup: { name: 'Midnight Herbal Soup', kind: 'signature', rarity: 'rare', cost: 2, serve: 16, tags: ['fresh', 'hot'], icon: 'soup', text: 'Serve 16. Whole queue +1 patience.' },

  // ---- Equipment (10): powers for this shift ------------------------------
  bigwok:   { name: 'Bigger Wok', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'bigwok',  text: 'Power: fused dishes serve +3.' },
  burner:   { name: 'Extra Burner', kind: 'equipment', rarity: 'rare',     cost: 2, icon: 'burner',  text: 'Power: +1 Flame every turn.' },
  neonsign: { name: 'Neon Sign', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'neon',    text: 'Power: happy customers pay +3 gold.' },
  icebox:   { name: 'Ice Box', kind: 'equipment', rarity: 'common',   cost: 1, icon: 'icebox',  text: 'Power: fermentation is +1 stronger.' },
  luckycat: { name: 'Lucky Cat', kind: 'equipment', rarity: 'rare',     cost: 1, icon: 'cat',     text: 'Power: first serve each turn draws 1.' },
  stools:   { name: 'Folding Stools', kind: 'equipment', rarity: 'common',   cost: 1, icon: 'stool',   text: 'Power: customers wait +1 patience.' },
  ferment_crock: { name: 'Ferment Crock', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'jar', text: 'Power: fermentation is +1 stronger. Combo lanterns never dim.' },
  steam_basket: { name: 'Steam Basket Tower', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'pot', text: 'Power: cooking a fusion draws 1 card.' },
  menu_board: { name: 'Painted Menu Board', kind: 'equipment', rarity: 'common', cost: 1, icon: 'menu', text: 'Power: signature dishes serve +3.' },
  dawn_bell: { name: 'Dawn Bell', kind: 'equipment', rarity: 'rare', cost: 2, icon: 'bell', text: 'Power: combo bursts grant +1 extra Flame.' },
};

export const CARD_IDS = Object.keys(CARDS);

export const STARTER_DECK = [
  'noodle', 'noodle', 'egg', 'egg', 'scallion', 'chili',
  'tofu', 'corn', 'fan', 'chilioil', 'glaze', 'dumplings',
];

// Named fusions: two ingredient ids (any order) in the right lane shine.
export const FUSION_RECIPES = {
  'chili+pork':    { name: 'Firecracker Pork', bonus: 6 },
  'egg+noodle':    { name: 'Golden Fried Noodles', bonus: 5 },
  'mango+taro':    { name: 'Mango Taro Sago', bonus: 6 },
  'chili+squid':   { name: 'Volcano Squid', bonus: 6 },
  'pepper+tofu':   { name: 'Numbing Tofu', bonus: 6 },
  'corn+pork':     { name: 'Lantern Corn Ribs', bonus: 5 },
  'ginger+scallion': { name: 'Ginger Scallion Pot', bonus: 5 },
  'egg+scallion':  { name: 'Scallion Omelette', bonus: 4 },
  'dragonfruit+mango': { name: 'Neon Fruit Tower', bonus: 7 },
  'mushroom+pepper': { name: 'Ember Mushroom Skewer', bonus: 6 },
  'basil+chili': { name: 'Basil Fire Wok', bonus: 6 },
  'beef+cabbage': { name: 'Coal-Kissed Beef Cabbage', bonus: 7 },
  'coconut+mango': { name: 'Coconut Mango Cloud', bonus: 7 },
  'lychee+peanut': { name: 'Lychee Peanut Crunch', bonus: 6 },
  'lotus+shrimp': { name: 'Lotus Shrimp Wok', bonus: 8 },
  'beef+pepper': { name: 'Numbing Beef Skewers', bonus: 7 },
  'coconut+taro': { name: 'Taro Coconut Pudding', bonus: 7 },
  'cabbage+mushroom': { name: 'Smoky Garden Grill', bonus: 6 },
  'ricecake+tofu': { name: 'Fermented Rice Cake Pot', bonus: 6 },
  'ginger+shrimp': { name: 'Ginger Shrimp Sizzle', bonus: 7 },
};

// Relics: one per elite / event / boss-prep, 27 to collect.
export const RELICS = {
  brass_ladle:  { name: 'Brass Ladle',   icon: 'ladle',   text: 'Fused dishes serve +2.' },
  red_lantern:  { name: 'Red Lantern', icon: 'lantern', text: '+1 Flame on the first turn of each shift.' },
  paper_menu:   { name: 'Paper Menu',   icon: 'menu',    text: 'Draw 1 extra card each turn.' },
  clay_jar:     { name: 'Clay Ferment Jar', icon: 'jar',     text: 'Fermentation grows +1 more.' },
  gold_chopsticks: { name: 'Gold Chopsticks', icon: 'sticks', text: 'Tips are +50% (rounded up).' },
  rain_tarp:    { name: 'Rain Tarp', icon: 'tarp',    text: 'Rain never closes your dessert lane.' },
  old_scale:    { name: 'Old Brass Scale',  icon: 'scale',   text: 'Shop card prices are 25% cheaper.' },
  chili_string: { name: 'Chili String', icon: 'chili',   text: 'SPICY serves deal +3 satisfaction.' },
  sugar_jar:    { name: 'Sugar Jar',   icon: 'sugar',   text: 'SWEET serves deal +3 satisfaction.' },
  queue_rope:   { name: 'Queue Rope', icon: 'rope',    text: 'Customers arrive with +1 patience.' },
  thermos:      { name: 'Enamel Thermos', icon: 'thermos', text: 'Start each shift with +2 Freshness.' },
  three_lamps:  { name: 'Three Lamps', icon: 'lamps',   text: 'Cooking a fusion draws 1 card.' },
  combo_bell: { name: 'Combo Bell', icon: 'bell', text: 'Every 3rd combo lantern also pays +12 gold.' },
  golden_wok: { name: 'Golden Wok', icon: 'bigwok', text: 'Named-recipe fusions serve +4 more.' },
  dawn_stamp: { name: 'Dawn Stamp', icon: 'stamp', text: 'Boss phases take +4 satisfaction from every dish.' },
  jade_spoon: { name: 'Jade Spoon', icon: 'ladle', text: 'Signature dishes serve +3.' },
  iron_tongs: { name: 'Iron Tongs', icon: 'sticks', text: 'Grill-lane fusions serve +3.' },
  copper_kettle: { name: 'Copper Kettle', icon: 'thermos', text: 'Start each shift with +1 Freshness.' },
  spice_pouch: { name: 'Spice Pouch', icon: 'spice', text: 'HOT serves deal +3 satisfaction.' },
  smoke_hook: { name: 'Smoke Hook', icon: 'charcoal', text: 'SMOKY serves deal +3 satisfaction.' },
  fresh_basket: { name: 'Fresh Basket', icon: 'scallion', text: 'FRESH serves deal +3 satisfaction.' },
  fancy_ribbon: { name: 'Fancy Ribbon', icon: 'neon', text: 'FANCY serves deal +3 satisfaction.' },
  cheap_ledger: { name: 'Cheap Ledger', icon: 'menu', text: 'CHEAP serves deal +3 satisfaction.' },
  tip_jar: { name: 'Glass Tip Jar', icon: 'jar', text: 'Satisfied customers pay +4 gold.' },
  patience_clock: { name: 'Patience Clock', icon: 'scale', text: 'Customers arrive with +1 patience.' },
  recipe_scroll: { name: 'Recipe Scroll', icon: 'menu', text: 'Named-recipe fusions serve +2 more.' },
  dawn_lantern: { name: 'Dawn Lantern', icon: 'lantern', text: 'Boss dishes deal +3 satisfaction.' },
};
export const RELIC_IDS = Object.keys(RELICS);

// Customer archetypes: the "enemies". Intent is always shown before they act.
export const CUSTOMERS = {
  student:   { name: 'Hungry Student',   craving: 'cheap', appetite: 9,  patience: 4, pay: 10, hue: 210, build: 0.9 },
  auntie:    { name: 'Market Auntie',   craving: 'fresh', appetite: 12, patience: 5, pay: 14, hue: 330, build: 1.1 },
  driver:    { name: 'Night Driver',   craving: 'hot',   appetite: 14, patience: 3, pay: 16, hue: 40,  build: 1.15 },
  couple:    { name: 'Sweet Couple',   craving: 'sweet', appetite: 12, patience: 5, pay: 18, hue: 300, build: 0.95 },
  spicefan:  { name: 'Spice Hunter',   craving: 'spicy', appetite: 15, patience: 4, pay: 18, hue: 0,   build: 1.0 },
  grandpa:   { name: 'Old Regular',   craving: 'hot',   appetite: 10, patience: 6, pay: 12, hue: 90,  build: 0.85 },
  tourist:   { name: 'Lost Tourist',   craving: 'fancy', appetite: 16, patience: 4, pay: 24, hue: 160, build: 1.05 },
  critic:    { name: 'Picky Critic', craving: 'fancy', appetite: 20, patience: 5, pay: 34, hue: 260, build: 0.95, critic: true },
  influencer:{ name: 'Influencer',   craving: 'sweet', appetite: 14, patience: 2, pay: 36, hue: 190, build: 0.9, influencer: true },
  worker:    { name: 'Factory Worker',   craving: 'cheap', appetite: 16, patience: 4, pay: 15, hue: 120, build: 1.2 },
  nurse:     { name: 'Night Nurse', craving: 'fresh', appetite: 13, patience: 4, pay: 20, hue: 180, build: 0.95 },
  busker:    { name: 'Street Busker', craving: 'smoky', appetite: 12, patience: 5, pay: 14, hue: 280, build: 0.9 },
  sailor:    { name: 'Harbor Sailor', craving: 'hot', appetite: 18, patience: 4, pay: 22, hue: 205, build: 1.18 },
  baker:     { name: 'Dawn Baker', craving: 'sweet', appetite: 13, patience: 5, pay: 18, hue: 35, build: 1.05 },
  monk:      { name: 'Quiet Monk', craving: 'fresh', appetite: 11, patience: 7, pay: 13, hue: 95, build: 0.9 },
  gambler:   { name: 'Lucky Gambler', craving: 'fancy', appetite: 17, patience: 3, pay: 30, hue: 350, build: 1.0 },
};

export const NODE_TYPES = {
  open:      { name: 'Open Stall', icon: 'lantern', desc: 'Serve the first queue of the night.' },
  stall:     { name: 'Busy Stall', icon: 'bowl',  desc: 'Serve a queue. Earn gold, pick a card.' },
  challenge: { name: 'Challenge', icon: 'flame',   desc: 'Harder queue. Win a relic.' },
  market:    { name: 'Night Market', icon: 'scale',   desc: 'Buy cards, remove or upgrade one.' },
  shelter:   { name: 'Rain Shelter', icon: 'tarp',    desc: 'Rest: +Freshness, +Reputation, or upgrade.' },
  regular:   { name: 'Old Regular', icon: 'menu',    desc: 'An old friend with a story and a gift.' },
  boss:      { name: 'Dawn Inspection', icon: 'lamps', desc: 'The inspector arrives. Three phases.' },
};

export const EVENTS = [
  { id: 'critic_visit', title: 'The Critic Is Coming', text: 'A picky critic joins the queue. Only fused or signature dishes will satisfy them — raw ingredients earn nothing.' },
  { id: 'rain',         title: 'Sudden Rain',          text: 'Rain hisses on the awning. Your DESSERT lane is closed this shift (unless a Rain Tarp says otherwise).' },
  { id: 'influencer',   title: 'Influencer Live!',     text: 'A streamer is filming your stall. Orders pay double, but patience is razor thin.' },
  { id: 'festival',     title: 'Lantern Festival',     text: 'The whole street glows. Every customer pays +4 gold tonight.' },
  { id: 'combo_rush',   title: 'Combo Rush Hour',      text: 'The street is chanting for streaks: every craving match lights two combo lanterns, and 3 lanterns burst into Flame + a draw.' },
  { id: 'heatwave',     title: 'Heatwave Night',       text: 'Still, heavy air. Everyone wants something SWEET or FRESH; cravings shift.' },
  { id: 'blackout', title: 'Lantern Blackout', text: 'The street goes dark for a breath. Start with 1 less Flame, but satisfied customers pay +2 gold.' },
  { id: 'wedding', title: 'Wedding Banquet', text: 'A wedding party floods the lane. Every customer pays +6 gold.' },
  { id: 'exam_night', title: 'Exam Night', text: 'Students cram under your lanterns. Cravings shift toward CHEAP.' },
  { id: 'typhoon', title: 'Typhoon Gusts', text: 'Wind scatters the coals. Your GRILL lane is closed this shift.' },
  { id: 'food_tour', title: 'Food Tour Stop', text: 'A guided tour wants the famous dishes. FANCY cravings everywhere, pay +5 gold.' },
  { id: 'midnight_sale', title: 'Midnight Sale', text: 'Half-price buzz: customers arrive with 1 less patience but pay +4 gold.' },
];

export const ACTS = [
  { name: 'Act I · Lantern Row', stops: 'Stops 1-4' },
  { name: 'Act II · Smoke Alley', stops: 'Stops 5-8' },
  { name: 'Act III · Dawn Gate', stops: 'Stops 9-12' },
];
export const CONTENT_COUNTS = {
  cards: Object.keys(CARDS).length,
  relics: Object.keys(RELICS).length,
  customers: Object.keys(CUSTOMERS).length,
  events: EVENTS.length,
  recipes: Object.keys(FUSION_RECIPES).length,
  stops: 12,
  acts: ACTS.length,
};

export const BOSS_PHASES = [
  { name: 'Phase 1 · Hygiene Check', intent: 'Wants FRESH dishes. Raw ingredients are frowned upon.', craving: 'fresh', appetite: 34 },
  { name: 'Phase 2 · Ledger Audit', intent: 'Taxes 6 gold at the end of each turn. Wants FANCY proof.', craving: 'fancy', appetite: 38 },
  { name: 'Phase 3 · Final Taste', intent: 'Only fused or signature dishes count. Patience drains twice as fast.', craving: 'hot', appetite: 42, critic: true },
];
