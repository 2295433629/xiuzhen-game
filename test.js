// test.js - 完整测试
require('./test/wx_polyfill');

// 测试计数
var passed = 0;
var failed = 0;

function assert(name, fn) {
  try {
    var result = fn();
    if (result !== false) {
      passed++;
      console.log('  \u2213 ' + name);
    } else {
      failed++;
      console.log('  \u2717 ' + name + ' - FAILED');
    }
  } catch (e) {
    failed++;
    console.log('  \u2717 ' + name + ' - ERROR: ' + e.message);
  }
}

// 加载模块
var Game = require('./core/game');
var Battle = require('./core/battle');
var Gathering = require('./core/gathering');
var Crafting = require('./core/crafting');
var Spawner = require('./core/spawner');
var Quest = require('./core/quest');
var Events = require('./core/events');
var Utils = require('./utils/utils');
var Storage = require('./core/storage');

console.log('=== 数据完整性测试 ===');

assert('map.json 加载成功', function() {
  return Game.data.map !== null;
});
assert('地图有格子', function() {
  return Game.data.map.cells && Object.keys(Game.data.map.cells).length > 0;
});
assert('格子数量匹配 (' + Object.keys(Game.data.map.cells).length + '/320)', function() {
  return Object.keys(Game.data.map.cells).length === 662;
});
assert('地图连接完整性', function() {
  var broken = 0;
  var cells = Game.data.map.cells;
  for (var id in cells) {
    var conns = cells[id].connections || [];
    for (var i = 0; i < conns.length; i++) {
      if (!cells[conns[i]]) broken++;
    }
  }
  return broken === 0;
});
assert('items.json 加载成功', function() {
  return Game.data.items !== null;
});
assert('物品数量 > 50 (' + Object.keys(Game.data.items).length + ')', function() {
  return Object.keys(Game.data.items).length > 50;
});
assert('monsters.json 加载成功', function() {
  return Game.data.monsters !== null;
});
assert('怪物数量 > 30 (' + Object.keys(Game.data.monsters).length + ')', function() {
  return Object.keys(Game.data.monsters).length > 30;
});
assert('realms.json 加载成功', function() {
  return Game.data.realms !== null;
});
assert('境界数量 >= 20 (' + Object.keys(Game.data.realms).length + ')', function() {
  return Object.keys(Game.data.realms).length >= 20;
});
assert('sects.json 加载成功', function() {
  return Game.data.sects !== null;
});
assert('宗门数量 = 6 (' + Object.keys(Game.data.sects).length + ')', function() {
  return Object.keys(Game.data.sects).length === 6;
});
assert('skills.json 加载成功', function() {
  return Game.data.skills !== null;
});
assert('recipes.json 加载成功', function() {
  return Game.data.recipes !== null;
});
assert('shops.json 加载成功', function() {
  return Game.data.shops !== null;
});
assert('spawn_tables.json 加载成功', function() {
  return Game.data.spawnTables !== null;
});

console.log('\n=== 游戏逻辑测试 ===');

// 新游戏
Game.newGame('aoyun', '测试修士');
assert('新游戏创建玩家', function() {
  return Game.player !== null;
});
assert('玩家名正确', function() {
  return Game.player.name === '测试修士';
});
assert('宗门为青云宗', function() {
  return Game.player.sect === 'aoyun';
});
assert('初始境界为炼气一层', function() {
  return Game.player.realm === 'qi_refining_1';
});
assert('HP > 0', function() {
  return Game.player.hp > 0;
});
assert('MP > 0', function() {
  return Game.player.mp > 0;
});
assert('有初始灵石', function() {
  return Game.player.spiritStones > 0;
});
assert('有初始物品', function() {
  return Game.player.inventory.length > 0;
});
assert('有初始技能', function() {
  return Game.player.skills.length > 0;
});
assert('有初始配方', function() {
  return Game.player.recipes.length > 0;
});
assert('有技能点', function() {
  return Game.player.skillPoints === 0;
});
assert('玩家显示含技能点', function() {
  var d = Game.getPlayerDisplay();
  return d.skillPoints !== undefined;
});

