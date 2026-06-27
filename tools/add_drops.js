// Add equipment drops to monster drop tables
var fs = require('fs');

// Equipment drop definitions by tier
// tier1: r1 equip (wood_sword, cloth_robe, wood_ring, iron_ring, reed_cap, straw_sandals) - 3-5% rate
// tier2: r2 equip (iron_sword, fine_iron_sword, iron_armor, dark_iron_sword, spirit_hat, iron_helm, jade_pendant, cloud_boots, iron_boots) - 3-5%
// tier3: r3 equip (spirit_crystal_sword, dark_iron_armor, spirit_ring, dragon_helm, dragon_ring, spirit_wing_boots) - 3-5%
// tier4: r4 equip (immortal_sword, spirit_crystal_armor, immortal_crown, void_charm, immortal_cloud_boots) - 3-5%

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

// Tier assignment per monster (by monster id prefix / area)
// lv1-2 (plain): wild_dog, wild_boar, bandit, iron_beak_bird, iron_rat, vine_sprite
// lv3-4 (forest): forest_wolf, forest_boar, poison_snake, tree_demon, forest_bear, vine_demon, cave_bat, sword_sprite, iron_beast, fire_scorpion, sand_worm, fire_bat, ice_wolf, frost_sprite, ice_bat, poison_spider, swamp_snake
// lv4-5 (mountain/cave): ancient_turtle, stone_golem, wind_sprite, stone_sprite, cave_spider, sand_golem, snow_golem, ice_serpent, miasma_sprite, poison_toad, cloud_snake
// lv5-6 (forest): forest_overlord, thousand_year_tree, forest_dragon, ancient_tree_king, vine_sprite (already done), cloud_ancient_beast, spirit_beast
// lv6-7 (sky/desert): thunder_bird, sky_demon, thunder_beast, sky_overlord, cloud_dragon, lava_lizard, fire_beast, desert_dragon, ice_demon, frost_bear, venom_demon, forest_demon_king
// lv7-8 (high level): ancient_vine_king, ancient_blade_king, flame_king, ice_beast_king, poison_queen, forest_demon_god, fire_demon_god, frost_demon_god, poison_demon_god
// lv8+ (boss): world_tree_spirit, nature_guardian, sky_dragon_king, heaven_guardian, metal_demon_god, fire_god, ice_god, poison_god, flame_demon_lord, frost_wyrm, poison_dragon_king, lava_ancient_beast, sea_demon_god, void_god
// special (r4 drops): lightning_serpent, flame_dragon_king, ice_dragon_king, sword_dragon_king, metal_overlord, sword_god, ancient_lightning_beast, ice_ancient_god, venom_dragon, frost_ancient_dragon, frost_giant, ice_overlord, ancient_ice_beast, desert_overlord, flame_god, ice_god

// Tier assignment by monster area
var tier1 = ['wild_dog', 'wild_boar', 'bandit', 'iron_beak_bird', 'iron_rat', 'vine_sprite', 'forest_wolf', 'forest_boar'];
var tier2 = ['poison_snake', 'tree_demon', 'forest_bear', 'vine_demon', 'cave_bat', 'sword_sprite', 'iron_beast', 'fire_scorpion', 'sand_worm', 'fire_bat', 'ice_wolf', 'frost_sprite', 'ice_bat', 'poison_spider', 'swamp_snake', 'ancient_turtle', 'stone_golem', 'wind_sprite', 'stone_sprite', 'cave_spider', 'sand_golem', 'snow_golem', 'ice_serpent', 'miasma_sprite', 'poison_toad', 'cloud_snake'];
var tier3 = ['thunder_bird', 'sky_demon', 'thunder_beast', 'sky_overlord', 'cloud_dragon', 'lava_lizard', 'fire_beast', 'desert_dragon', 'ice_demon', 'frost_bear', 'venom_demon', 'forest_overlord', 'thousand_year_tree', 'forest_dragon', 'ancient_tree_king', 'cloud_ancient_beast', 'spirit_beast', 'ancient_vine_king', 'ancient_blade_king', 'flame_king', 'ice_beast_king', 'poison_queen', 'forest_demon_king', 'cave_dragon', 'cave_demon', 'cave_overlord', 'island_beast', 'sea_dragon', 'island_guardian', 'young_dragon', 'adult_dragon', 'lava_beast', 'fire_demon', 'frost_dragon', 'ice_dragon_king', 'flame_dragon_king', 'metal_dragon', 'sword_king', 'sword_demon_lord', 'iron_warlord', 'metal_overlord', 'sword_dragon_king', 'heaven_sword_beast', 'sword_god', 'ancient_sword_spirit', 'ancient_lightning_beast', 'ancient_blade_king', 'blade_demon', 'sword_puppet', 'iron_golem', 'frost_giant', 'ice_demon_lord', 'ice_overlord', 'ancient_ice_beast', 'desert_overlord', 'flame_demon_lord', 'lithium_drake', 'lava_dragon', 'poison_demon_lord', 'ancient_poison_beast', 'swamp_dragon', 'gu_mother', 'poison_ancient_god', 'venom_dragon', 'swamp_overlord', 'cave_overlord'];
var tier4 = ['world_tree_spirit', 'nature_guardian', 'sky_dragon_king', 'heaven_guardian', 'metal_demon_god', 'fire_god', 'ice_god', 'poison_god', 'frost_ancient_dragon', 'ice_ancient_god', 'sea_demon_god', 'void_demon', 'void_dragon', 'void_god', 'dragon_king', 'heaven_sword_king', 'fire_demon_god', 'frost_demon_god', 'poison_demon_god', 'thunder_dragon', 'swamp_demon_god'];

