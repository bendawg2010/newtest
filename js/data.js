// Tennessee Bird Tamer - data module
// Types, moves, species, and maps

const TYPES = ['Sun', 'Sky', 'Forest', 'Water', 'Storm', 'Earth', 'Shadow', 'Spirit', 'Normal'];

const TYPE_COLORS = {
  Sun:     '#ff7a3d',
  Sky:     '#9ad9ff',
  Forest:  '#6dbf4f',
  Water:   '#3d9bff',
  Storm:   '#f5d142',
  Earth:   '#a37644',
  Shadow:  '#5b4a78',
  Spirit:  '#d97aff',
  Normal:  '#bfbfbf',
};

// attacker -> defender multipliers
const TYPE_CHART = {
  Sun:    { Forest: 2, Sky: 1.5, Water: 0.5, Earth: 0.5, Sun: 0.5, Shadow: 1, Storm: 1, Spirit: 1, Normal: 1 },
  Sky:    { Forest: 2, Earth: 0.5, Storm: 0.5, Sky: 1, Water: 1, Sun: 1, Shadow: 1, Spirit: 1, Normal: 1 },
  Forest: { Water: 2, Earth: 2, Sun: 0.5, Sky: 0.5, Forest: 0.5, Storm: 1, Shadow: 1, Spirit: 1, Normal: 1 },
  Water:  { Sun: 2, Earth: 2, Forest: 0.5, Water: 0.5, Storm: 0.5, Sky: 1, Shadow: 1, Spirit: 1, Normal: 1 },
  Storm:  { Water: 2, Sky: 2, Earth: 0, Storm: 0.5, Forest: 0.5, Sun: 1, Shadow: 1, Spirit: 1, Normal: 1 },
  Earth:  { Sun: 2, Storm: 2, Forest: 0.5, Sky: 0, Earth: 0.5, Water: 1, Shadow: 1, Spirit: 1, Normal: 1 },
  Shadow: { Spirit: 2, Shadow: 0.5, Normal: 0.5, Sky: 1, Sun: 1, Water: 1, Forest: 1, Storm: 1, Earth: 1 },
  Spirit: { Shadow: 2, Spirit: 0.5, Normal: 1.5, Sky: 1, Sun: 1, Water: 1, Forest: 1, Storm: 1, Earth: 1 },
  Normal: { Spirit: 0.5, Shadow: 0.5, Sky: 1, Sun: 1, Water: 1, Forest: 1, Storm: 1, Earth: 1, Normal: 1 },
};

function typeEffectiveness(attackType, defenderTypes) {
  let mult = 1;
  for (const t of defenderTypes) {
    const v = TYPE_CHART[attackType]?.[t];
    if (v !== undefined) mult *= v;
  }
  return mult;
}

