// Night Market Stall: Three Lanterns — all card, relic, customer and event data.
// Pure data, no DOM: the browser game and the node test-suite share this file.
//
// The deck is your menu. Three stall lanes (Wok / Grill / Dessert) hold pots;
// two ingredients in one pot fuse into a brand-new dish card that is shuffled
// back into your deck. Cards you keep in hand ferment and grow stronger, but
// they clog your draw. Customers queue with cravings, patience and pay.

export const LANES = [
  { id: 'wok',     name: 'WOK',     cn: '炒', tag: 'hot',   color: '#ff7a45', dark: '#8a3b1d' },
  { id: 'grill',   name: 'GRILL',   cn: '烤', tag: 'smoky', color: '#ffb347', dark: '#8a5a1d' },
  { id: 'dessert', name: 'DESSERT', cn: '甜', tag: 'sweet', color: '#ff8fb3', dark: '#8a3b57' },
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
  // ---- Ingredients (12) -------------------------------------------------
  chili:    { name: 'Chili Pepper',   cn: '辣椒', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'any',     tags: ['spicy'],          icon: 'chili',    text: 'Serve 4. Put in a pot to fuse.' },
  ginger:   { name: 'Old Ginger',     cn: '老姜', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 3, lane: 'wok',     tags: ['hot'],            icon: 'ginger',   text: 'Serve 3. Warms any pot.' },
  scallion: { name: 'Scallion Bunch', cn: '葱花', kind: 'ingredient', rarity: 'starter',  cost: 0, serve: 2, lane: 'any',     tags: ['fresh'],          icon: 'scallion', text: 'Serve 2. Free garnish.' },
  pork:     { name: 'Pork Belly',     cn: '五花肉', kind: 'ingredient', rarity: 'uncommon', cost: 1, serve: 6, lane: 'grill',   tags: ['fancy'],          icon: 'pork',     text: 'Serve 6. Rich and proud.' },
  squid:    { name: 'Squid Skewer',   cn: '鱿鱼串', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'grill',   tags: ['hot'],            icon: 'squid',    text: 'Serve 5. Curls over coals.' },
  corn:     { name: 'Corn Cob',       cn: '玉米', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'grill',   tags: ['sweet'],          icon: 'corn',     text: 'Serve 4. Charred sweetness.' },
  egg:      { name: 'Tea Egg',        cn: '茶叶蛋', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 4, lane: 'any',     tags: ['cheap'],          icon: 'egg',      text: 'Serve 4. A market classic.' },
  noodle:   { name: 'Noodle Brick',   cn: '面饼', kind: 'ingredient', rarity: 'starter',  cost: 1, serve: 5, lane: 'wok',     tags: ['cheap'],          icon: 'noodle',   text: 'Serve 5. Loves a hot wok.' },
  tofu:     { name: 'Stinky Tofu',    cn: '臭豆腐', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'wok',     tags: ['fresh'],          icon: 'tofu',     text: 'Serve 5. Ferments +2 extra.' },
  mango:    { name: 'Mango',          cn: '芒果', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 4, lane: 'dessert', tags: ['sweet', 'fresh'], icon: 'mango',    text: 'Serve 4. Sunshine, sliced.' },
  taro:     { name: 'Taro Root',      cn: '芋头', kind: 'ingredient', rarity: 'common',   cost: 1, serve: 5, lane: 'dessert', tags: ['sweet'],          icon: 'taro',     text: 'Serve 5. Silky when simmered.' },
  pepper:   { name: 'Sichuan Pepper', cn: '花椒', kind: 'ingredient', rarity: 'uncommon', cost: 0, serve: 2, lane: 'any',     tags: ['spicy'],          icon: 'pepper',   text: 'Serve 2. Numbing buzz.' },

  // ---- Fire (6): energy, heat and tempo --------------------------------
  fan:      { name: 'Fan the Flames', cn: '扇火', kind: 'fire', rarity: 'starter',  cost: 0, icon: 'fan',     text: 'Gain 1 Flame. Draw 1.' },
  highheat: { name: 'High Heat',      cn: '猛火', kind: 'fire', rarity: 'common',   cost: 1, icon: 'flame',   text: 'A pot gains +3 heat: its dish serves +3.' },
  charcoal: { name: 'Charcoal Surge', cn: '炭火旺', kind: 'fire', rarity: 'uncommon', cost: 1, icon: 'charcoal', text: 'Gain 2 Flame. All pots +1 heat.' },
  simmer:   { name: 'Gentle Simmer',  cn: '慢炖', kind: 'fire', rarity: 'common',   cost: 1, icon: 'pot',     text: 'Draw 2. Ferment your hand +1.' },
  woktoss:  { name: 'Wok Toss',       cn: '颠勺', kind: 'fire', rarity: 'uncommon', cost: 0, icon: 'wok',     text: 'Cook a full pot for free, right now.' },
  blueflame:{ name: 'Blue Flame',     cn: '蓝火', kind: 'fire', rarity: 'rare',     cost: 2, icon: 'blueflame', text: 'Gain 3 Flame. Draw 2.' },

  // ---- Seasoning (6): tags and bonuses, played on a pot -----------------
  chilioil: { name: 'Chili Oil',      cn: '辣椒油', kind: 'seasoning', rarity: 'starter',  cost: 1, tags: ['spicy'], icon: 'oil',     text: 'A pot: +3 serve, gains SPICY.' },
  glaze:    { name: 'Sugar Glaze',    cn: '糖浆', kind: 'seasoning', rarity: 'starter',  cost: 1, tags: ['sweet'], icon: 'glaze',   text: 'A pot: +3 serve, gains SWEET.' },
  fivespice:{ name: 'Five Spice',     cn: '五香粉', kind: 'seasoning', rarity: 'common',   cost: 1, tags: ['smoky'], icon: 'spice',   text: 'A pot: +4 serve, gains SMOKY.' },
  pickled:  { name: 'Pickled Greens', cn: '酸菜', kind: 'seasoning', rarity: 'common',   cost: 0, tags: ['fresh'], icon: 'pickle',  text: 'A pot: +2 serve, gains FRESH. Ferment hand +1.' },
  soy:      { name: 'Soy Splash',     cn: '酱油', kind: 'seasoning', rarity: 'common',   cost: 0, tags: [],        icon: 'soy',     text: 'A pot: +2 serve. Draw 1.' },
  mint:     { name: 'Mint Leaves',    cn: '薄荷', kind: 'seasoning', rarity: 'uncommon', cost: 1, tags: ['fresh'], icon: 'mint',    text: 'A pot: +2 serve, gains FRESH. +1 Freshness.' },

  // ---- Signature dishes (6): serve straight, big numbers ----------------
  lantern_noodles: { name: 'Lantern Noodles',   cn: '灯笼面', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 13, tags: ['hot', 'spicy'],   icon: 'bowl',     text: 'Serve 13. The house legend.' },
  skewers:         { name: 'Midnight Skewers',  cn: '午夜串', kind: 'signature', rarity: 'common',   cost: 1, serve: 8,  tags: ['smoky', 'hot'],   icon: 'skewer',   text: 'Serve 8. Smoke and starlight.' },
  platter:         { name: 'Three-Lantern Platter', cn: '三灯拼盘', kind: 'signature', rarity: 'rare', cost: 3, serve: 20, tags: ['fancy', 'hot'], icon: 'platter',  text: 'Serve 20. All three lanes at once.' },
  taro_soup:       { name: 'Sugar Taro Soup',   cn: '芋头糖水', kind: 'signature', rarity: 'common',   cost: 1, serve: 8,  tags: ['sweet', 'hot'],   icon: 'soup',     text: 'Serve 8. Grandma approved.' },
  corn_ribs:       { name: 'Smoky Corn Ribs',   cn: '烟熏玉米', kind: 'signature', rarity: 'uncommon', cost: 2, serve: 12, tags: ['smoky', 'sweet'], icon: 'cornribs', text: 'Serve 12. Curled and charred.' },
  dumplings:       { name: "Grandma's Dumplings", cn: '阿婆饺子', kind: 'signature', rarity: 'starter', cost: 2, serve: 11, tags: ['hot', 'cheap'], icon: 'dumpling', text: 'Serve 11. Folded with love.' },

  // ---- Equipment (6): powers for this shift ------------------------------
  bigwok:   { name: 'Bigger Wok',     cn: '大铁锅', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'bigwok',  text: 'Power: fused dishes serve +3.' },
  burner:   { name: 'Extra Burner',   cn: '加个灶', kind: 'equipment', rarity: 'rare',     cost: 2, icon: 'burner',  text: 'Power: +1 Flame every turn.' },
  neonsign: { name: 'Neon Sign',      cn: '霓虹灯', kind: 'equipment', rarity: 'uncommon', cost: 1, icon: 'neon',    text: 'Power: happy customers pay +3 gold.' },
  icebox:   { name: 'Ice Box',        cn: '冰柜', kind: 'equipment', rarity: 'common',   cost: 1, icon: 'icebox',  text: 'Power: fermentation is +1 stronger.' },
  luckycat: { name: 'Lucky Cat',      cn: '招财猫', kind: 'equipment', rarity: 'rare',     cost: 1, icon: 'cat',     text: 'Power: first serve each turn draws 1.' },
  stools:   { name: 'Folding Stools', cn: '塑料凳', kind: 'equipment', rarity: 'common',   cost: 1, icon: 'stool',   text: 'Power: customers wait +1 patience.' },
};

