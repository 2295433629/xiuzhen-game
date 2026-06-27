// 山海界 - 地图数据生成器
// 生成 map.json：320个格子的完整地图
var fs = require('fs');
var path = require('path');

var cells = {};
var cellList = [];

// 辅助函数
function addCell(id, name, type, opts) {
  opts = opts || {};
  var cell = {
    id: id,
    name: name,
    type: type,
    pos: opts.pos || { x: 0, y: 0 },
    connections: opts.connections || [],
    enterable: opts.enterable !== false
  };
  if (type === 'wild') {
    cell.level = opts.level || 1;
    cell.biome = opts.biome || 'forest';
    cell.spawnTable = opts.spawnTable || ('forest_lv' + cell.level);
    cell.refreshMinutes = opts.refreshMinutes || getRefreshMinutes(cell.level);
  }
  if (type === 'building') {
    cell.building = opts.building || 'plaza';
    cell.sect = opts.sect || '';
  }
  if (opts.teleport) cell.teleport = true;
  if (opts.boss) cell.boss = true;
  if (opts.secret) cell.secret = true;
  cells[id] = cell;
  cellList.push(cell);
  return cell;
}

function getRefreshMinutes(level) {
  if (level <= 2) return 5;
  if (level <= 4) return 10;
  if (level <= 6) return 20;
  return 30;
}

function connect(a, b) {
  if (cells[a] && cells[b]) {
    if (cells[a].connections.indexOf(b) === -1) cells[a].connections.push(b);
    if (cells[b].connections.indexOf(a) === -1) cells[b].connections.push(a);
  }
}

// ============================
// 中央区域 (平原集市·传送枢纽)
// ============================
addCell('central_plaza', '平原集市', 'building', { building: 'teleport_hub', pos: {x:50,y:50}, connections: [] });
addCell('central_plain_1', '中央平原', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:48,y:50} });
addCell('central_plain_2', '中央岔路', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:52,y:50} });
addCell('central_plain_3', '平原小径', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:48} });
addCell('central_plain_4', '平原南道', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:52} });

connect('central_plaza', 'central_plain_1');
connect('central_plaza', 'central_plain_2');
connect('central_plaza', 'central_plain_3');
connect('central_plaza', 'central_plain_4');

// ============================
// 青云宗 (东北山区) - 修炼速度+15%
// ============================
var aoyun = [
  addCell('aoyun_gate', '青云宗·山门', 'building', { building:'sect_gate', sect:'aoyun', pos:{x:62,y:38} }),
  addCell('aoyun_plaza', '青云宗·广场', 'building', { building:'plaza', sect:'aoyun', pos:{x:62,y:36} }),
  addCell('aoyun_task', '青云宗·任务堂', 'building', { building:'task_hall', sect:'aoyun', pos:{x:64,y:36} }),
  addCell('aoyun_forge', '青云宗·炼器室', 'building', { building:'forge', sect:'aoyun', pos:{x:62,y:34} }),
  addCell('aoyun_alchemy', '青云宗·炼丹房', 'building', { building:'alchemy', sect:'aoyun', pos:{x:64,y:34} }),
  addCell('aoyun_arena', '青云宗·演武堂', 'building', { building:'arena', sect:'aoyun', pos:{x:60,y:36} }),
  addCell('aoyun_storage', '青云宗·仓库', 'building', { building:'storage', sect:'aoyun', pos:{x:60,y:34} }),
  addCell('aoyun_garden', '青云宗·药田', 'building', { building:'garden', sect:'aoyun', pos:{x:64,y:38} }),
  addCell('aoyun_cloud_ruins', '青云宗·云端废墟', 'building', { building:'special_cultivate', sect:'aoyun', pos:{x:66,y:36} }),
  addCell('aoyun_thunder', '青云宗·雷霆崖', 'building', { building:'special_tribulation', sect:'aoyun', pos:{x:66,y:34} })
];
// 宗门内部全连通
for (var i = 0; i < aoyun.length; i++) {
  for (var j = i+1; j < aoyun.length; j++) {
    connect(aoyun[i].id, aoyun[j].id);
  }
}
// 连接中央
connect('central_plain_3', 'aoyun_gate');

// 青云宗野外 (东北山区)
addCell('cloud_steps', '云阶', 'wild', { level:1, biome:'mountain', spawnTable:'mountain_lv1', pos:{x:62,y:40} });
addCell('cloud_platform', '云海平台', 'wild', { level:2, biome:'mountain', spawnTable:'mountain_lv2', pos:{x:60,y:42} });
addCell('cloud_ridge', '云岭小径', 'wild', { level:2, biome:'mountain', spawnTable:'mountain_lv2', pos:{x:64,y:42} });
addCell('sky_ladder', '天梯', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:60,y:44} });
addCell('cloud_deep', '云海深处', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:64,y:44} });
addCell('cloud_ruins_wild', '云端废墟外围', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:58,y:44} });
addCell('thunder_cliff', '雷霆崖外围', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:62,y:46} });
addCell('thunder_peak', '雷霆巅峰', 'wild', { level:6, biome:'mountain', spawnTable:'mountain_lv6', pos:{x:58,y:46} });
addCell('lightning_lake', '雷鸣湖', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:66,y:46} });
addCell('wind_canyon', '风裂谷', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:66,y:44} });
addCell('sky_realm', '天劫台', 'wild', { level:8, biome:'mountain', spawnTable:'mountain_lv8', pos:{x:60,y:48}, boss:true });
addCell('ascension_relic', '飞升遗迹', 'wild', { level:7, biome:'mountain', spawnTable:'mountain_lv7', pos:{x:64,y:48}, secret:true });
addCell('cloud_peak', '云顶天宫', 'wild', { level:7, biome:'mountain', spawnTable:'mountain_lv7', pos:{x:58,y:48} });
addCell('misty_trail', '迷雾小径', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:66,y:42} });

connect('aoyun_gate', 'cloud_steps');
connect('cloud_steps', 'cloud_platform');
connect('cloud_steps', 'cloud_ridge');
connect('cloud_platform', 'sky_ladder');
connect('cloud_ridge', 'cloud_deep');
connect('cloud_platform', 'cloud_ruins_wild');
connect('cloud_ridge', 'misty_trail');
connect('sky_ladder', 'thunder_cliff');
connect('cloud_ruins_wild', 'thunder_peak');
connect('cloud_deep', 'lightning_lake');
connect('misty_trail', 'wind_canyon');
connect('thunder_cliff', 'sky_realm');
connect('thunder_peak', 'sky_realm');
connect('lightning_lake', 'ascension_relic');
connect('thunder_cliff', 'cloud_peak');

// ============================
// 万剑宗 (西北剑崖) - 攻击力+20%
// ============================
var wanjian = [
  addCell('wanjian_gate', '万剑宗·山门', 'building', { building:'sect_gate', sect:'wanjian', pos:{x:38,y:38} }),
  addCell('wanjian_plaza', '万剑宗·广场', 'building', { building:'plaza', sect:'wanjian', pos:{x:38,y:36} }),
  addCell('wanjian_task', '万剑宗·任务堂', 'building', { building:'task_hall', sect:'wanjian', pos:{x:40,y:36} }),
  addCell('wanjian_forge', '万剑宗·炼器室', 'building', { building:'forge', sect:'wanjian', pos:{x:38,y:34} }),
  addCell('wanjian_alchemy', '万剑宗·炼丹房', 'building', { building:'alchemy', sect:'wanjian', pos:{x:40,y:34} }),
  addCell('wanjian_arena', '万剑宗·演武堂', 'building', { building:'arena', sect:'wanjian', pos:{x:36,y:36} }),
  addCell('wanjian_storage', '万剑宗·仓库', 'building', { building:'storage', sect:'wanjian', pos:{x:36,y:34} }),
  addCell('wanjian_garden', '万剑宗·药田', 'building', { building:'garden', sect:'wanjian', pos:{x:40,y:38} }),
  addCell('wanjian_sword_tomb', '万剑宗·剑冢', 'building', { building:'special_enlighten', sect:'wanjian', pos:{x:34,y:36} }),
  addCell('wanjian_trial_stone', '万剑宗·试剑石', 'building', { building:'special_trial', sect:'wanjian', pos:{x:34,y:34} })
];
for (var i = 0; i < wanjian.length; i++) {
  for (var j = i+1; j < wanjian.length; j++) {
    connect(wanjian[i].id, wanjian[j].id);
  }
}
connect('central_plain_3', 'wanjian_gate');