const MOVES = {
  // physical/peck moves
  peck:       { name: 'Peck',        type: 'Sky',    power: 35, acc: 100, pp: 30, cat: 'phys' },
  tackle:     { name: 'Tackle',      type: 'Normal', power: 35, acc: 100, pp: 30, cat: 'phys' },
  scratch:    { name: 'Scratch',     type: 'Normal', power: 40, acc: 100, pp: 30, cat: 'phys' },
  wingslap:   { name: 'Wing Slap',   type: 'Sky',    power: 55, acc: 95,  pp: 20, cat: 'phys' },
  divebomb:   { name: 'Dive Bomb',   type: 'Sky',    power: 80, acc: 85,  pp: 10, cat: 'phys' },
  hammerbeak: { name: 'Hammer Beak', type: 'Earth',  power: 70, acc: 90,  pp: 15, cat: 'phys' },
  taloncut:   { name: 'Talon Cut',   type: 'Normal', power: 60, acc: 100, pp: 20, cat: 'phys' },
  // elemental specials
  ember:      { name: 'Ember',       type: 'Sun',    power: 40, acc: 100, pp: 25, cat: 'spec' },
  sunflare:   { name: 'Sun Flare',   type: 'Sun',    power: 75, acc: 95,  pp: 10, cat: 'spec' },
  mist:       { name: 'Mist',        type: 'Water',  power: 35, acc: 100, pp: 25, cat: 'spec' },
  rivercall:  { name: 'River Call',  type: 'Water',  power: 70, acc: 90,  pp: 15, cat: 'spec' },
  leafspin:   { name: 'Leaf Spin',   type: 'Forest', power: 40, acc: 100, pp: 25, cat: 'spec' },
  seedshot:   { name: 'Seed Shot',   type: 'Forest', power: 65, acc: 95,  pp: 15, cat: 'spec' },
  spark:      { name: 'Spark',       type: 'Storm',  power: 40, acc: 100, pp: 25, cat: 'spec' },
  thunderpeck:{ name: 'Thunder Peck',type: 'Storm',  power: 75, acc: 90,  pp: 10, cat: 'spec' },
  gust:       { name: 'Gust',        type: 'Sky',    power: 40, acc: 100, pp: 25, cat: 'spec' },
  galewind:   { name: 'Gale Wind',   type: 'Sky',    power: 70, acc: 90,  pp: 15, cat: 'spec' },
  dustbath:   { name: 'Dust Bath',   type: 'Earth',  power: 35, acc: 100, pp: 25, cat: 'spec' },
  shadowveil: { name: 'Shadow Veil', type: 'Shadow', power: 55, acc: 100, pp: 15, cat: 'spec' },
  nightcall:  { name: 'Night Call',  type: 'Shadow', power: 80, acc: 85,  pp: 10, cat: 'spec' },
  mindwave:   { name: 'Mind Wave',   type: 'Spirit', power: 50, acc: 100, pp: 20, cat: 'spec' },
  mimic:      { name: 'Mimic Song',  type: 'Spirit', power: 65, acc: 95,  pp: 15, cat: 'spec' },
  // status / buff
  ruffle:     { name: 'Ruffle',      type: 'Normal', power: 0,  acc: 100, pp: 30, cat: 'stat', effect: 'raiseAtk' },
  preen:      { name: 'Preen',       type: 'Normal', power: 0,  acc: 100, pp: 20, cat: 'stat', effect: 'raiseDef' },
  birdcall:   { name: 'Bird Call',   type: 'Normal', power: 0,  acc: 100, pp: 30, cat: 'stat', effect: 'raiseSpd' },
};