export const CARD_IDS = Object.keys(CARDS);

export const STARTER_DECK = [
  'noodle', 'noodle', 'egg', 'egg', 'scallion', 'chili',
  'tofu', 'corn', 'fan', 'chilioil', 'glaze', 'dumplings',
];

// Named fusions: two ingredient ids (any order) in the right lane shine.
export const FUSION_RECIPES = {
  'chili+pork':    { name: 'Firecracker Pork',   cn: '爆炒五花', bonus: 6 },
  'noodle+egg':    { name: 'Golden Fried Noodles', cn: '金黄炒面', bonus: 5 },
  'mango+taro':    { name: 'Mango Taro Sago',    cn: '芒果芋圆', bonus: 6 },
  'squid+chili':   { name: 'Volcano Squid',      cn: '火山鱿鱼', bonus: 6 },
  'tofu+pepper':   { name: 'Numbing Tofu',       cn: '麻婆豆腐', bonus: 6 },
  'corn+pork':     { name: 'Lantern Corn Ribs',  cn: '灯笼玉米排', bonus: 5 },
  'ginger+scallion': { name: 'Ginger Scallion Pot', cn: '姜葱煲', bonus: 5 },
  'egg+scallion':  { name: 'Scallion Omelette',  cn: '葱花蛋饼', bonus: 4 },
};