// 万剑宗野外 (西北剑崖)
addCell('sword_cliff_path', '剑崖栈道', 'wild', { level:2, biome:'metal', spawnTable:'metal_lv2', pos:{x:38,y:40} });
addCell('arena_ground', '演武坪', 'wild', { level:1, biome:'metal', spawnTable:'metal_lv1', pos:{x:36,y:40} });
addCell('trial_stone_wild', '试剑石外围', 'wild', { level:1, biome:'metal', spawnTable:'metal_lv1', pos:{x:34,y:40} });
addCell('sword_bamboo', '剑竹林', 'wild', { level:2, biome:'metal', spawnTable:'metal_lv2', pos:{x:40,y:40} });
addCell('sword_tomb_outer', '剑冢外围', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:36,y:42} });
addCell('flying_falls', '飞瀑潭', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:40,y:42} });
addCell('sword_tomb_deep', '剑冢深处', 'wild', { level:5, biome:'metal', spawnTable:'metal_lv5', pos:{x:34,y:44} });
addCell('ancient_sword_realm', '古剑秘境', 'wild', { level:7, biome:'metal', spawnTable:'metal_lv7', pos:{x:32,y:46}, secret:true });
addCell('sword Abyss', '剑渊', 'wild', { level:6, biome:'metal', spawnTable:'metal_lv6', pos:{x:38,y:44} });
addCell('metal_vein', '玄铁矿脉', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:36,y:46} });
addCell('iron_mine', '铁矿山', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:42,y:42} });
addCell('cliff_edge', '断崖边', 'wild', { level:5, biome:'metal', spawnTable:'metal_lv5', pos:{x:42,y:44} });
addCell('sword_spirit_lake', '剑灵湖', 'wild', { level:6, biome:'metal', spawnTable:'metal_lv6', pos:{x:40,y:46} });
addCell('heaven_sword_peak', '天剑峰', 'wild', { level:8, biome:'metal', spawnTable:'metal_lv8', pos:{x:34,y:48}, boss:true });

connect('wanjian_gate', 'sword_cliff_path');
connect('wanjian_gate', 'arena_ground');
connect('arena_ground', 'trial_stone_wild');
connect('wanjian_gate', 'sword_bamboo');
connect('sword_cliff_path', 'sword_tomb_outer');
connect('sword_bamboo', 'flying_falls');
connect('sword_tomb_outer', 'sword_tomb_deep');
connect('flying_falls', 'iron_mine');
connect('sword_tomb_deep', 'ancient_sword_realm');
connect('sword_tomb_deep', 'sword_abyss');
connect('flying_falls', 'cliff_edge');
connect('iron_mine', 'metal_vein');
connect('sword_abyss', 'sword_spirit_lake');
connect('metal_vein', 'sword_spirit_lake');
connect('cliff_edge', 'sword_spirit_lake');
connect('ancient_sword_realm', 'heaven_sword_peak');
connect('sword_spirit_lake', 'heaven_sword_peak');

// ============================
// 灵木宗 (西南密林) - 炼丹成功率+15%
// ============================
var lingmu = [
  addCell('lingmu_gate', '灵木宗·山门', 'building', { building:'sect_gate', sect:'lingmu', pos:{x:38,y:62} }),
  addCell('lingmu_plaza', '灵木宗·广场', 'building', { building:'plaza', sect:'lingmu', pos:{x:38,y:60} }),
  addCell('lingmu_task', '灵木宗·任务堂', 'building', { building:'task_hall', sect:'lingmu', pos:{x:40,y:60} }),
  addCell('lingmu_forge', '灵木宗·炼器室', 'building', { building:'forge', sect:'lingmu', pos:{x:38,y:58} }),
  addCell('lingmu_alchemy', '灵木宗·炼丹房', 'building', { building:'alchemy', sect:'lingmu', pos:{x:40,y:58} }),
  addCell('lingmu_arena', '灵木宗·演武堂', 'building', { building:'arena', sect:'lingmu', pos:{x:36,y:60} }),
  addCell('lingmu_storage', '灵木宗·仓库', 'building', { building:'storage', sect:'lingmu', pos:{x:36,y:58} }),
  addCell('lingmu_garden', '灵木宗·药田', 'building', { building:'garden', sect:'lingmu', pos:{x:40,y:62} }),
  addCell('lingmu_ancient_tree', '灵木宗·古树洞', 'building', { building:'special_cultivate', sect:'lingmu', pos:{x:34,y:60} }),
  addCell('lingmu_tree_heart', '灵木宗·千年树心', 'building', { building:'special_secret', sect:'lingmu', pos:{x:34,y:58} })
];
for (var i = 0; i < lingmu.length; i++) {
  for (var j = i+1; j < lingmu.length; j++) {
    connect(lingmu[i].id, lingmu[j].id);
  }
}
connect('central_plain_1', 'lingmu_gate');

// 灵木宗野外 (西南密林)
addCell('bamboo_trail', '竹林小径', 'wild', { level:1, biome:'forest', spawnTable:'forest_lv1', pos:{x:38,y:64} });
addCell('forest_outer', '密林外围', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:36,y:64} });
addCell('forest_mid', '密林中域', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:38,y:66} });
addCell('ancient_tree_cave', '古树洞外围', 'wild', { level:4, biome:'forest', spawnTable:'forest_lv4', pos:{x:34,y:66} });
addCell('forest_deep', '密林深处', 'wild', { level:5, biome:'forest', spawnTable:'forest_lv5', pos:{x:36,y:68} });
addCell('thousand_year_heart', '千年树心', 'wild', { level:7, biome:'forest', spawnTable:'forest_lv7', pos:{x:32,y:68}, secret:true });
addCell('tree_realm', '树心秘境', 'wild', { level:8, biome:'forest', spawnTable:'forest_lv8', pos:{x:34,y:70}, boss:true });
addCell('spirit_herb_field', '灵药谷', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:40,y:66} });
addCell('vine_forest', '藤蔓森林', 'wild', { level:4, biome:'forest', spawnTable:'forest_lv4', pos:{x:42,y:66} });
addCell('moonlight_grove', '月光林', 'wild', { level:5, biome:'forest', spawnTable:'forest_lv5', pos:{x:40,y:68} });
addCell('fairy_meadow', '仙灵草地', 'wild', { level:6, biome:'forest', spawnTable:'forest_lv6', pos:{x:42,y:68} });
addCell('ancient_ruins_forest', '林中遗迹', 'wild', { level:6, biome:'forest', spawnTable:'forest_lv6', pos:{x:38,y:70} });
addCell('spirit_tree_peak', '灵木之巅', 'wild', { level:7, biome:'forest', spawnTable:'forest_lv7', pos:{x:42,y:70} });
addCell('hidden_valley', '幽谷', 'wild', { level:5, biome:'forest', spawnTable:'forest_lv5', pos:{x:32,y:66} });

connect('lingmu_gate', 'bamboo_trail');
connect('bamboo_trail', 'forest_outer');
connect('bamboo_trail', 'forest_mid');
connect('forest_outer', 'hidden_valley');
connect('forest_outer', 'ancient_tree_cave');
connect('forest_mid', 'spirit_herb_field');
connect('ancient_tree_cave', 'forest_deep');
connect('spirit_herb_field', 'vine_forest');
connect('forest_deep', 'moonlight_grove');
connect('vine_forest', 'fairy_meadow');
connect('moonlight_grove', 'ancient_ruins_forest');
connect('fairy_meadow', 'spirit_tree_peak');
connect('hidden_valley', 'thousand_year_heart');
connect('forest_deep', 'thousand_year_heart');
connect('thousand_year_heart', 'tree_realm');
connect('ancient_ruins_forest', 'tree_realm');
connect('spirit_tree_peak', 'tree_realm');