// species: stats are base values; sprite is a drawing recipe used by main.js
const SPECIES = {
  cardinal: {
    name: 'Cardinal',
    full: 'Northern Cardinal',
    types: ['Sun'],
    base: { hp: 39, atk: 52, def: 43, spd: 65 },
    learnset: [ [1,'peck'], [1,'ruffle'], [5,'ember'], [9,'wingslap'], [14,'sunflare'], [20,'divebomb'] ],
    sprite: { body: '#d52121', head: '#c41818', beak: '#ffb52a', crest: true, mask: '#222', tail: 'fan' },
    starter: true,
    catchRate: 45,
    xpYield: 62,
  },
  bluebird: {
    name: 'Bluebird',
    full: 'Eastern Bluebird',
    types: ['Sky','Water'],
    base: { hp: 44, atk: 48, def: 50, spd: 58 },
    learnset: [ [1,'peck'], [1,'preen'], [5,'mist'], [9,'gust'], [14,'rivercall'], [20,'galewind'] ],
    sprite: { body: '#3666c4', head: '#2c52a8', beak: '#444', belly: '#d8743a', tail: 'fan' },
    starter: true,
    catchRate: 45,
    xpYield: 62,
  },
  goldfinch: {
    name: 'Goldfinch',
    full: 'American Goldfinch',
    types: ['Forest','Storm'],
    base: { hp: 38, atk: 45, def: 42, spd: 70 },
    learnset: [ [1,'peck'], [1,'birdcall'], [5,'leafspin'], [9,'spark'], [14,'seedshot'], [20,'thunderpeck'] ],
    sprite: { body: '#f1cf2a', head: '#f1cf2a', beak: '#e08020', cap: '#222', wing: '#222', tail: 'fork' },
    starter: true,
    catchRate: 45,
    xpYield: 62,
  },
  chickadee: {
    name: 'Chickadee',
    full: 'Carolina Chickadee',
    types: ['Sky'],
    base: { hp: 35, atk: 30, def: 32, spd: 60 },
    learnset: [ [1,'peck'], [1,'gust'], [6,'birdcall'], [11,'wingslap'] ],
    sprite: { body: '#e8e8e8', head: '#222', beak: '#222', belly: '#fafafa', tail: 'fan' },
    catchRate: 200,
    xpYield: 50,
  },
  titmouse: {
    name: 'Titmouse',
    full: 'Tufted Titmouse',
    types: ['Sky','Spirit'],
    base: { hp: 36, atk: 35, def: 35, spd: 55 },
    learnset: [ [1,'peck'], [1,'mindwave'], [7,'gust'], [13,'mimic'] ],
    sprite: { body: '#c2c2cf', head: '#a8a8b8', beak: '#222', crest: true, belly: '#f0c8a8', tail: 'fan' },
    catchRate: 180,
    xpYield: 55,
  },
  towhee: {
    name: 'Towhee',
    full: 'Eastern Towhee',
    types: ['Earth','Forest'],
    base: { hp: 48, atk: 50, def: 40, spd: 35 },
    learnset: [ [1,'scratch'], [1,'dustbath'], [7,'leafspin'], [13,'hammerbeak'] ],
    sprite: { body: '#222', head: '#222', beak: '#222', belly: '#fafafa', flank: '#b8542a', tail: 'fan' },
    catchRate: 160,
    xpYield: 60,
  },
  mockingbird: {
    name: 'Mockingbird',
    full: 'Northern Mockingbird',
    types: ['Sky','Spirit'],
    base: { hp: 42, atk: 38, def: 38, spd: 65 },
    learnset: [ [1,'peck'], [1,'birdcall'], [6,'mimic'], [12,'mindwave'], [18,'galewind'] ],
    sprite: { body: '#9aa0a8', head: '#8a8f97', beak: '#222', belly: '#e8eaee', tail: 'long' },
    catchRate: 140,
    xpYield: 70,
  },
  bluejay: {
    name: 'Bluejay',
    full: 'Blue Jay',
    types: ['Sky','Storm'],
    base: { hp: 50, atk: 55, def: 45, spd: 55 },
    learnset: [ [1,'peck'], [1,'gust'], [8,'spark'], [14,'wingslap'], [20,'thunderpeck'] ],
    sprite: { body: '#2f7adb', head: '#2864b8', beak: '#222', crest: true, belly: '#dde7f0', tail: 'fan' },
    catchRate: 120,
    xpYield: 75,
  },
  robin: {
    name: 'Robin',
    full: 'American Robin',
    types: ['Earth','Normal'],
    base: { hp: 45, atk: 45, def: 42, spd: 50 },
    learnset: [ [1,'peck'], [1,'tackle'], [6,'dustbath'], [12,'hammerbeak'] ],
    sprite: { body: '#5e5848', head: '#363330', beak: '#f0a824', belly: '#d2542a', tail: 'fan' },
    catchRate: 170,
    xpYield: 58,
  },
  dove: {
    name: 'Dove',
    full: 'Mourning Dove',
    types: ['Sky','Normal'],
    base: { hp: 50, atk: 32, def: 40, spd: 48 },
    learnset: [ [1,'peck'], [1,'preen'], [6,'gust'], [12,'mist'] ],
    sprite: { body: '#b3a387', head: '#a09277', beak: '#444', belly: '#d8cdb3', tail: 'long' },
    catchRate: 180,
    xpYield: 55,
  },
  crow: {
    name: 'Crow',
    full: 'American Crow',
    types: ['Shadow'],
    base: { hp: 55, atk: 60, def: 45, spd: 50 },
    learnset: [ [1,'peck'], [1,'scratch'], [8,'shadowveil'], [16,'wingslap'], [22,'nightcall'] ],
    sprite: { body: '#15161a', head: '#15161a', beak: '#15161a', belly: '#1f2026', tail: 'fan' },
    catchRate: 100,
    xpYield: 80,
  },
  hawk: {
    name: 'Redtail',
    full: 'Red-tailed Hawk',
    types: ['Sun','Sky'],
    base: { hp: 60, atk: 75, def: 55, spd: 60 },
    learnset: [ [1,'peck'], [1,'taloncut'], [10,'wingslap'], [16,'divebomb'], [24,'sunflare'] ],
    sprite: { body: '#7a5a3a', head: '#5e4a32', beak: '#f0c000', belly: '#e8dac0', tail: 'fan', tailcolor: '#b04020' },
    catchRate: 50,
    xpYield: 120,
    rare: true,
  },
  owl: {
    name: 'Owlnox',
    full: 'Great Horned Owl',
    types: ['Shadow','Spirit'],
    base: { hp: 65, atk: 70, def: 60, spd: 40 },
    learnset: [ [1,'peck'], [1,'taloncut'], [10,'shadowveil'], [18,'mindwave'], [25,'nightcall'] ],
    sprite: { body: '#7a6243', head: '#7a6243', beak: '#f0c000', belly: '#e0c79a', tufts: true, eyes: '#ffd530', tail: 'fan' },
    catchRate: 50,
    xpYield: 120,
    rare: true,
  },
  woodpecker: {
    name: 'Peckwood',
    full: 'Pileated Woodpecker',
    types: ['Forest','Earth'],
    base: { hp: 55, atk: 65, def: 50, spd: 45 },
    learnset: [ [1,'peck'], [1,'scratch'], [9,'hammerbeak'], [15,'leafspin'], [22,'seedshot'] ],
    sprite: { body: '#1a1a1a', head: '#1a1a1a', beak: '#d8d8c0', crest: true, crestcolor: '#d52121', belly: '#222', tail: 'fan' },
    catchRate: 80,
    xpYield: 95,
  },
  hummingbird: {
    name: 'Hummer',
    full: 'Ruby-throated Hummingbird',
    types: ['Forest','Sky'],
    base: { hp: 30, atk: 40, def: 28, spd: 95 },
    learnset: [ [1,'peck'], [1,'birdcall'], [5,'leafspin'], [10,'galewind'] ],
    sprite: { body: '#3aa07a', head: '#2a8060', beak: '#222', throat: '#c41818', tail: 'fork' },
    catchRate: 130,
    xpYield: 65,
  },
};