// Relics: one per elite / event / boss-prep, 12 to collect.
export const RELICS = {
  brass_ladle:  { name: 'Brass Ladle',    cn: '铜勺',   icon: 'ladle',   text: 'Fused dishes serve +2.' },
  red_lantern:  { name: 'Red Lantern',    cn: '红灯笼', icon: 'lantern', text: '+1 Flame on the first turn of each shift.' },
  paper_menu:   { name: 'Paper Menu',     cn: '菜单',   icon: 'menu',    text: 'Draw 1 extra card each turn.' },
  clay_jar:     { name: 'Clay Ferment Jar', cn: '陶罐', icon: 'jar',     text: 'Fermentation grows +1 more.' },
  gold_chopsticks: { name: 'Gold Chopsticks', cn: '金筷子', icon: 'sticks', text: 'Tips are +50% (rounded up).' },
  rain_tarp:    { name: 'Rain Tarp',      cn: '雨棚布', icon: 'tarp',    text: 'Rain never closes your dessert lane.' },
  old_scale:    { name: 'Old Brass Scale', cn: '老秤',  icon: 'scale',   text: 'Shop prices are 25% cheaper.' },
  chili_string: { name: 'Chili String',   cn: '辣椒串', icon: 'chili',   text: 'SPICY serves deal +3 satisfaction.' },
  sugar_jar:    { name: 'Sugar Jar',      cn: '糖罐',   icon: 'sugar',   text: 'SWEET serves deal +3 satisfaction.' },
  queue_rope:   { name: 'Queue Rope',     cn: '排队绳', icon: 'rope',    text: 'Customers arrive with +1 patience.' },
  thermos:      { name: 'Enamel Thermos', cn: '保温壶', icon: 'thermos', text: 'Start each shift with +2 Freshness.' },
  three_lamps:  { name: 'Three Lamps',    cn: '三盏灯', icon: 'lamps',   text: 'Cooking a fusion draws 1 card.' },
};
export const RELIC_IDS = Object.keys(RELICS);