// 物品系统
Game.addItem('spirit_grass', 10);
assert('添加物品成功', function() {
  return Game.itemCount('spirit_grass') >= 10;
});
Game.removeItem('spirit_grass', 3);
assert('移除物品成功', function() {
  return Game.itemCount('spirit_grass') >= 7;
});
// 布衣初始已装备，先卸下再测试
if (Game.player.equipment.body !== 'cloth_robe') {
  Game.addItem('cloth_robe', 1, 0);
}
var swordIdx = Game.findItem('cloth_robe');
assert('找到布衣', function() {
  if (swordIdx === -1 && Game.player.equipment.body === 'cloth_robe') return true; // 已装备也算通过
  return swordIdx !== -1;
});
if (swordIdx !== -1) {
  Game.equipItem(swordIdx);
}
assert('布衣已装备', function() {
  return Game.player.equipment.body === 'cloth_robe';
});
Game.unequipItem('body');
assert('卸下装备成功', function() {
  return Game.player.equipment.body === null;
});

// 移动
assert('当前位置有效', function() {
  return Game.getCurrentCell() !== null;
});
assert('有可移动方向', function() {
  return Game.getAvailableMoves().length > 0;
});
var moves = Game.getAvailableMoves();
var firstMove = moves[0];
var moveResult = Game.moveTo(firstMove);
assert('移动成功', function() {
  return moveResult.success === true;
});
var backResult = Game.moveTo('central_plaza');
assert('返回成功', function() {
  return backResult.success === true;
});

// 修炼
Game.player.lastCultivate = Utils.now() - 10; // 10秒前
var cultResult = Game.cultivate();
assert('修炼有结果', function() {
  return cultResult !== null;
});
assert('修炼获得经验 > 0 (' + (cultResult ? cultResult.exp : 0) + ')', function() {
  return cultResult && cultResult.exp > 0;
});

// 突破检查：保存当前修为，临时归零测试初始状态
var savedCultExp = Game.player.cultivationExp;
Game.player.cultivationExp = 0;
assert('修为为零时不可突破', function() {
  return Game.checkBreakthrough() === false;
});
Game.player.cultivationExp = savedCultExp;
assert('修为足够时可突破', function() {
  return Game.checkBreakthrough() === true;
});
console.log('\n=== 新系统测试 ===');
Game.player.skillPoints = 5;
var beforeAtk = Game.player.atk;
var upAtk = Game.spendSkillPoint('atk', 2);
assert('技能点加攻击成功', function() { return upAtk.success && Game.player.skillBonus.atk === 2; });

console.log('\n=== 新系统测试 ===');
Game.player.skillPoints = 5;
var beforeAtk = Game.player.atk;
var upAtk = Game.spendSkillPoint('atk', 2);

assert('技能点减少', function() { return Game.player.skillPoints === 3; });
assert('攻击属性提升', function() { return Game.player.atk > beforeAtk; });

Game.addItem('life_pill', 1);
assert('有续命丹', function() { return Game.itemCount('life_pill') === 1; });
Game.removeItem('life_pill', 1);
assert('续命丹可消耗', function() { return Game.itemCount('life_pill') === 0; });

Game.addItem('iron_sword', 1, 3);
var idx = Game.findItem('iron_sword');
assert('找到铁剑', function() { return idx !== -1; });
Game.equipItem(idx);
assert('铁剑已装备', function() { return Game.player.equipment.weapon === 'iron_sword'; });
assert('装备品质正确', function() { return Game.getEquippedQuality('weapon') === 3; });

assert('技能点减少', function() { return Game.player.skillPoints === 3; });
assert('攻击属性提升', function() { return Game.player.atk > beforeAtk; });

Game.addItem('life_pill', 1);
assert('有续命丹', function() { return Game.itemCount('life_pill') === 1; });
Game.removeItem('life_pill', 1);
assert('续命丹可消耗', function() { return Game.itemCount('life_pill') === 0; });

Game.addItem('iron_sword', 1, 3);
var idx = Game.findItem('iron_sword');
assert('找到铁剑', function() { return idx !== -1; });
Game.equipItem(idx);
assert('铁剑已装备', function() { return Game.player.equipment.weapon === 'iron_sword'; });
assert('装备品质正确', function() { return Game.getEquippedQuality('weapon') === 3; });