function addDrops(mid) {
  // Find which tier
  var tier = null;
  for (var i = 0; i < tier1.length; i++) { if (mid.indexOf(tier1[i]) >= 0) { tier = 1; break; } }
  if (!tier) for (var i = 0; i < tier2.length; i++) { if (mid.indexOf(tier2[i]) >= 0) { tier = 2; break; } }
  if (!tier) for (var i = 0; i < tier3.length; i++) { if (mid.indexOf(tier3[i]) >= 0) { tier = 3; break; } }
  if (!tier) for (var i = 0; i < tier4.length; i++) { if (mid.indexOf(tier4[i]) >= 0) { tier = 4; break; } }
  
  if (!tier) return null; // skip unknown monsters
  
  var pool;
  if (tier === 1) pool = t1;
  else if (tier === 2) pool = t2;
  else if (tier === 3) pool = t3;
  else pool = t4;
  
  // Add 2-3 random equipment drops from pool
  var drops = [];
  // Pick 2 random from pool
  var shuffled = pool.slice().sort(function(){ return Math.random() - 0.5; });
  var picks = shuffled.slice(0, 2);
  picks.forEach(function(d) {
    drops.push({ id: d.id, rate: d.rate, count: [1, 1] });
  });
  return drops;
}

// Load and modify monsters.js
var content = fs.readFileSync('D:/workspace/mini-games/xiuzhen-game/data/monsters.js', 'utf8');
var m = require('D:/workspace/mini-games/xiuzhen-game/data/monsters.js');

// We'll add drops by modifying the JS text directly
// Each monster entry in the file has: "id":{...}
// We need to add drops: [...] to each monster
var added = 0;
for (var mid in m) {
  var drops = addDrops(mid);
  if (drops) {
    // Find the monster entry in the file and add drops
    var pattern = '"' + mid + '":{';
    var idx = content.indexOf(pattern);
    if (idx >= 0) {
      // Find the opening brace of the monster object
      var braceStart = content.indexOf('{', idx);
      // Find where this monster object ends (matching brace)
      var depth = 0, end = braceStart;
      for (var j = braceStart; j < content.length; j++) {
        if (content[j] === '{') depth++;
        else if (content[j] === '}') { depth--; if (depth === 0) { end = j; break; } }
      }
      // Check if drops already exists
      var existing = content.indexOf('"drops"', braceStart, end - braceStart);
      if (existing < 0 || existing > end) {
        // Add drops before the closing brace of this monster
        var dropsStr = ',"drops":' + JSON.stringify(drops);
        content = content.substring(0, end) + dropsStr + content.substring(end);
        added++;
      }
    }
  }
}

fs.writeFileSync('D:/workspace/mini-games/xiuzhen-game/data/monsters.js', content, 'utf8');
console.log('Added drops to ' + added + ' monsters');