// stat formula (simplified Pokemon style)
function calcStat(base, level, isHP = false) {
  if (isHP) return Math.floor(((2 * base) * level) / 100) + level + 10;
  return Math.floor(((2 * base) * level) / 100) + 5;
}

function xpForLevel(level) {
  // medium-fast growth
  return Math.floor(Math.pow(level, 3));
}

function levelFromXp(xp) {
  let lv = 1;
  while (xpForLevel(lv + 1) <= xp) lv++;
  return Math.min(lv, 100);
}

// build a Bird instance from a species id and level
function makeBird(speciesId, level) {
  const sp = SPECIES[speciesId];
  if (!sp) throw new Error('Unknown species: ' + speciesId);
  // pick last 4 moves available at this level
  const known = sp.learnset.filter(([lv]) => lv <= level).map(([,m]) => m);
  const moves = known.slice(-4).map(id => ({
    id, name: MOVES[id].name, type: MOVES[id].type, power: MOVES[id].power,
    acc: MOVES[id].acc, pp: MOVES[id].pp, maxPp: MOVES[id].pp, cat: MOVES[id].cat,
    effect: MOVES[id].effect,
  }));
  const stats = {
    hp:  calcStat(sp.base.hp,  level, true),
    atk: calcStat(sp.base.atk, level),
    def: calcStat(sp.base.def, level),
    spd: calcStat(sp.base.spd, level),
  };
  return {
    species: speciesId,
    name: sp.name,
    types: sp.types.slice(),
    level,
    xp: xpForLevel(level),
    stats,
    hp: stats.hp,
    moves,
    statMods: { atk: 0, def: 0, spd: 0 },
  };
}