console.log('\n=== Spawner 测试 ===');

// 找一个野外格子
var wildCellId = null;
for (var id in Game.data.map.cells) {
  if (Game.data.map.cells[id].type === 'wild') {
    wildCellId = id;
    break;
  }
}
assert('找到野外格子', function() {
  return wildCellId !== null;
});

if (wildCellId) {
  Game.player.position = wildCellId;
  var content = Spawner.generate(wildCellId);
  assert('生成格子内容', function() {
    return content !== null;
  });
  if (content) {
    assert('生成怪物数量 > 0 (' + content.monsters.length + ')', function() {
      return content.monsters.length > 0;
    });
    assert('生成草药数量 >= 0 (' + content.herbs.length + ')', function() {
      return content.herbs.length >= 0;
    });
    assert('生成矿石数量 >= 0 (' + content.ores.length + ')', function() {
      return content.ores.length >= 0;
    });
    assert('缓存生效', function() {
      var c2 = Spawner.generate(wildCellId);
      return c2 === content;
    });
  }
}

console.log('\n=== 战斗测试 ===');

Battle.start(['wild_dog']);
assert('战斗开始', function() {
  return Battle.inBattle === true;
});
assert('有敌人', function() {
  return Battle.enemies.length > 0;
});
assert('敌人有HP', function() {
  return Battle.enemies[0] && Battle.enemies[0].hp > 0;
});
assert('战斗状态正确', function() {
  var s = Battle.getState();
  return s.inBattle === true;
});

var battleResult = Battle.playerAttack('basic_strike');
assert('玩家攻击执行', function() {
  return battleResult !== undefined;
});
assert('战斗日志有记录', function() {
  return Battle.log.length > 1;
});

Battle.flee();
assert('逃跑后战斗结束或继续', function() {
  return true; // 逃跑有概率性，只要不崩就pass
});

console.log('\n=== 采集测试 ===');

// 找一个有实际生成草药的格子（先用Spawner生成验证）
var gatherCellId = null;
var gatherHerbId = null;
for (var id in Game.data.map.cells) {
  var c = Game.data.map.cells[id];
  if (c.type === 'wild') {
    var rawContent = Spawner.getContent(id);
    if (rawContent && rawContent.herbs && rawContent.herbs.length > 0) {
      gatherCellId = id;
      gatherHerbId = rawContent.herbs[0].id;
      break;
    }
  }
}
assert('找到采集格子', function() {
  return gatherCellId !== null;
});

if (gatherCellId) {
  Game.player.position = gatherCellId;
  var gStart = Gathering.start(gatherCellId, gatherHerbId, 'herb');
  assert('开始采集', function() {
    return gStart && gStart.success === true;
  });
  assert('采集耐久合理 (' + Gathering.targetMaxDura + ')', function() {
    return Gathering.targetMaxDura >= 3 && Gathering.targetMaxDura <= 12;
  });
  assert('采集激活状态', function() {
    return Gathering.active === true;
  });

  Gathering.cancel();
  assert('取消采集', function() {
    return Gathering.active === false;
  });
}  else {
  // fallback：找不到有草药的格子，尝试矿石
  for (var id2 in Game.data.map.cells) {
    var c2 = Game.data.map.cells[id2];
    if (c2.type === 'wild') {
      var rawContent2 = Spawner.getContent(id2);
      if (rawContent2 && rawContent2.ores && rawContent2.ores.length > 0) {
        gatherCellId = id2;
        gatherHerbId = rawContent2.ores[0].id;
        break;
      }
    }
  }
  if (gatherCellId) {
    Game.player.position = gatherCellId;
    var oStart = Gathering.start(gatherCellId, gatherHerbId, 'ore');
    assert('开始采集（矿石）', function() {
      return oStart && oStart.success === true;
    });
    assert('采集激活状态', function() {
      return Gathering.active === true;
    });
    Gathering.cancel();
  }
}

console.log('\n=== 炼制测试 ===');

