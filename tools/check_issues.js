// 全局检查脚本
require('../test/wx_polyfill');
var path = require('path');
var fs = require('fs');

var Game = require('../core/game.js');
var Spawner = require('../core/spawner.js');
var D = Game.data;
var Battle = require('../core/battle.js');
var Gathering = require('../core/gathering.js');
var Crafting = require('../core/crafting.js');
var Quest = require('../core/quest.js');

Game.newGame('aoyun', 'test');

var issues = [];
var cells = Object.values(D.map.cells);

// 1. 检查野外格 spawnTable 和内容
var wildNoSpawn = 0, wildEmpty = 0;
cells.forEach(function(c) {
  if (c.type !== 'wild') return;
  if (!c.spawnTable) { wildNoSpawn++; issues.push('[WILD_NO_SPAWN] ' + c.id + ' (' + c.name + ')'); return; }
  var st = D.spawnTables[c.spawnTable];
  if (!st) { wildNoSpawn++; issues.push('[WILD_BAD_SPAWN] ' + c.id + ' table=' + c.spawnTable); return; }
  var content = Spawner.generate(c.id);
  var hasM = content && content.monsters && content.monsters.length > 0;
  var hasH = content && content.herbs && content.herbs.length > 0;
  var hasO = content && content.ores && content.ores.length > 0;
  if (!hasM && !hasH && !hasO) { wildEmpty++; issues.push('[WILD_EMPTY] ' + c.id + ' table=' + c.spawnTable); }
  // 检查怪物ID有效性
  if (hasM) content.monsters.forEach(function(m) { if (!D.monsters[m.id]) issues.push('[BAD_MONSTER] ' + c.id + ' monster=' + m.id); });
  // 检查灵药ID有效性
  if (hasH) content.herbs.forEach(function(h) { if (!D.items[h.id]) issues.push('[BAD_HERB] ' + c.id + ' herb=' + h.id); });
  // 检查灵矿ID有效性
  if (hasO) content.ores.forEach(function(o) { if (!D.items[o.id]) issues.push('[BAD_ORE] ' + c.id + ' ore=' + o.id); });
});

// 2. 检查建筑格 building 属性和功能
var buildNoFunc = 0;
cells.forEach(function(c) {
  if (c.type !== 'building') return;
  if (!c.building) { buildNoFunc++; issues.push('[BUILD_NO_TYPE] ' + c.id); return; }
});

// 3. 检查 quick_gather 依赖（Spawner.getCached 兼容性）
var wildFirst = cells.filter(function(c) { return c.type === 'wild'; })[0];
if (wildFirst) {
  Game.player.position = wildFirst.id;
  var cached = Spawner.getCached ? Spawner.getCached(wildFirst.id) : null;
  if (!cached) {
    // 尝试 generate
    var gen = Spawner.generate(wildFirst.id);
    if (!gen) issues.push('[SPAWNER_FAIL] first wild cell cannot generate');
  }
}

// 4. 检查 quick_battle 依赖
if (wildFirst) {
  var content = Spawner.getCached ? Spawner.getCached(wildFirst.id) : Spawner.generate(wildFirst.id);
  if (content && content.monsters && content.monsters.length > 0) {
    try {
      Battle.start([content.monsters[0].id]);
      if (!Battle.inBattle) issues.push('[BATTLE_START_FAIL] monster=' + content.monsters[0].id);
      Battle.inBattle = false; Battle.result = null;
    } catch(e) {
      issues.push('[BATTLE_ERROR] ' + e.message);
    }
  }
}

// 5. 检查 deep_gather 依赖
if (wildFirst) {
  try {
    var gs = Gathering.deepStart(wildFirst.id, 'herb');
    if (!gs.success) issues.push('[DEEP_GATHER_FAIL] ' + (gs.msg || 'unknown'));
    Gathering.cancel();
  } catch(e) {
    issues.push('[DEEP_GATHER_ERROR] ' + e.message);
  }
}

// 6. 检查渲染器中建筑功能的action映射
var fs = require('fs');
var rendererSrc = fs.readFileSync(path.join(__dirname, '..', 'core', 'renderer.js'), 'utf8');

// 建筑类型到功能按钮映射
var buildingActions = {
  'plaza': ['shop', 'teleport'],
  'sect_gate': ['shop', 'teleport'],
  'task_hall': ['quests'],
  'forge': ['crafting:forge'],
  'alchemy': ['crafting:alchemy'],
  'arena': ['arena'],
  'shop': ['shop'],
  'storage': [],
  'garden': [],
  'teleport_hub': ['shop', 'teleport'],
  'teleport_point': ['shop', 'teleport']
};

// 检查 main.js 中是否有这些 action
var mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
var allActions = [];
var re = /case '([^']+)'/g;
var m;
while ((m = re.exec(mainSrc)) !== null) {
  allActions.push(m[1]);
}

// 检查渲染器里动态构建的action
var dynamicActions = [];
var re2 = /action:\s*'([^']+)'/g;
while ((m = re2.exec(rendererSrc)) !== null) {
  dynamicActions.push(m[1]);
}

// 合并所有存在的action
var existingActions = {};
allActions.concat(dynamicActions).forEach(function(a) { existingActions[a] = true; });

// 逐个检查建筑功能按钮的action是否存在
Object.keys(buildingActions).forEach(function(b) {
  buildingActions[b].forEach(function(action) {
    var base = action.split(':')[0];
    if (!existingActions[base] && !existingActions[action]) {
      issues.push('[MISSING_ACTION] building=' + b + ' action=' + action);
    }
  });
});

// 特殊建筑功能检查
var specialBuildings = ['special_cultivate','special_tribulation','special_enlighten','special_trial','special_secret','special_dual','special_batch_forge','special_poison','special_poison_forge'];
specialBuildings.forEach(function(sb) {
  // 渲染器中没有特殊建筑的特殊功能按钮
  var found = rendererSrc.indexOf(sb);
  if (found === -1) issues.push('[SPECIAL_NO_RENDER] ' + sb + ' not in renderer');
});

// 7. 检查渲染器中 attack_monster:idx 格式处理
if (mainSrc.indexOf('attack_monster') === -1) issues.push('[MISSING_CASE] attack_monster');
if (mainSrc.indexOf('attack_monster:') !== -1) {
  // 检查是否处理了 : 分隔
  if (mainSrc.indexOf("split(':')") === -1 && mainSrc.indexOf("indexOf(':')") === -1) {
    issues.push('[ACTION_PARSE] attack_monster:idx format not parsed in main.js');
  }
}

// 8. 检查 crafting action 处理
if (mainSrc.indexOf('crafting') !== -1) {
  // 检查 crafting:forge 和 crafting:alchemy 是否被处理
  var craftingCase = mainSrc.indexOf("case 'crafting'");
  if (craftingCase === -1) issues.push('[MISSING_CASE] crafting');
}

// 9. 检查 shop, teleport, arena action
['shop','teleport','arena'].forEach(function(a) {
  if (!existingActions[a]) issues.push('[MISSING_CASE] ' + a);
});

// 输出
console.log('=== 检查结果 ===');
console.log('野外无spawnTable或无效:', wildNoSpawn);
console.log('野外内容为空:', wildEmpty);
console.log('建筑无building:', buildNoFunc);
console.log('---');
issues.forEach(function(x) { console.log(x); });
console.log('---');
console.log('总问题数:', issues.length);