// ============================
// 火炼宗 (正南火山) - 炼器成功率+15%
// ============================
var huolian = [
  addCell('huolian_gate', '火炼宗·山门', 'building', { building:'sect_gate', sect:'huolian', pos:{x:50,y:62} }),
  addCell('huolian_plaza', '火炼宗·广场', 'building', { building:'plaza', sect:'huolian', pos:{x:50,y:60} }),
  addCell('huolian_task', '火炼宗·任务堂', 'building', { building:'task_hall', sect:'huolian', pos:{x:52,y:60} }),
  addCell('huolian_forge', '火炼宗·炼器室', 'building', { building:'forge', sect:'huolian', pos:{x:50,y:58} }),
  addCell('huolian_alchemy', '火炼宗·炼丹房', 'building', { building:'alchemy', sect:'huolian', pos:{x:52,y:58} }),
  addCell('huolian_arena', '火炼宗·演武堂', 'building', { building:'arena', sect:'huolian', pos:{x:48,y:60} }),
  addCell('huolian_storage', '火炼宗·仓库', 'building', { building:'storage', sect:'huolian', pos:{x:48,y:58} }),
  addCell('huolian_garden', '火炼宗·药田', 'building', { building:'garden', sect:'huolian', pos:{x:52,y:62} }),
  addCell('huolian_fire_room', '火炼宗·地火丹室', 'building', { building:'special_dual', sect:'huolian', pos:{x:54,y:60} }),
  addCell('huolian_furnace', '火炼宗·熔炉', 'building', { building:'special_batch_forge', sect:'huolian', pos:{x:54,y:58} })
];
for (var i = 0; i < huolian.length; i++) {
  for (var j = i+1; j < huolian.length; j++) {
    connect(huolian[i].id, huolian[j].id);
  }
}
connect('central_plain_4', 'huolian_gate');

// 火炼宗野外 (正南火山/沙漠)
addCell('scorching_waste', '灼热荒地', 'wild', { level:2, biome:'desert', spawnTable:'desert_lv2', pos:{x:50,y:64} });
addCell('fire_crystal_mine', '火晶矿场', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:48,y:64} });
addCell('lava_rift', '熔岩裂缝', 'wild', { level:5, biome:'desert', spawnTable:'desert_lv5', pos:{x:52,y:66} });
addCell('earth_fire_room_wild', '地火丹室外围', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:46,y:66} });
addCell('volcano_crater', '火山口', 'wild', { level:7, biome:'desert', spawnTable:'desert_lv7', pos:{x:54,y:68} });
addCell('lava_core', '熔岩核心', 'wild', { level:8, biome:'desert', spawnTable:'desert_lv8', pos:{x:52,y:70}, boss:true });
addCell('fire_spirit_nest', '火灵巢穴', 'wild', { level:7, biome:'desert', spawnTable:'desert_lv7', pos:{x:56,y:68} });
addCell('scorching_sand', '烈沙丘', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:50,y:66} });
addCell('sand_storm', '沙暴区', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:48,y:68} });
addCell('fire_pond', '火池', 'wild', { level:6, biome:'desert', spawnTable:'desert_lv6', pos:{x:56,y:66} });
addCell('obsidian_field', '黑曜石场', 'wild', { level:5, biome:'desert', spawnTable:'desert_lv5', pos:{x:46,y:68} });
addCell('phoenix_peak', '凤凰峰', 'wild', { level:8, biome:'desert', spawnTable:'desert_lv8', pos:{x:54,y:70} });
addCell('ember_cave', '余烬洞穴', 'wild', { level:6, biome:'desert', spawnTable:'desert_lv6', pos:{x:50,y:68} });

connect('huolian_gate', 'scorching_waste');
connect('scorching_waste', 'fire_crystal_mine');
connect('scorching_waste', 'scorching_sand');
connect('fire_crystal_mine', 'earth_fire_room_wild');
connect('scorching_sand', 'lava_rift');
connect('earth_fire_room_wild', 'obsidian_field');
connect('lava_rift', 'volcano_crater');
connect('lava_rift', 'ember_cave');
connect('obsidian_field', 'sand_storm');
connect('ember_cave', 'fire_pond');
connect('volcano_crater', 'lava_core');
connect('fire_pond', 'fire_spirit_nest');
connect('sand_storm', 'ember_cave');
connect('volcano_crater', 'phoenix_peak');
connect('fire_spirit_nest', 'lava_core');
connect('phoenix_peak', 'lava_core');

// ============================
// 冰极宗 (正北冰川) - 防御力+20%
// ============================
var bingji = [
  addCell('bingji_gate', '冰极宗·山门', 'building', { building:'sect_gate', sect:'bingji', pos:{x:50,y:22} }),
  addCell('bingji_plaza', '冰极宗·广场', 'building', { building:'plaza', sect:'bingji', pos:{x:50,y:24} }),
  addCell('bingji_task', '冰极宗·任务堂', 'building', { building:'task_hall', sect:'bingji', pos:{x:52,y:24} }),
  addCell('bingji_forge', '冰极宗·炼器室', 'building', { building:'forge', sect:'bingji', pos:{x:50,y:26} }),
  addCell('bingji_alchemy', '冰极宗·炼丹房', 'building', { building:'alchemy', sect:'bingji', pos:{x:52,y:26} }),
  addCell('bingji_arena', '冰极宗·演武堂', 'building', { building:'arena', sect:'bingji', pos:{x:48,y:24} }),
  addCell('bingji_storage', '冰极宗·仓库', 'building', { building:'storage', sect:'bingji', pos:{x:48,y:26} }),
  addCell('bingji_garden', '冰极宗·药田', 'building', { building:'garden', sect:'bingji', pos:{x:52,y:22} }),
  addCell('bingji_jade_bed', '冰极宗·寒玉床', 'building', { building:'special_cultivate', sect:'bingji', pos:{x:46,y:24} }),
  addCell('bingji_crystal_cave', '冰极宗·冰晶洞', 'building', { building:'special_secret', sect:'bingji', pos:{x:46,y:26} })
];
for (var i = 0; i < bingji.length; i++) {
  for (var j = i+1; j < bingji.length; j++) {
    connect(bingji[i].id, bingji[j].id);
  }
}
connect('central_plain_3', 'bingji_gate');

// 冰极宗野外 (正北冰川)
addCell('ice_cliff_path', '冰崖栈道', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:50,y:20} });
addCell('snowfield_outer', '雪原外围', 'wild', { level:1, biome:'ice', spawnTable:'ice_lv1', pos:{x:48,y:20} });
addCell('ice_crystal_mine', '冰晶矿场', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:52,y:18} });
addCell('permafrost', '万年冰川', 'wild', { level:5, biome:'ice', spawnTable:'ice_lv5', pos:{x:48,y:16} });
addCell('ice_cave_mid', '冰窟中层', 'wild', { level:6, biome:'ice', spawnTable:'ice_lv6', pos:{x:52,y:16} });
addCell('ice_cave_deep', '冰窟底层', 'wild', { level:7, biome:'ice', spawnTable:'ice_lv7', pos:{x:50,y:14} });
addCell('cold_abyss', '寒渊', 'wild', { level:8, biome:'ice', spawnTable:'ice_lv8', pos:{x:52,y:12}, boss:true });
addCell('frozen_lake', '冰封湖', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:46,y:18} });
addCell('snow_peak', '雪峰', 'wild', { level:4, biome:'ice', spawnTable:'ice_lv4', pos:{x:44,y:16} });
addCell('frost_forest', '霜木林', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:54,y:20} });
addCell('aurora_plain', '极光平原', 'wild', { level:4, biome:'ice', spawnTable:'ice_lv4', pos:{x:54,y:18} });
addCell('ice_spirit_realm', '冰灵境', 'wild', { level:6, biome:'ice', spawnTable:'ice_lv6', pos:{x:44,y:14} });
addCell('frozen_soul', '冰魂冢', 'wild', { level:7, biome:'ice', spawnTable:'ice_lv7', pos:{x:46,y:12} });

