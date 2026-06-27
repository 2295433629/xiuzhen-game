// Append equipment drops to existing monster drop tables
var fs = require('fs');

// Tier pools
var t1 = [
  { id: 'wood_sword', rate: 0.04 },
  { id: 'cloth_robe', rate: 0.04 },
  { id: 'wood_ring', rate: 0.05 },
  { id: 'iron_ring', rate: 0.05 },
  { id: 'reed_cap', rate: 0.05 },
  { id: 'straw_sandals', rate: 0.05 }
];
var t2 = [
  { id: 'iron_sword', rate: 0.04 },
  { id: 'fine_iron_sword', rate: 0.03 },
  { id: 'iron_armor', rate: 0.04 },
  { id: 'dark_iron_sword', rate: 0.03 },
  { id: 'spirit_hat', rate: 0.04 },
  { id: 'iron_helm', rate: 0.03 },
  { id: 'jade_pendant', rate: 0.04 },
  { id: 'cloud_boots', rate: 0.04 },
  { id: 'iron_boots', rate: 0.03 }
];
var t3 = [
  { id: 'spirit_crystal_sword', rate: 0.04 },
  { id: 'dark_iron_armor', rate: 0.04 },
  { id: 'spirit_ring', rate: 0.04 },
  { id: 'dragon_helm', rate: 0.03 },
  { id: 'dragon_ring', rate: 0.03 },
  { id: 'spirit_wing_boots', rate: 0.03 }
];
var t4 = [
  { id: 'immortal_sword', rate: 0.03 },
  { id: 'spirit_crystal_armor', rate: 0.03 },
  { id: 'immortal_crown', rate: 0.03 },
  { id: 'void_charm', rate: 0.03 },
  { id: 'immortal_cloud_boots', rate: 0.03 }
];

// Tier assignment by monster name substring (more flexible)
function getTierPool(mid) {
  var t4_names = ['world_tree', 'nature_guardian', 'sky_dragon_king', 'heaven_guardian',
    'metal_demon_god', 'fire_god', 'ice_god', 'poison_god', 'frost_ancient_dragon',
    'ice_ancient_god', 'sea_demon_god', 'void_god', 'void_dragon', 'dragon_king',
    'heaven_sword_king', 'fire_demon_god', 'frost_demon_god', 'poison_demon_god',
    'thunder_dragon', 'swamp_demon_god', 'lava_ancient_beast', 'flame_demon_lord',
    'frost_giant', 'ice_overlord', 'ancient_ice_beast', 'desert_overlord', 'venom_dragon'];
  var t3_names = ['ancient', 'overlord', 'dragon_king', 'demon_king', 'demon_lord',
    'metal_dragon', 'sword_king', 'sword_demon_lord', 'sword_god', 'heaven_sword',
    'ancient_blade', 'ancient_lightning', 'frost_wyrm', 'poison_dragon_king',
    'cave_overlord', 'island_guardian', 'island_beast', 'sea_dragon', 'swamp_overlord',
    'ancient_poison', 'gu_mother', 'poison_ancient', 'poison_god', 'poison_demon_god',
    'lithium_drake'];
  var t2_names = ['ancient_turtle', 'stone_golem', 'wind_sprite', 'stone_sprite',
    'cave_spider', 'cave_demon', 'cave_dragon', 'sand_golem', 'snow_golem',
    'ice_serpent', 'miasma_sprite', 'poison_toad', 'cloud_snake', 'lava_lizard',
    'fire_beast', 'lava_beast', 'fire_demon', 'desert_dragon', 'frost_bear',
    'ice_demon', 'venom_demon', 'forest_overlord', 'thousand_year', 'forest_dragon',
    'forest_demon', 'ancient_vine', 'spirit_beast', 'cloud_ancient', 'thunder_bird',
    'sky_demon', 'thunder_beast', 'sky_overlord', 'cloud_dragon', 'thunder_dragon',
    'flame_king', 'ice_beast_king', 'poison_queen', 'ancient_blade', 'metal_overlord',
    'sword_dragon_king', 'heaven_sword_beast', 'sword_god', 'ancient_sword'];

  for (var i = 0; i < t4_names.length; i++) { if (mid.indexOf(t4_names[i]) >= 0) return t4; }
  for (var i = 0; i < t3_names.length; i++) { if (mid.indexOf(t3_names[i]) >= 0) return t3; }
  for (var i = 0; i < t2_names.length; i++) { if (mid.indexOf(t2_names[i]) >= 0) return t2; }
  return t1; // default: wild areas
}

function getEquipmentDrops(mid) {
  var pool = getTierPool(mid);
  // Pick 2 random items from pool
  var shuffled = pool.slice().sort(function() { return Math.random() - 0.5; });
  var picks = shuffled.slice(0, 2);
  return picks.map(function(d) {
    return { id: d.id, rate: d.rate, count: [1, 1] };
  });
}

// Load the monsters object
var m = require('D:/workspace/mini-games/xiuzhen-game/data/monsters.js');
var totalAdded = 0;

// Modify the drops in memory
for (var mid in m) {
  var drops = getEquipmentDrops(mid);
  if (!m[mid].drops) m[mid].drops = [];
  m[mid].drops = m[mid].drops.concat(drops);
  totalAdded++;
}

// Serialize back: module.exports = {...}
var keys = Object.keys(m);
var items = keys.map(function(k) {
  return '"' + k + '":' + JSON.stringify(m[k]);
}).join(',');
var content = 'module.exports = {' + items + '};';

// Write back
fs.writeFileSync('D:/workspace/mini-games/xiuzhen-game/data/monsters.js', content, 'utf8');
console.log('SUCCESS: Added equipment drops to ' + totalAdded + ' monsters');
console.log('First monster drops: ' + JSON.stringify(m[keys[0]].drops));