// ============== MAPS ==============
// Tile codes:
//  .  grass (walkable)
//  ,  tall grass (walkable, wild encounters)
//  T  tree (wall)
//  #  wall / building edge
//  W  water (wall)
//  S  sand path (walkable)
//  d  door / warp
//  P  professor (npc wall, interact)
//  N  generic npc (wall, interact)
//  L  lab floor (walkable)
//  H  healer (interact)

// All warp keys are "y_x". Player starts on oakridge at (7, 10).
const MAPS = {
  oakridge: {
    name: 'Oak Ridge Town',
    encounters: [],
    warps: {
      '5_7':  { map: 'lab',    x: 4, y: 6 },   // step onto door -> enter lab
      '14_7': { map: 'route1', x: 7, y: 1 },   // south exit -> route 1
    },
    npcs: {
      '8_3':   { type: 'N', name: 'Hiker',   lines: ['Welcome to Oak Ridge!','Birds here are tougher than they look.'] },
      '11_11': { type: 'N', name: 'Granny',  lines: ['I used to tame a Mockingbird.','It sang me to sleep every night.'] },
      '10_11': { type: 'H', name: 'Nurse',   lines: ['Your flock looks tired.','Let me tend to them!'] },
    },
    layout: [
      'TTTTTTTTTTTTTTTT',
      'T...#######....T',
      'T...#LLLLL#....T',
      'T...#LLPLL#....T',
      'T...#LLLLL#....T',
      'T...###d###....T',
      'T..............T',
      'T..............T',
      'T..N...........T',
      'T..............T',
      'T..........H...T',
      'T..........N...T',
      'T..............T',
      'T,,,,,,,,,,,,,,T',
      'TTTTTTT.TTTTTTTT',
      'TTTTTTT.TTTTTTTT',
    ],
  },
  lab: {
    name: "Prof. Cedar's Lab",
    encounters: [],
    warps: {
      '7_4': { map: 'oakridge', x: 7, y: 6 },
    },
    npcs: {
      '2_4': { type: 'P', name: 'Prof. Cedar', lines: ['Welcome, young tamer!','Tennessee is rich with bird life.','Choose your starter from these three!'], starter: true },
      '3_2': { type: 'N', name: 'Aide',         lines: ['These three were found right here in Oak Ridge!'] },
    },
    layout: [
      '#########',
      '#LLLLLLL#',
      '#LLLPLLL#',
      '#LNLLLLL#',
      '#LLLLLLL#',
      '#LLLLLLL#',
      '#LLLLLLL#',
      '####d####',
    ],
  },
  route1: {
    name: 'Route 1 — Briar Path',
    encounters: [
      { species: 'chickadee', min: 2, max: 5, weight: 30 },
      { species: 'titmouse',  min: 2, max: 5, weight: 20 },
      { species: 'robin',     min: 3, max: 6, weight: 20 },
      { species: 'dove',      min: 3, max: 6, weight: 15 },
      { species: 'goldfinch', min: 3, max: 5, weight: 8 },
      { species: 'cardinal',  min: 4, max: 6, weight: 4 },
      { species: 'bluebird',  min: 4, max: 6, weight: 3 },
    ],
    warps: {
      '0_7':  { map: 'oakridge', x: 7, y: 13 },
      '14_8': { map: 'route2',   x: 8, y: 1 },
    },
    npcs: {
      '4_4':  { type: 'N', name: 'Birder Jay',   battle: { team: [['chickadee',4],['robin',5]] }, lines: ["I spotted you from the trail!","Let's see your flock!"], defeated: ['Nice technique.','Try the deep woods next.'] },
      '9_10': { type: 'N', name: 'Camper Sam',   battle: { team: [['titmouse',5]] }, lines: ["You can't pass without a battle!"], defeated: ["Whoa, you're good!"] },
    },
    layout: [
      'TTTTTTT.TTTTTTTT',
      'TT,,,,,,,,,,,TTT',
      'TT,,,,,,,,,,,TTT',
      'TT,,,,,,,,,,,TTT',
      'TT,,N,,,,,,,,TTT',
      'TT,,,,SSSS,,,TTT',
      'TT,,,SS,,,SSSSST',
      'TT,SSS,,,,,,,STT',
      'TT,S,,,,,,,,,STT',
      'TT,S,,,,,,N,,STT',
      'TT,S,,,,,,,,,STT',
      'TT,SSSSS,,,,,STT',
      'TT,,,,,S,,,,,STT',
      'TT,,,,,,,,,,,STT',
      'TTTTTTTT.TTTTTTT',
      'TTTTTTTT.TTTTTTT',
    ],
  },
  route2: {
    name: 'Route 2 — Deep Hollow',
    encounters: [
      { species: 'bluejay',    min: 6, max: 10, weight: 25 },
      { species: 'mockingbird',min: 6, max: 9,  weight: 20 },
      { species: 'crow',       min: 7, max: 11, weight: 15 },
      { species: 'towhee',     min: 5, max: 9,  weight: 15 },
      { species: 'woodpecker', min: 7, max: 10, weight: 12 },
      { species: 'hummingbird',min: 6, max: 9,  weight: 8 },
      { species: 'hawk',       min: 10,max: 13, weight: 3 },
      { species: 'owl',        min: 10,max: 13, weight: 2 },
    ],
    warps: {
      '0_8':  { map: 'route1', x: 8, y: 13 },
    },
    npcs: {
      '6_7':  { type: 'N', name: 'Ranger Iris', battle: { team: [['bluejay',8],['woodpecker',9]] }, lines: ['The deep hollow tests every tamer.','Show me what Oak Ridge made of you!'], defeated: ["Impressive! You're ready for the highlands."] },
      '10_5': { type: 'N', name: 'Hermit Cal',  lines: ['Watch the skies at dusk.','The great Owlnox hunts here when the sun fades.'] },
    },
    layout: [
      'TTTTTTTT.TTTTTTT',
      'TT,,,,,,,,,,,TTT',
      'TT,,,,,,,,,WWWWT',
      'TT,T,T,T,,,WWWWT',
      'TT,,,,,,,,,WWWWT',
      'TT,,,,,,,,,,,,TT',
      'TT,T,,,N,,,,,,TT',
      'TT,,,T,,,,T,,,TT',
      'TT,,T,,,,,,,T,TT',
      'TT,,,,T,,,,,,,TT',
      'TT,,,N,,T,,,,,TT',
      'TT,T,,,,,,T,T,TT',
      'TT,,,,T,,,,,,,TT',
      'TT,,T,,,T,,,,TTT',
      'TT,,,,,,,,,,,TTT',
      'TTTTTTTTTTTTTTTT',
    ],
  },
};

const WALKABLE = new Set(['.', ',', 'S', 'L', 'd']);
const ENCOUNTER_TILE = ',';

function rollEncounter(encounters) {
  if (!encounters || !encounters.length) return null;
  const total = encounters.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * total;
  for (const e of encounters) {
    r -= e.weight;
    if (r <= 0) {
      const lv = e.min + Math.floor(Math.random() * (e.max - e.min + 1));
      return makeBird(e.species, lv);
    }
  }
  return null;
}