connect('bingji_gate', 'ice_cliff_path');
connect('bingji_gate', 'snowfield_outer');
connect('bingji_gate', 'frost_forest');
connect('snowfield_outer', 'ice_crystal_mine');
connect('ice_cliff_path', 'permafrost');
connect('ice_cliff_path', 'ice_cave_mid');
connect('ice_crystal_mine', 'frozen_lake');
connect('frost_forest', 'aurora_plain');
connect('permafrost', 'snow_peak');
connect('ice_cave_mid', 'ice_cave_deep');
connect('frozen_lake', 'snow_peak');
connect('aurora_plain', 'ice_cave_mid');
connect('snow_peak', 'ice_spirit_realm');
connect('ice_cave_deep', 'cold_abyss');
connect('ice_spirit_realm', 'frozen_soul');
connect('frozen_soul', 'cold_abyss');

// ============================
// 万毒门 (东南毒沼) - 毒伤+25%，中毒免疫
// ============================
var wandu = [
  addCell('wandu_gate', '万毒门·山门', 'building', { building:'sect_gate', sect:'wandu', pos:{x:62,y:62} }),
  addCell('wandu_plaza', '万毒门·广场', 'building', { building:'plaza', sect:'wandu', pos:{x:62,y:60} }),
  addCell('wandu_task', '万毒门·任务堂', 'building', { building:'task_hall', sect:'wandu', pos:{x:64,y:60} }),
  addCell('wandu_forge', '万毒门·炼器室', 'building', { building:'forge', sect:'wandu', pos:{x:62,y:58} }),
  addCell('wandu_alchemy', '万毒门·炼丹房', 'building', { building:'alchemy', sect:'wandu', pos:{x:64,y:58} }),
  addCell('wandu_arena', '万毒门·演武堂', 'building', { building:'arena', sect:'wandu', pos:{x:60,y:60} }),
  addCell('wandu_storage', '万毒门·仓库', 'building', { building:'storage', sect:'wandu', pos:{x:60,y:58} }),
  addCell('wandu_garden', '万毒门·药田', 'building', { building:'garden', sect:'wandu', pos:{x:64,y:62} }),
  addCell('wandu_gu_cave', '万毒门·蛊窟', 'building', { building:'special_poison', sect:'wandu', pos:{x:66,y:60} }),
  addCell('wandu_poison_pool', '万毒门·毒池', 'building', { building:'special_poison_forge', sect:'wandu', pos:{x:66,y:58} })
];
for (var i = 0; i < wandu.length; i++) {
  for (var j = i+1; j < wandu.length; j++) {
    connect(wandu[i].id, wandu[j].id);
  }
}
connect('central_plain_2', 'wandu_gate');

// 万毒门野外 (东南毒沼)
addCell('poison_swamp', '毒瘴沼泽', 'wild', { level:2, biome:'swamp', spawnTable:'swamp_lv2', pos:{x:62,y:64} });
addCell('snake_cave', '蛇窟', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:60,y:64} });
addCell('rotten_wood', '腐木林', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:62,y:66} });
addCell('poison_pond_deep', '毒潭深处', 'wild', { level:5, biome:'swamp', spawnTable:'swamp_lv5', pos:{x:60,y:66} });
addCell('ten_thousand_bugs', '万虫谷', 'wild', { level:6, biome:'swamp', spawnTable:'swamp_lv6', pos:{x:64,y:68} });
addCell('gu_cave_wild', '蛊窟外围', 'wild', { level:7, biome:'swamp', spawnTable:'swamp_lv7', pos:{x:62,y:70} });
addCell('wandu_temple', '万毒圣殿', 'wild', { level:8, biome:'swamp', spawnTable:'swamp_lv8', pos:{x:60,y:70}, boss:true });
addCell('miasma_forest', '瘴气林', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:64,y:64} });
addCell('toxic_river', '毒河', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:66,y:66} });
addCell('spider_web', '蛛网谷', 'wild', { level:5, biome:'swamp', spawnTable:'swamp_lv5', pos:{x:66,y:68} });
addCell('insect_mother', '虫母巢', 'wild', { level:7, biome:'swamp', spawnTable:'swamp_lv7', pos:{x:64,y:70} });
addCell('poison_mist', '毒雾区', 'wild', { level:6, biome:'swamp', spawnTable:'swamp_lv6', pos:{x:58,y:68} });
addCell('cursed_marsh', '诅咒沼泽', 'wild', { level:6, biome:'swamp', spawnTable:'swamp_lv6', pos:{x:58,y:66} });

connect('wandu_gate', 'poison_swamp');
connect('wandu_gate', 'miasma_forest');
connect('poison_swamp', 'snake_cave');
connect('poison_swamp', 'rotten_wood');
connect('miasma_forest', 'toxic_river');
connect('snake_cave', 'poison_pond_deep');
connect('snake_cave', 'cursed_marsh');
connect('rotten_wood', 'ten_thousand_bugs');
connect('poison_pond_deep', 'poison_mist');
connect('toxic_river', 'spider_web');
connect('ten_thousand_bugs', 'gu_cave_wild');
connect('spider_web', 'insect_mother');
connect('poison_mist', 'wandu_temple');
connect('gu_cave_wild', 'wandu_temple');
connect('insect_mother', 'wandu_temple');
connect('cursed_marsh', 'poison_mist');

// ============================
// 传送点
// ============================
cells['central_plaza'].teleport = true;
cells['aoyun_gate'].teleport = true;
cells['wanjian_gate'].teleport = true;
cells['lingmu_gate'].teleport = true;
cells['huolian_gate'].teleport = true;
cells['bingji_gate'].teleport = true;
cells['wandu_gate'].teleport = true;

// 额外传送点
addCell('teleport_ice_north', '冰原哨站', 'building', { building:'teleport_point', pos:{x:46,y:10}, teleport:true });
addCell('teleport_fire_south', '火山前哨', 'building', { building:'teleport_point', pos:{x:54,y:72}, teleport:true });
addCell('teleport_swamp_east', '毒沼驿站', 'building', { building:'teleport_point', pos:{x:68,y:68}, teleport:true });

// 连接传送点到附近野外
connect('frozen_soul', 'teleport_ice_north');
connect('phoenix_peak', 'teleport_fire_south');
connect('spider_web', 'teleport_swamp_east');

// ============================
// 隐藏/彩蛋格子
// ============================
addCell('hidden_cave', '神秘洞府', 'wild', { level:5, biome:'cave', spawnTable:'cave_lv5', pos:{x:56,y:50}, secret:true });
addCell('hidden_island', '海外仙岛', 'wild', { level:7, biome:'island', spawnTable:'island_lv7', pos:{x:70,y:50}, secret:true });
addCell('hidden_realm', '虚空秘境', 'wild', { level:8, biome:'void', spawnTable:'void_lv8', pos:{x:30,y:50}, secret:true });
addCell('hidden_spring', '灵泉', 'wild', { level:1, biome:'spring', spawnTable:'spring_lv1', pos:{x:44,y:52}, secret:true });
addCell('hidden_dragon', '龙穴', 'wild', { level:8, biome:'dragon', spawnTable:'dragon_lv8', pos:{x:56,y:14}, secret:true, boss:true });

// 隐藏格子连接（不易发现）
connect('lightning_lake', 'hidden_cave');
connect('hidden_cave', 'hidden_island');
connect('sword_abyss', 'hidden_realm');
connect('central_plain_1', 'hidden_spring');
connect('frozen_soul', 'hidden_dragon');