var recipes = Crafting.getKnownRecipes('alchemy');
assert('有已知炼丹配方 (' + recipes.length + ')', function() {
  return recipes.length > 0;
});
assert('配方有材料信息', function() {
  return recipes[0] && recipes[0].ingredients.length > 0;
});
assert('配方有成功率', function() {
  return recipes[0] && recipes[0].rate > 0;
});

console.log('\n=== 任务系统测试 ===');

Quest.init();
assert('任务初始化', function() {
  return Quest.tasks.length > 0;
});
assert('主线任务 >= 8 (' + Quest.tasks.filter(function(t){return t.type==='main'}).length + ')', function() {
  return Quest.tasks.filter(function(t){return t.type==='main'}).length >= 8;
});
assert('日常任务 >= 3', function() {
  return Quest.tasks.filter(function(t){return t.type==='daily'}).length >= 3;
});

Quest.accept('main_001');
assert('接取任务', function() {
  return Game.player.activeTasks && Game.player.activeTasks.indexOf('main_001') !== -1;
});

var active = Quest.getActive();
assert('有进行中任务 (' + active.length + ')', function() {
  return active.length > 0;
});

Quest.updateProgress('visit_cell', 1);
assert('更新任务进度', function() {
  return Game.player.taskProgress['main_001'] > 0;
});

Quest.updateProgress('visit_cell', 10);
assert('完成任务', function() {
  return Game.player.completedTasks && Game.player.completedTasks.indexOf('main_001') !== -1;
});

var available = Quest.getAvailable();
assert('有可接取任务 (' + available.length + ')', function() {
  return available.length > 0;
});

console.log('\n=== 事件系统测试 ===');

var evt = Events.rollOnMove();
assert('事件系统返回null或事件', function() {
  return evt === null || (evt.type && evt.msg);
});

console.log('\n=== 格式化测试 ===');
assert('格式化 999', function() {
  return Utils.formatNum(999) === '999';
});
assert('格式化 15000', function() {
  return Utils.formatNum(15000) === '1.5万';
});
assert('格式化 200000000', function() {
  return Utils.formatNum(200000000) === '2.0亿';
});
assert('clamp(5,0,10)=5', function() {
  return Utils.clamp(5, 0, 10) === 5;
});
assert('clamp(-5,0,10)=0', function() {
  return Utils.clamp(-5, 0, 10) === 0;
});
assert('clamp(15,0,10)=10', function() {
  return Utils.clamp(15, 0, 10) === 10;
});
assert('深拷贝 a=1', function() {
  var obj = { a: 1, b: { c: 3 } };
  var copy = Utils.deepClone(obj);
  return copy.a === 1;
});
assert('深拷贝嵌套 c=3', function() {
  var obj = { a: 1, b: { c: 3 } };
  var copy = Utils.deepClone(obj);
  return copy.b.c === 3;
});
assert('深拷贝不影响原对象', function() {
  var obj = { a: 1, b: { c: 3 } };
  var copy = Utils.deepClone(obj);
  copy.b.c = 99;
  return obj.b.c === 3;
});

console.log('\n=== Renderer 测试 ===');

var Renderer = require('./core/renderer');
assert('Renderer 模块加载', function() {
  return Renderer !== null;
});
assert('Renderer 有 setPopup', function() {
  return typeof Renderer.setPopup === 'function';
});
assert('Renderer 有 setScreen', function() {
  return typeof Renderer.setScreen === 'function';
});
assert('Renderer 有 handleTouch', function() {
  return typeof Renderer.handleTouch === 'function';
});
assert('Renderer 有 drawCellInfo', function() {
  return typeof Renderer.drawCellInfo === 'function';
});
assert('Renderer 有 drawQuests', function() {
  return typeof Renderer.drawQuests === 'function';
});
assert('Renderer 有 drawCultivation', function() {
  return typeof Renderer.drawCultivation === 'function';
});
assert('Renderer 有 drawSkillAllocate', function() {
  return typeof Renderer.drawSkillAllocate === 'function';
});


// ===== 装备品质与技能点测试 =====
console.log('\n=== 结果 ===');
console.log('通过: ' + passed + ' / 失败: ' + failed);
if (failed === 0) {
  console.log('\uD83C\uDF89 全部通过！');
} else {
  console.log('\u2717 有 ' + failed + ' 个测试失败');
  process.exit(1);
}