// Customer archetypes: the "enemies". Intent is always shown before they act.
export const CUSTOMERS = {
  student:   { name: 'Hungry Student', cn: '学生',   craving: 'cheap', appetite: 9,  patience: 4, pay: 10, hue: 210, build: 0.9 },
  auntie:    { name: 'Market Auntie',  cn: '阿姨',   craving: 'fresh', appetite: 12, patience: 5, pay: 14, hue: 330, build: 1.1 },
  driver:    { name: 'Night Driver',   cn: '司机',   craving: 'hot',   appetite: 14, patience: 3, pay: 16, hue: 40,  build: 1.15 },
  couple:    { name: 'Sweet Couple',   cn: '情侣',   craving: 'sweet', appetite: 12, patience: 5, pay: 18, hue: 300, build: 0.95 },
  spicefan:  { name: 'Spice Hunter',   cn: '辣客',   craving: 'spicy', appetite: 15, patience: 4, pay: 18, hue: 0,   build: 1.0 },
  grandpa:   { name: 'Old Regular',    cn: '老客',   craving: 'hot',   appetite: 10, patience: 6, pay: 12, hue: 90,  build: 0.85 },
  tourist:   { name: 'Lost Tourist',   cn: '游客',   craving: 'fancy', appetite: 16, patience: 4, pay: 24, hue: 160, build: 1.05 },
  critic:    { name: 'Picky Critic',   cn: '评论家', craving: 'fancy', appetite: 20, patience: 5, pay: 34, hue: 260, build: 0.95, critic: true },
  influencer:{ name: 'Influencer',     cn: '网红',   craving: 'sweet', appetite: 14, patience: 2, pay: 36, hue: 190, build: 0.9, influencer: true },
  worker:    { name: 'Factory Worker', cn: '工人',   craving: 'cheap', appetite: 16, patience: 4, pay: 15, hue: 120, build: 1.2 },
};

export const NODE_TYPES = {
  open:      { name: 'Open Stall',    cn: '开摊', icon: 'lantern', desc: 'Serve the first queue of the night.' },
  stall:     { name: 'Busy Stall',    cn: '热闹摊', icon: 'bowl',  desc: 'Serve a queue. Earn gold, pick a card.' },
  challenge: { name: 'Challenge',     cn: '挑战', icon: 'flame',   desc: 'Harder queue. Win a relic.' },
  market:    { name: 'Night Market',  cn: '进货', icon: 'scale',   desc: 'Buy cards, remove or upgrade one.' },
  shelter:   { name: 'Rain Shelter',  cn: '雨棚', icon: 'tarp',    desc: 'Rest: +Freshness, +Reputation, or upgrade.' },
  regular:   { name: 'Old Regular',   cn: '老客', icon: 'menu',    desc: 'An old friend with a story and a gift.' },
  boss:      { name: 'Dawn Inspection', cn: '收摊检查', icon: 'lamps', desc: 'The inspector arrives. Three phases.' },
};

export const EVENTS = [
  { id: 'critic_visit', title: 'The Critic Is Coming', text: 'A picky critic joins the queue. Only fused or signature dishes will satisfy them — raw ingredients earn nothing.' },
  { id: 'rain',         title: 'Sudden Rain',          text: 'Rain hisses on the awning. Your DESSERT lane is closed this shift (unless a Rain Tarp says otherwise).' },
  { id: 'influencer',   title: 'Influencer Live!',     text: 'A streamer is filming your stall. Orders pay double, but patience is razor thin.' },
  { id: 'festival',     title: 'Lantern Festival',     text: 'The whole street glows. Every customer pays +4 gold tonight.' },
  { id: 'heatwave',     title: 'Heatwave Night',       text: 'Still, heavy air. Everyone wants something SWEET or FRESH; cravings shift.' },
];

export const BOSS_PHASES = [
  { name: 'Phase 1 · Hygiene Check', cn: '卫生检查', intent: 'Wants FRESH dishes. Raw ingredients are frowned upon.', craving: 'fresh', appetite: 34 },
  { name: 'Phase 2 · Ledger Audit',  cn: '账目检查', intent: 'Taxes 6 gold at the end of each turn. Wants FANCY proof.', craving: 'fancy', appetite: 38 },
  { name: 'Phase 3 · Final Taste',   cn: '最终品尝', intent: 'Only fused or signature dishes count. Patience drains twice as fast.', craving: 'hot', appetite: 42, critic: true },
];