// ============================
// 额外道路连接（让地图更丰富）
// ============================
connect('central_plain_1', 'central_plain_3');
connect('central_plain_2', 'central_plain_4');
connect('cloud_steps', 'misty_trail');
connect('sword_bamboo', 'iron_mine');
connect('bamboo_trail', 'spirit_herb_field');
connect('scorching_sand', 'ember_cave');
connect('frost_forest', 'ice_crystal_mine');
connect('poison_swamp', 'cursed_marsh');

// ============================
// 扩展野外区域（填充至320格）
// ============================

// --- 中央环线 ---
addCell('central_ring_n', '中央北道', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:44} });
addCell('central_ring_s', '中央南道', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:56} });
addCell('central_ring_e', '中央东道', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:56,y:50} });
addCell('central_ring_w', '中央西道', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:44,y:50} });
connect('central_plain_3', 'central_ring_n');
connect('central_plain_4', 'central_ring_s');
connect('central_plain_2', 'central_ring_e');
connect('central_plain_1', 'central_ring_w');
connect('central_ring_n', 'central_ring_e');
connect('central_ring_e', 'central_ring_s');
connect('central_ring_s', 'central_ring_w');
connect('central_ring_w', 'central_ring_n');

// --- 青云宗与万剑宗之间山区 ---
addCell('north_ridge_1', '北岭径', 'wild', { level:2, biome:'mountain', spawnTable:'mountain_lv2', pos:{x:46,y:36} });
addCell('north_ridge_2', '北岭峰', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:44,y:34} });
addCell('north_ridge_3', '北岭深处', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:42,y:32} });
addCell('north_pass', '北隘口', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:48,y:34} });
addCell('sky_bridge', '天桥', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:50,y:32} });
addCell('cloud_valley', '云谷', 'wild', { level:2, biome:'mountain', spawnTable:'mountain_lv2', pos:{x:52,y:34} });
addCell('windy_peak', '长风峰', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:54,y:32} });
addCell('north_cliff_1', '北崖径', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:46,y:30} });
addCell('north_cliff_2', '北崖顶', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:50,y:28} });
addCell('north_cliff_3', '北崖尽头', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:54,y:28} });
connect('aoyun_gate', 'cloud_valley');
connect('wanjian_gate', 'north_ridge_1');
connect('north_ridge_1', 'north_ridge_2');
connect('north_ridge_2', 'north_ridge_3');
connect('north_ridge_1', 'north_pass');
connect('north_pass', 'sky_bridge');
connect('sky_bridge', 'cloud_valley');
connect('cloud_valley', 'windy_peak');
connect('north_pass', 'north_cliff_1');
connect('north_cliff_1', 'north_cliff_2');
connect('north_cliff_2', 'north_cliff_3');
connect('windy_peak', 'north_cliff_3');
connect('central_ring_n', 'north_pass');

// --- 万剑宗与灵木宗之间过渡区 ---
addCell('west_path_1', '西行径', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:36,y:46} });
addCell('west_path_2', '幽谷西道', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:34,y:50} });
addCell('west_path_3', '密林西缘', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:34,y:54} });
addCell('west_path_4', '迷雾林', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:36,y:58} });
addCell('west_hill_1', '西丘', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:32,y:48} });
addCell('west_hill_2', '西丘深处', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:30,y:52} });
addCell('west_lake', '西照湖', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:38,y:52} });
addCell('west_ruins', '西荒遗迹', 'wild', { level:4, biome:'plain', spawnTable:'plain_lv1', pos:{x:32,y:44} });
connect('central_ring_w', 'west_path_1');
connect('west_path_1', 'west_path_2');
connect('west_path_2', 'west_path_3');
connect('west_path_3', 'west_path_4');
connect('west_path_4', 'lingmu_gate');
connect('west_path_1', 'west_hill_1');
connect('west_hill_1', 'west_hill_2');
connect('west_hill_2', 'west_path_3');
connect('west_path_1', 'west_lake');
connect('west_lake', 'west_path_3');
connect('sword_cliff_path', 'west_ruins');
connect('west_ruins', 'west_hill_1');

// --- 灵木宗与火炼宗之间过渡区 ---
addCell('south_path_1', '南行径', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:44,y:62} });
addCell('south_path_2', '密林南道', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:46,y:64} });
addCell('south_path_3', '林火交界', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:48,y:62} });
addCell('south_meadow', '南原草甸', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:42,y:64} });
addCell('south_stream', '溪流谷', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:44,y:66} });
addCell('south_cave_1', '南洞窟', 'wild', { level:4, biome:'cave', spawnTable:'cave_lv5', pos:{x:46,y:58} });
addCell('south_cave_2', '南洞深处', 'wild', { level:5, biome:'cave', spawnTable:'cave_lv5', pos:{x:48,y:56} });
connect('central_ring_s', 'south_path_1');
connect('south_path_1', 'south_path_2');
connect('south_path_2', 'south_path_3');
connect('south_path_3', 'huolian_gate');
connect('south_path_1', 'south_meadow');
connect('south_meadow', 'south_stream');
connect('south_stream', 'forest_outer');
connect('south_path_1', 'south_cave_1');
connect('south_cave_1', 'south_cave_2');
connect('south_cave_2', 'scorching_waste');

// --- 火炼宗与万毒门之间过渡区 ---
addCell('se_path_1', '东南径', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:56,y:62} });
addCell('se_path_2', '火热沙道', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:58,y:64} });
addCell('se_path_3', '沼泽入口', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:60,y:62} });
addCell('se_oasis', '绿洲', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:56,y:64} });
addCell('se_pond', '热泉', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:58,y:60} });
addCell('se_ash', '灰烬谷', 'wild', { level:5, biome:'desert', spawnTable:'desert_lv5', pos:{x:60,y:58} });
connect('central_ring_s', 'se_path_1');
connect('se_path_1', 'se_path_2');
connect('se_path_2', 'se_path_3');
connect('se_path_3', 'wandu_gate');
connect('se_path_1', 'se_oasis');
connect('se_oasis', 'se_path_2');
connect('se_path_1', 'se_pond');
connect('se_pond', 'se_ash');
connect('se_ash', 'poison_swamp');
connect('scorching_sand', 'se_path_1');

// --- 青云宗与冰极宗之间过渡区 ---
addCell('n_path_1', '北行径', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:56,y:40} });
addCell('n_path_2', '冰原南缘', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:54,y:36} });
addCell('n_path_3', '风雪径', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:56,y:32} });
addCell('n_path_4', '寒风崖', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:52,y:30} });
addCell('n_ice_lake', '冰湖', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:58,y:34} });
addCell('n_frozen_tree', '冰树林', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:58,y:38} });
connect('central_ring_n', 'n_path_1');
connect('n_path_1', 'n_path_2');
connect('n_path_2', 'n_path_3');
connect('n_path_3', 'n_path_4');
connect('n_path_4', 'bingji_gate');
connect('n_path_2', 'n_ice_lake');
connect('n_ice_lake', 'n_frozen_tree');
connect('n_frozen_tree', 'frost_forest');
connect('cloud_valley', 'n_path_2');

// --- 万剑宗与冰极宗之间 ---
addCell('nw_path_1', '西北径', 'wild', { level:2, biome:'metal', spawnTable:'metal_lv2', pos:{x:42,y:36} });
addCell('nw_path_2', '剑霜径', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:44,y:32} });
addCell('nw_path_3', '冰剑峡', 'wild', { level:4, biome:'ice', spawnTable:'ice_lv4', pos:{x:46,y:28} });
addCell('nw_ore_field', '寒铁矿', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:40,y:34} });
connect('north_ridge_1', 'nw_path_1');
connect('nw_path_1', 'nw_path_2');
connect('nw_path_2', 'nw_path_3');
connect('nw_path_3', 'snowfield_outer');
connect('nw_path_1', 'nw_ore_field');
connect('nw_ore_field', 'trial_stone_wild');

// --- 东部区域扩展 ---
addCell('e_path_1', '东行径', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:58,y:52} });
addCell('e_path_2', '东部平原', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:60,y:54} });
addCell('e_path_3', '东岭', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:62,y:52} });
addCell('e_path_4', '东南丘陵', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:62,y:56} });
addCell('e_path_5', '毒沼北缘', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:64,y:58} });
addCell('e_mine_1', '东矿场', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:66,y:52} });
addCell('e_mine_2', '深处矿脉', 'wild', { level:5, biome:'metal', spawnTable:'metal_lv5', pos:{x:68,y:54} });
addCell('e_lake_1', '东照湖', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:58,y:56} });
addCell('e_lake_2', '碧波潭', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:60,y:58} });
addCell('e_grave_1', '古战场', 'wild', { level:4, biome:'plain', spawnTable:'plain_lv1', pos:{x:64,y:56} });
addCell('e_grave_2', '古战场深处', 'wild', { level:5, biome:'plain', spawnTable:'plain_lv1', pos:{x:66,y:58} });
addCell('e_cliff_1', '东崖', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:68,y:50} });
addCell('e_cliff_2', '东崖顶', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:70,y:48} });
addCell('e_spring', '灵泉东', 'wild', { level:1, biome:'spring', spawnTable:'spring_lv1', pos:{x:58,y:48} });
addCell('e_forest_1', '东密林', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:60,y:48} });
addCell('e_forest_2', '东密林深处', 'wild', { level:4, biome:'forest', spawnTable:'forest_lv4', pos:{x:62,y:48} });
connect('central_ring_e', 'e_path_1');
connect('e_path_1', 'e_path_2');
connect('e_path_2', 'e_path_3');
connect('e_path_3', 'e_path_4');
connect('e_path_4', 'e_path_5');
connect('e_path_5', 'wandu_gate');
connect('e_path_1', 'e_lake_1');
connect('e_lake_1', 'e_lake_2');
connect('e_lake_2', 'e_path_4');
connect('e_path_3', 'e_mine_1');
connect('e_mine_1', 'e_mine_2');
connect('e_path_3', 'e_grave_1');
connect('e_grave_1', 'e_grave_2');
connect('e_grave_2', 'e_path_5');
connect('e_path_2', 'e_cliff_1');
connect('e_cliff_1', 'e_cliff_2');
connect('e_cliff_2', 'e_mine_2');
connect('e_path_1', 'e_spring');
connect('e_spring', 'e_forest_1');
connect('e_forest_1', 'e_forest_2');
connect('e_forest_2', 'cloud_ridge');
connect('e_forest_2', 'e_path_3');
connect('cloud_steps', 'e_forest_1');

// --- 更多隐藏/彩蛋格子 ---
addCell('hidden_ancient_tomb', '古墓', 'wild', { level:6, biome:'cave', spawnTable:'cave_lv5', pos:{x:42,y:54}, secret:true });
addCell('hidden_waterfall', '瀑布洞', 'wild', { level:4, biome:'forest', spawnTable:'forest_lv4', pos:{x:48,y:60}, secret:true });
addCell('hidden_crystal_cave', '水晶洞', 'wild', { level:6, biome:'ice', spawnTable:'ice_lv6', pos:{x:42,y:20}, secret:true });
addCell('hidden_lava_tube', '熔岩管道', 'wild', { level:6, biome:'desert', spawnTable:'desert_lv6', pos:{x:56,y:72}, secret:true });
addCell('hidden_poison_garden', '毒药园', 'wild', { level:5, biome:'swamp', spawnTable:'swamp_lv5', pos:{x:68,y:62}, secret:true });
addCell('hidden_sword_grave', '剑冢古墓', 'wild', { level:6, biome:'metal', spawnTable:'metal_lv6', pos:{x:28,y:42}, secret:true });
addCell('hidden_tree_hollow', '千年树洞', 'wild', { level:5, biome:'forest', spawnTable:'forest_lv5', pos:{x:28,y:62}, secret:true });
addCell('hidden_snow_temple', '雪原神殿', 'wild', { level:7, biome:'ice', spawnTable:'ice_lv7', pos:{x:40,y:10}, secret:true });
addCell('hidden_volcano_shrine', '火山神龛', 'wild', { level:7, biome:'desert', spawnTable:'desert_lv7', pos:{x:58,y:72}, secret:true });
addCell('hidden_cloud_palace', '云宫', 'wild', { level:7, biome:'mountain', spawnTable:'mountain_lv7', pos:{x:68,y:40}, secret:true });
connect('west_lake', 'hidden_ancient_tomb');
connect('south_path_2', 'hidden_waterfall');
connect('frozen_lake', 'hidden_crystal_cave');
connect('ember_cave', 'hidden_lava_tube');
connect('toxic_river', 'hidden_poison_garden');
connect('sword_tomb_deep', 'hidden_sword_grave');
connect('forest_deep', 'hidden_tree_hollow');
connect('snow_peak', 'hidden_snow_temple');
connect('volcano_crater', 'hidden_volcano_shrine');
connect('e_cliff_2', 'hidden_cloud_palace');

// --- 中央平原扩展格子 ---
addCell('plain_north_1', '北原小径', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:48,y:42} });
addCell('plain_north_2', '北原', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:52,y:42} });
addCell('plain_south_1', '南原小径', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:48,y:58} });
addCell('plain_south_2', '南原', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:52,y:58} });
addCell('plain_east_1', '东原小径', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:54,y:48} });
addCell('plain_east_2', '东原', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:54,y:52} });
addCell('plain_west_1', '西原小径', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:46,y:48} });
addCell('plain_west_2', '西原', 'wild', { level:1, biome:'plain', spawnTable:'plain_lv1', pos:{x:46,y:52} });
connect('central_ring_n', 'plain_north_1');
connect('central_ring_n', 'plain_north_2');
connect('central_ring_s', 'plain_south_1');
connect('central_ring_s', 'plain_south_2');
connect('central_ring_e', 'plain_east_1');
connect('central_ring_e', 'plain_east_2');
connect('central_ring_w', 'plain_west_1');
connect('central_ring_w', 'plain_west_2');
connect('plain_north_1', 'plain_west_1');
connect('plain_north_2', 'plain_east_1');
connect('plain_south_1', 'plain_west_2');
connect('plain_south_2', 'plain_east_2');
connect('plain_north_1', 'n_path_1');
connect('plain_north_2', 'e_forest_1');
connect('plain_south_1', 'south_path_1');
connect('plain_south_2', 'se_path_1');
connect('plain_west_1', 'west_path_1');
connect('plain_east_2', 'e_path_1');

// --- 宗门外围格子 ---
addCell('aoyun_outer_1', '青云山脚', 'wild', { level:1, biome:'mountain', spawnTable:'mountain_lv1', pos:{x:64,y:40} });
addCell('aoyun_outer_2', '青云后山', 'wild', { level:2, biome:'mountain', spawnTable:'mountain_lv2', pos:{x:66,y:40} });
addCell('wanjian_outer_1', '剑崖下', 'wild', { level:1, biome:'metal', spawnTable:'metal_lv1', pos:{x:36,y:40} });
addCell('wanjian_outer_2', '剑崖后', 'wild', { level:2, biome:'metal', spawnTable:'metal_lv2', pos:{x:34,y:42} });
addCell('lingmu_outer_1', '密林入口', 'wild', { level:1, biome:'forest', spawnTable:'forest_lv1', pos:{x:40,y:64} });
addCell('lingmu_outer_2', '密林边缘', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:42,y:66} });
addCell('huolian_outer_1', '火山脚', 'wild', { level:2, biome:'desert', spawnTable:'desert_lv2', pos:{x:52,y:64} });
addCell('huolian_outer_2', '火山脚南', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:54,y:66} });
addCell('bingji_outer_1', '冰原入口', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:48,y:22} });
addCell('bingji_outer_2', '冰原东', 'wild', { level:2, biome:'ice', spawnTable:'ice_lv2', pos:{x:54,y:22} });
addCell('wandu_outer_1', '毒沼边', 'wild', { level:2, biome:'swamp', spawnTable:'swamp_lv2', pos:{x:64,y:64} });
addCell('wandu_outer_2', '毒沼南', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:64,y:66} });
connect('cloud_steps', 'aoyun_outer_1');
connect('aoyun_outer_1', 'aoyun_outer_2');
connect('aoyun_outer_2', 'windy_peak');
connect('sword_cliff_path', 'wanjian_outer_1');
connect('wanjian_outer_1', 'wanjian_outer_2');
connect('wanjian_outer_2', 'sword_tomb_outer');
connect('bamboo_trail', 'lingmu_outer_1');
connect('lingmu_outer_1', 'lingmu_outer_2');
connect('lingmu_outer_2', 'vine_forest');
connect('scorching_waste', 'huolian_outer_1');
connect('huolian_outer_1', 'huolian_outer_2');
connect('huolian_outer_2', 'fire_pond');
connect('ice_cliff_path', 'bingji_outer_1');
connect('frost_forest', 'bingji_outer_2');
connect('bingji_outer_1', 'frozen_lake');
connect('bingji_outer_2', 'aurora_plain');
connect('poison_swamp', 'wandu_outer_1');
connect('wandu_outer_1', 'wandu_outer_2');
connect('wandu_outer_2', 'ten_thousand_bugs');

// --- 第三层填充格子 ---
addCell('plain_deep_n', '北原深处', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:38} });
addCell('plain_deep_s', '南原深处', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:50,y:62} });
addCell('plain_deep_e', '东原深处', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:60,y:50} });
addCell('plain_deep_w', '西原深处', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:40,y:50} });
connect('plain_north_1', 'plain_deep_n');
connect('plain_north_2', 'plain_deep_n');
connect('plain_south_1', 'plain_deep_s');
connect('plain_south_2', 'plain_deep_s');
connect('plain_east_1', 'plain_deep_e');
connect('plain_east_2', 'plain_deep_e');
connect('plain_west_1', 'plain_deep_w');
connect('plain_west_2', 'plain_deep_w');
connect('plain_deep_n', 'central_ring_n');
connect('plain_deep_s', 'central_ring_s');
connect('plain_deep_e', 'central_ring_e');
connect('plain_deep_w', 'central_ring_w');
connect('plain_deep_n', 'north_pass');
connect('plain_deep_s', 'south_path_3');
connect('plain_deep_e', 'e_path_1');
connect('plain_deep_w', 'west_path_1');

addCell('cross_ne_1', '东北径', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:58,y:42} });
addCell('cross_ne_2', '东北山道', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:60,y:44} });
addCell('cross_ne_3', '云海东缘', 'wild', { level:5, biome:'mountain', spawnTable:'mountain_lv5', pos:{x:64,y:44} });
connect('e_forest_1', 'cross_ne_1');
connect('cross_ne_1', 'cross_ne_2');
connect('cross_ne_2', 'cross_ne_3');
connect('cross_ne_3', 'lightning_lake');
connect('cross_ne_3', 'aoyun_outer_2');

addCell('cross_nw_1', '西北径', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:38,y:42} });
addCell('cross_nw_2', '剑铁径', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:36,y:44} });
addCell('cross_nw_3', '寒铁谷', 'wild', { level:5, biome:'metal', spawnTable:'metal_lv5', pos:{x:34,y:46} });
connect('west_ruins', 'cross_nw_1');
connect('cross_nw_1', 'cross_nw_2');
connect('cross_nw_2', 'cross_nw_3');
connect('cross_nw_3', 'metal_vein');
connect('cross_nw_3', 'wanjian_outer_2');

addCell('cross_sw_1', '西南径', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:34,y:58} });
addCell('cross_sw_2', '林药径', 'wild', { level:4, biome:'forest', spawnTable:'forest_lv4', pos:{x:32,y:60} });
addCell('cross_sw_3', '古木径', 'wild', { level:5, biome:'forest', spawnTable:'forest_lv5', pos:{x:30,y:64} });
connect('west_path_4', 'cross_sw_1');
connect('cross_sw_1', 'cross_sw_2');
connect('cross_sw_2', 'cross_sw_3');
connect('cross_sw_3', 'hidden_tree_hollow');
connect('cross_sw_3', 'forest_outer');

addCell('cross_se_1', '东南径', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:66,y:62} });
addCell('cross_se_2', '毒雾南道', 'wild', { level:5, biome:'swamp', spawnTable:'swamp_lv5', pos:{x:68,y:64} });
addCell('cross_se_3', '瘴气深谷', 'wild', { level:6, biome:'swamp', spawnTable:'swamp_lv6', pos:{x:70,y:66} });
connect('e_path_5', 'cross_se_1');
connect('cross_se_1', 'cross_se_2');
connect('cross_se_2', 'cross_se_3');
connect('cross_se_3', 'insect_mother');
connect('cross_se_3', 'hidden_poison_garden');

addCell('cross_s_1', '正南径', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:52,y:68} });
addCell('cross_s_2', '火山南道', 'wild', { level:5, biome:'desert', spawnTable:'desert_lv5', pos:{x:54,y:70} });
addCell('cross_s_3', '熔岩南缘', 'wild', { level:6, biome:'desert', spawnTable:'desert_lv6', pos:{x:50,y:72} });
connect('ember_cave', 'cross_s_1');
connect('cross_s_1', 'cross_s_2');
connect('cross_s_2', 'cross_s_3');
connect('cross_s_3', 'lava_core');
connect('cross_s_3', 'hidden_lava_tube');

addCell('cross_n_1', '正北径', 'wild', { level:4, biome:'ice', spawnTable:'ice_lv4', pos:{x:48,y:18} });
addCell('cross_n_2', '冰川北道', 'wild', { level:5, biome:'ice', spawnTable:'ice_lv5', pos:{x:46,y:16} });
addCell('cross_n_3', '冰原北缘', 'wild', { level:6, biome:'ice', spawnTable:'ice_lv6', pos:{x:50,y:12} });
connect('ice_cave_mid', 'cross_n_1');
connect('cross_n_1', 'cross_n_2');
connect('cross_n_2', 'cross_n_3');
connect('cross_n_3', 'cold_abyss');
connect('cross_n_3', 'hidden_snow_temple');

addCell('secret_void_1', '虚空裂缝', 'wild', { level:7, biome:'void', spawnTable:'void_lv8', pos:{x:26,y:50} });
addCell('secret_void_2', '虚空深处', 'wild', { level:8, biome:'void', spawnTable:'void_lv8', pos:{x:24,y:48} });
connect('hidden_realm', 'secret_void_1');
connect('secret_void_1', 'secret_void_2');

addCell('secret_island_1', '仙岛海滩', 'wild', { level:6, biome:'island', spawnTable:'island_lv7', pos:{x:72,y:52} });
addCell('secret_island_2', '仙岛丛林', 'wild', { level:7, biome:'island', spawnTable:'island_lv7', pos:{x:74,y:50} });
connect('hidden_island', 'secret_island_1');
connect('secret_island_1', 'secret_island_2');

addCell('secret_dragon_1', '龙穴入口', 'wild', { level:7, biome:'dragon', spawnTable:'dragon_lv8', pos:{x:58,y:12} });
connect('hidden_dragon', 'secret_dragon_1');

addCell('trail_1', '幽静小径', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:42,y:46} });
addCell('trail_2', '荒废小道', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:58,y:46} });
addCell('trail_3', '隐秘山道', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:42,y:40} });
addCell('trail_4', '林间小路', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:42,y:58} });
addCell('trail_5', '溪边小径', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:58,y:58} });
connect('plain_west_1', 'trail_1');
connect('trail_1', 'west_path_1');
connect('plain_east_1', 'trail_2');
connect('trail_2', 'e_spring');
connect('nw_path_1', 'trail_3');
connect('trail_3', 'north_ridge_1');
connect('plain_west_2', 'trail_4');
connect('trail_4', 'south_path_1');
connect('plain_east_2', 'trail_5');
connect('trail_5', 'e_lake_2');

// --- 最后填充 ---
addCell('extra_1', '荒原', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:40,y:44} });
addCell('extra_2', '乱石地', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:40,y:56} });
addCell('extra_3', '枯木林', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:60,y:42} });
addCell('extra_4', '寒风原', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:56,y:36} });
addCell('extra_5', '热土', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:56,y:64} });
addCell('extra_6', '毒草丛', 'wild', { level:3, biome:'swamp', spawnTable:'swamp_lv3', pos:{x:66,y:56} });
addCell('extra_7', '幽谷东', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:44,y:56} });
addCell('extra_8', '荒山东', 'wild', { level:4, biome:'mountain', spawnTable:'mountain_lv4', pos:{x:58,y:40} });
addCell('extra_9', '冰原西', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:42,y:22} });
addCell('extra_10', '沙原西', 'wild', { level:3, biome:'desert', spawnTable:'desert_lv3', pos:{x:44,y:64} });
connect('trail_1', 'extra_1');
connect('extra_1', 'west_ruins');
connect('trail_4', 'extra_2');
connect('extra_2', 'south_stream');
connect('cross_ne_1', 'extra_3');
connect('extra_3', 'cloud_steps');
connect('n_path_2', 'extra_4');
connect('extra_4', 'n_ice_lake');
connect('se_oasis', 'extra_5');
connect('extra_5', 'rotten_wood');
connect('e_grave_1', 'extra_6');
connect('extra_6', 'spider_web');
connect('plain_west_2', 'extra_7');
connect('extra_7', 'south_meadow');
connect('cross_ne_1', 'extra_8');
connect('extra_8', 'cloud_ridge');
connect('bingji_outer_1', 'extra_9');
connect('extra_9', 'frozen_lake');
connect('south_path_2', 'extra_10');
connect('extra_10', 'earth_fire_room_wild');

// 更多分散格子
addCell('extra_11', '灵气泉', 'wild', { level:2, biome:'spring', spawnTable:'spring_lv1', pos:{x:52,y:46} });
addCell('extra_12', '古碑', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:48,y:46} });
addCell('extra_13', '断桥', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:52,y:54} });
addCell('extra_14', '废墟', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:48,y:54} });
addCell('extra_15', '小庙', 'wild', { level:4, biome:'plain', spawnTable:'plain_lv1', pos:{x:44,y:42} });
addCell('extra_16', '古井', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:56,y:46} });
addCell('extra_17', '碑林', 'wild', { level:4, biome:'plain', spawnTable:'plain_lv1', pos:{x:44,y:58} });
addCell('extra_18', '荒村', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:56,y:58} });
addCell('extra_19', '灵田', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:50,y:40} });
addCell('extra_20', '药圃', 'wild', { level:2, biome:'forest', spawnTable:'forest_lv2', pos:{x:50,y:60} });
addCell('extra_21', '石林', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:54,y:42} });
addCell('extra_22', '风车谷', 'wild', { level:2, biome:'plain', spawnTable:'plain_lv1', pos:{x:46,y:42} });
addCell('extra_23', '铁矿坑', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:54,y:58} });
addCell('extra_24', '铜矿洞', 'wild', { level:3, biome:'metal', spawnTable:'metal_lv3', pos:{x:46,y:56} });
connect('plain_deep_n', 'extra_11');
connect('plain_deep_n', 'extra_12');
connect('plain_deep_s', 'extra_13');
connect('plain_deep_s', 'extra_14');
connect('plain_deep_w', 'extra_15');
connect('plain_deep_e', 'extra_16');
connect('plain_deep_w', 'extra_17');
connect('plain_deep_e', 'extra_18');
connect('plain_north_2', 'extra_19');
connect('plain_south_2', 'extra_20');
connect('cross_ne_1', 'extra_21');
connect('plain_north_1', 'extra_22');
connect('plain_south_2', 'extra_23');
connect('plain_south_1', 'extra_24');
connect('extra_11', 'extra_12');
connect('extra_13', 'extra_14');
connect('extra_11', 'extra_19');
connect('extra_13', 'extra_20');
connect('extra_15', 'extra_22');
connect('extra_17', 'extra_24');
connect('extra_16', 'extra_18');
connect('extra_21', 'extra_8');
connect('extra_23', 'extra_6');
connect('extra_1', 'extra_15');
connect('extra_2', 'extra_17');

// --- 最终填充 ---
addCell('final_1', '灵田东', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:52,y:40} });
addCell('final_2', '药田西', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:48,y:60} });
addCell('final_3', '灵石矿', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:50,y:36} });
addCell('final_4', '冰晶洞口', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:52,y:24} });
addCell('final_5', '熔岩流', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:52,y:68} });
addCell('final_6', '毒泉', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:62,y:68} });
addCell('final_7', '古战场北', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:64,y:54} });
addCell('final_8', '古战场西', 'wild', { level:3, biome:'plain', spawnTable:'plain_lv1', pos:{x:62,y:56} });
addCell('final_9', '林中湖', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:36,y:62} });
addCell('final_10', '山间溪', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:64,y:38} });
addCell('final_11', '冰下河', 'wild', { level:4, biome:'ice', spawnTable:'ice_lv4', pos:{x:50,y:16} });
addCell('final_12', '沙下洞', 'wild', { level:4, biome:'desert', spawnTable:'desert_lv4', pos:{x:48,y:70} });
addCell('final_13', '毒林深处', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:66,y:70} });
addCell('final_14', '灵草谷', 'wild', { level:3, biome:'forest', spawnTable:'forest_lv3', pos:{x:40,y:68} });
addCell('final_15', '玄铁壁', 'wild', { level:4, biome:'metal', spawnTable:'metal_lv4', pos:{x:30,y:40} });
addCell('final_16', '云海台', 'wild', { level:3, biome:'mountain', spawnTable:'mountain_lv3', pos:{x:68,y:36} });
addCell('final_17', '雪松林', 'wild', { level:3, biome:'ice', spawnTable:'ice_lv3', pos:{x:44,y:18} });
addCell('final_18', '熔岩池', 'wild', { level:5, biome:'desert', spawnTable:'desert_lv5', pos:{x:50,y:70} });
addCell('final_19', '瘴气林', 'wild', { level:4, biome:'swamp', spawnTable:'swamp_lv4', pos:{x:62,y:72} });
connect('extra_19', 'final_1');
connect('extra_20', 'final_2');
connect('north_cliff_2', 'final_3');
connect('ice_cliff_path', 'final_4');
connect('cross_s_1', 'final_5');
connect('rotten_wood', 'final_6');
connect('e_grave_1', 'final_7');
connect('e_grave_2', 'final_8');
connect('cross_sw_2', 'final_9');
connect('aoyun_outer_2', 'final_10');
connect('cross_n_2', 'final_11');
connect('cross_s_3', 'final_12');
connect('cross_se_3', 'final_13');
connect('south_stream', 'final_14');
connect('hidden_sword_grave', 'final_15');
connect('hidden_cloud_palace', 'final_16');
connect('extra_9', 'final_17');
connect('final_5', 'final_18');
connect('wandu_temple', 'final_19');

// 统计
var totalCells = Object.keys(cells).length;
var wildCells = 0, buildingCells = 0;
for (var id in cells) {
  if (cells[id].type === 'wild') wildCells++;
  if (cells[id].type === 'building') buildingCells++;
}

var mapData = {
  meta: {
    name: '修真大陆',
    totalCells: totalCells,
    version: 1
  },
  cells: cells
};

var outputPath = path.join(__dirname, '..', 'data', 'map.json');
fs.writeFileSync(outputPath, JSON.stringify(mapData, null, 2), 'utf8');
console.log('Map generated: ' + totalCells + ' cells (' + wildCells + ' wild, ' + buildingCells + ' building)');
console.log('Written to: ' + outputPath);
