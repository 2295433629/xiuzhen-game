// main.js - 微信小游戏入口
var Game = require('./core/game');
var Battle = require('./core/battle');
var Gathering = require('./core/gathering');
var Crafting = require('./core/crafting');
var Spawner = require('./core/spawner');
var Quest = require('./core/quest');
var Events = require('./core/events');
var Renderer = require('./core/renderer');
var Utils = require('./utils/utils');

// 全局状态
var SCREEN_W = 0;
var SCREEN_H = 0;
var canvas = null;
var touchStartX = 0;
var touchStartY = 0;

function showPopup(msg) {
  Renderer.setPopup(msg);
}

function loop() {
  if (!Game.player) {
    Renderer.render();
    return;
  }

  // 自动移动 tick
  var moveResult = Game.tickMove();
  if (moveResult && moveResult.moved) {
    Renderer.needsRedraw = true;
    // 随机事件触发
    var ev = Events.rollOnMove();
    if (ev) {
      Renderer.showEvent(ev);
    }
    // 移动结束,不自动触发战斗,留在大地图让玩家选择
  }

  // 修炼tick(非战斗/采集状态)
  var curScreen = Renderer.currentScreen;
  if (curScreen !== 'battle' && curScreen !== 'gathering') {
    Game.player.stats.playTime++;
    var prevCultExp = Game.player._lastCultExp || 0;
    Game.cultivate();
    // 修炼经验增长时更新任务进度(throttle:仅在增长时触发)
    if (Game.player.cultivationExp > prevCultExp) {
      var gained = Game.player.cultivationExp - prevCultExp;
      Game.player._lastCultExp = Game.player.cultivationExp;
      Quest.updateProgress('cultivation_exp', gained);
    } else {
      Game.player._lastCultExp = Game.player.cultivationExp;
    }
  }

  // 采集tick
  if (Gathering.active && curScreen === 'gathering') {
    var gResult = Gathering.tick();
    if (gResult) {
      if (gResult.done) {
        // 采集完成,等待玩家确认
        Renderer.needsRedraw = true;
      } else if (gResult.progress !== undefined) {
        // 采集中,进度更新
        Renderer.needsRedraw = true;
      }
    }
  }

  // 自动战斗tick
  if (Battle.inBattle && Battle.autoBattle) {
    Battle.tickAuto();
    if (Battle.result || !Battle.inBattle) {
      Renderer.needsRedraw = true;
    }
  }

  // 自动保存(每60秒)
  if (Game.player && Utils.now() % 60 === 0) {
    Game.save();
  }

  Renderer.render();
}

function onTouchStart(e) {
  if (e.touches && e.touches.length > 0) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    if (Renderer.currentScreen === 'map') {
      var pts = [];
      for (var i = 0; i < e.touches.length; i++) {
        pts.push({ x: e.touches[i].clientX, y: e.touches[i].clientY });
      }
      Renderer.onMapTouchStart(pts);
    }
  }
}

function onTouchMove(e) {
  if (Renderer.currentScreen === 'map' && e.touches && e.touches.length > 0) {
    var pts = [];
    for (var i = 0; i < e.touches.length; i++) {
      pts.push({ x: e.touches[i].clientX, y: e.touches[i].clientY });
    }
    Renderer.onMapTouchMove(pts);
  }
}

function onTouchEnd(e) {
  var x, y;
  if (e.changedTouches && e.changedTouches.length > 0) {
    x = e.changedTouches[0].clientX;
    y = e.changedTouches[0].clientY;
  } else {
    return;
  }

  // canvas 内部以 dpr 缩放，touch 坐标需乘以 dpr 转为 canvas 坐标
  var dpr = wx.getSystemInfoSync().pixelRatio || 1;
  var cx = x * dpr;
  var cy = y * dpr;

  // 先检测浮层"前往"按钮(硬编码坐标，同样以 dpr 缩放)
  if (Renderer.currentScreen === 'map' && Renderer.selectedCellId) {
    var btnX = (SCREEN_W - 180) / 2 + 8;
    var btnY = 56 + 8 + 72;
    var btnW = 180 - 16;
    var btnH = 26;
    if (cx >= btnX && cx <= btnX + btnW && cy >= btnY && cy <= btnY + btnH) {
      handleAction('move_to_cell:' + Renderer.selectedCellId);
      return;
    }
  }

  // 然后检测其他按钮区域（已转为 canvas 坐标）
  var action = Renderer.handleTouch(cx, cy);
  if (action) {
    handleAction(action);
    return;
  }

  // 最后处理地图格子选择
  if (Renderer.currentScreen === 'map') {
    Renderer.onMapTouchEnd();
  }
}

function handleAction(action) {
  var parts = action.split(':');
  var cmd = parts[0];
  var arg = parts[1] || '';
  var arg2 = parts[2] || '';

  switch (cmd) {
    case 'newgame':
      Renderer.setScreen('sect_select');
      break;

    case 'continue':
      if (Game.loadGame()) {
        Quest.init();
        Quest.dailyReset();
        Quest.autoAcceptNext();
        // 读档后若未完成教程则继续显示
        if (!Game.player.tutorialDone) {
          Renderer.showTutorial = true;
          Renderer.tutorialStep = 0;
        }
        Renderer.setScreen('map');
        showPopup('读档成功');
      } else {
        showPopup('无存档');
      }
      break;

    case 'select_sect':
      Game.newGame(arg, '修士');
      Quest.init();
      Quest.dailyReset();
      Quest.accept('main_001');
      Renderer.setScreen('map');
      showPopup('加入' + Game.data.sects[arg].name + '!');
      // 首次创建存档时弹出新手引导
      Renderer.showTutorial = true;
      Renderer.tutorialStep = 0;
      break;

    case 'back_title':
      Game.save();
      Game.player = null;
      Renderer.setScreen('title');
      break;

    case 'back_map':
      Renderer.selectedResource = null;
      Renderer.setScreen('map');
      break;

    case 'inventory':
    case 'open_inventory':
      Renderer.setScreen('inventory');
      break;

    case 'character':
      Renderer.setScreen('character');
      break;

    case 'skills':
      Renderer.setScreen('skills');
      break;

    case 'cultivation':
    case 'open_cultivate':
      Renderer.setScreen('cultivation');
      break;

    case 'back_cell':
      Renderer.setScreen('cell_info');
      break;

    case 'skill_learn':
      Renderer.setScreen('skill_learn');
      Renderer.needsRedraw = true;
      break;

    case 'confirm_learn_skill':
      (function() {
        var parts = arg.split(':');
        var skillId = parts[0];
        var cost = parseInt(parts[1]) || 0;
        if (!Game.data.skills[skillId]) { showPopup('技能不存在'); return; }
        if (Game.player.skills && Game.player.skills[skillId]) { showPopup('已学会该技能'); return; }
        if (Game.player.spiritStones < cost) { showPopup('灵石不足'); return; }
        Game.player.spiritStones -= cost;
        if (!Game.player.skills) Game.player.skills = {};
        Game.player.skills[skillId] = 1;
        showPopup('学会: ' + Game.data.skills[skillId].name);
        Renderer.needsRedraw = true;
      })();
      break;

    case 'back_cell_info':
      Renderer.setScreen('cell_info');
      Renderer.needsRedraw = true;
      break;

    case 'open_menu':
      Renderer.setScreen('menu');
      break;

    case 'open_quests':
      Renderer.setScreen('quests');
      break;

    case 'save_game':
      Game.save();
      showPopup('保存成功');
      break;

    case 'open_inventory':
      Renderer.setScreen('inventory');
      break;

    case 'open_character':
      Renderer.setScreen('character');
      break;

    case 'open_skills':
      Renderer.setScreen('skills');
      break;

    case 'skill_upgrade':
      var upResult = Game.spendSkillPoint(arg, 1);
      showPopup(upResult.msg);
      Renderer.needsRedraw = true;
      break;

    case 'open_cultivate':
      Renderer.setScreen('cultivation');
      break;

    case 'open_crafting':
      Renderer.setScreen('crafting');
      break;

    case 'open_shop':
      Renderer.setScreen('shop');
      break;

    case 'open_teleport':
      Renderer.setScreen('teleport');
      break;

    case 'cultivate_once':
      var prevCult = Game.player.cultivationExp || 0;
      var cultResult = Game.cultivate();
      if (cultResult && cultResult.exp > 0) {
        Quest.updateProgress('cultivation_exp', cultResult.exp);
        showPopup('修炼获得' + Utils.formatNum(cultResult.exp) + '经验');
      } else {
        showPopup('正在修炼中...');
      }
      Renderer.needsRedraw = true;
      break;

    case 'breakthrough':
      // 跳转突破确认界面(而非直接执行)
      Renderer.setScreen('breakthrough_confirm');
      break;

    case 'breakthrough_confirm':
      var btResult = Game.breakthrough();
      showPopup(btResult.msg);
      if (btResult.success) {
        Quest.checkRealm();
        Renderer.setScreen('cultivation');
      }
      Renderer.needsRedraw = true;
      break;

    case 'skill_allocate':
      Renderer.setScreen('skill_allocate');
      Renderer.needsRedraw = true;
      break;

    default:
      if (action.indexOf('skill_add_') === 0) {
        var parts = action.split('_');
        if (parts.length >= 4) {
          var stat = parts[2];
          var amt = parseInt(parts[3]) || 1;
          var r = Game.spendSkillPoint(stat, amt);
          if (r.success) {
            var sp = Game.player.skillPoints;
            showPopup('\u52a0\u70b9\u6210\u529f \u00d7' + amt + ' (' + sp + ' \u70b9\u5269\u4f59)');
          } else {
            showPopup(r.msg);
          }
          Renderer.needsRedraw = true;
        }
        break;
      }
      Renderer.setScreen('cultivation');
      break;

    case 'open_cell_info':
      if (Gathering.active) { showPopup('采集中无法切换'); break; }
      Renderer.selectedCellId = null;
      Renderer.setScreen('cell_info');
      break;

    case 'move':
      // 采集中移动需中断
      if (Gathering.active) {
        Gathering.interrupt();
        Gathering.cancel();
      }
      var moveResult = Game.moveTo(arg);
      if (moveResult.success) {
        Renderer.needsRedraw = true;
      } else {
        showPopup(moveResult.msg);
      }
      break;

    case 'tap_cell':
      // 点击地图格子:只选中显示浮层,不移动不切换界面
      // 实际移动统一由"前往此处"按钮触发
      Renderer.selectedCellId = arg;
      Renderer.needsRedraw = true;
      break;

    case 'zoom_map':
      Renderer.zoomMap(arg === 'in' ? 1 : -1);
      break;

    case 'zoom_center':
      Renderer.centerOnPlayer();
      Renderer.needsRedraw = true;
      break;

    case 'toggle_legend':
      Renderer.showLegend = !Renderer.showLegend;
      Renderer.needsRedraw = true;
      break;

    case 'move_to_cell':
      // 采集中移动需要先中断
      if (Gathering.active) {
        Gathering.interrupt();
        Gathering.cancel();
      }
      // 清除地块内容缓存,让新地块重新生成
      Renderer._cellContent = null;
      Renderer._lastCellId = null;
      var moveResult = Game.startMoveTo(arg);
      if (moveResult && moveResult.success) {
        Renderer.selectedCellId = null;
        // 如果已在目标格,不做额外处理;否则等待自动移动
        if (!moveResult.alreadyHere) {
          Renderer.needsRedraw = true;
        }
      } else if (moveResult && moveResult.msg) {
        showPopup(moveResult.msg);
      }
      break;

    case 'open_arena':
      // 演武场试炼:和宗门弟子对决
      (function() {
        var cell = Game.getCurrentCell();
        if (!cell || cell.type !== 'building') { showPopup('此处无法演武'); return; }
        // 根据宗门生成对手
        var sectId = cell.sect || Game.player.sect;
        var sect = Game.data.sects[sectId];
        var pLevel = Game.player.level || 1;
        // 用同等级段怪物模拟宗门弟子
        var candidates = Object.values(Game.data.monsters).filter(function(m) {
          return m.minLevel >= pLevel - 2 && m.minLevel <= pLevel + 2;
        });
        if (candidates.length === 0) {
          showPopup('暂无对手可挑战');
          return;
        }
        var chosen = candidates[Utils.randInt(0, candidates.length - 1)];
        Battle.start([chosen.id]);
        Battle.startAuto();
        var rounds = 0;
        while (Battle.inBattle && rounds < 50) {
          rounds++;
          Battle.playerAttack();
        }
        var result = Battle.result || 'win';
        Battle.inBattle = false;
        Battle.result = null;
        Game.save();
        if (result === 'win' || result === 'revive') {
          showPopup('演武胜利!获得修为提升');
          Game.player.exp += 20;
          Game.player.sectContribution = (Game.player.sectContribution || 0) + 5;
        } else if (result === 'lose') {
          showPopup('演武落败,继续努力');
        } else {
          showPopup('演武结束');
        }
        Renderer.setScreen('cell_info');
      })();
      break;

    case 'quick_battle':
      // 快速挑战:随机遭遇一只活着的怪,自动结算
      (function() {
        var cell = Game.getCurrentCell();
        if (!cell) { showPopup('无法战斗'); return; }

        // 用 getContent 取实际存活的怪物(含已击败状态过滤)
        var content = Spawner.getContent(cell.id);
        if (!content || !content.monsters || content.monsters.length === 0) {
          showPopup('此地无妖兽出没'); return;
        }

        // 随机选一只活着的怪
        var chosenIdx = Utils.randInt(0, content.monsters.length - 1);
        var chosen = content.monsters[chosenIdx];
        var mDef = Game.data.monsters[chosen.id];
        if (!mDef) { showPopup('妖兽数据异常'); return; }

        // 找到这只怪在原始 monsters 数组中的索引(用于标记已击败)
        var rawContent = Spawner.getCachedRaw(cell.id);
        var origIdx = -1;
        if (rawContent && rawContent.monsters) {
          for (var ri = 0; ri < rawContent.monsters.length; ri++) {
            var rm = rawContent.monsters[ri];
            if (rm.id === chosen.id && rm.level === chosen.level) {
              origIdx = ri;
              break;
            }
          }
        }

        // 开始战斗
        Battle.start([chosen.id], origIdx);

        // 自动结算(最多50轮防止死循环)
        var rounds = 0;
        while (Battle.inBattle && rounds < 50) {
          rounds++;
          var skillId = Battle.chooseBestSkill();
          Battle.playerAttack(skillId);
        }

        // 结算结果
        var result = Battle.result || 'win';
        var log = Battle.log;
        var killedEnemy = Battle.enemies[0];

        // 手动触发掉落/经验(因为没有走 endBattle)
        if ((result === 'win' || result === 'revive') && killedEnemy && killedEnemy.alive === false) {
          Battle.onEnemyDie(killedEnemy);
        }

        // 标记怪物已击败(整点刷新前不再出现)
        if (result === 'win' || result === 'revive') {
          Spawner.markMonsterDefeated(cell.id, origIdx);
          Quest.updateProgress('kill_monsters', 1);
        }

        Battle.inBattle = false;
        Battle.result = null;
        Battle.battleMonsterIdx = null;
        Game.save();

        // 刷新地块显示
        Renderer._cellContent = null;
        Renderer._lastCellId = null;

        // 显示结果
        if (result === 'win' || result === 'revive') {
          var summary = '';
          if (killedEnemy) {
            summary = '击杀' + killedEnemy.name + ',经验+' + killedEnemy.exp + ',灵石+' + killedEnemy.spirit;
          }
          showPopup('挑战胜利!' + summary);
        } else if (result === 'lose') {
          showPopup('挑战失败...被送回宗门');
        } else {
          showPopup('战斗结束');
        }
        Renderer.setScreen('cell_info');
      })();
      break;

    case 'quick_gather':
      (function() {
        var now = Utils.now();
        var cooldownEnd = Game.player.quickGatherCooldown || 0;
        if (now < cooldownEnd) {
          var remain = Math.ceil(cooldownEnd - now);
          showPopup('快速采集冷却中,' + remain + '秒后再试');
          return;
        }
        var content = Spawner.getContent(Game.player.position);
        if (!content) { showPopup('当前地块无可采集物品'); return; }
        var gc = 0;
        for (var hi = 0; hi < content.herbs.length; hi++) {
          var h = content.herbs[hi];
          var hCount = h.count || 1;
          Game.addItem(h.id, hCount);
          Spawner.markGathered(Game.player.position, h.id, hCount);
          gc += hCount;
        }
        for (var oi = 0; oi < content.ores.length; oi++) {
          var o = content.ores[oi];
          var oCount = o.count || 1;
          Game.addItem(o.id, oCount);
          Spawner.markOreGathered(Game.player.position, o.id, oCount);
          gc += oCount;
        }
        if (gc > 0) {
          Game.player.quickGatherCooldown = now + 900; // 15分钟
          Game.save();
          showPopup('快速采集完成,获得' + gc + '个物品');
          Renderer.setScreen('cell_info');
        } else {
          showPopup('当前地块没有可采集的物品');
        }
      })();
      break;

    case 'attack_monster':
      var monsterIdx = parseInt(arg);
      var mcell = Game.getCurrentCell();
      if (mcell) {
        var mcontent = Spawner.getContent(mcell.id);
        if (mcontent && mcontent.monsters[monsterIdx]) {
          Battle.start([mcontent.monsters[monsterIdx].id], monsterIdx);
          Battle.startAuto();
          Renderer.setScreen('battle');
        }
      }
      break;



    case 'deep_gather_herb':
      // 深度采集灵药(进度条模式)
      (function() {
        var result = Gathering.deepStart(Game.player.position, 'herb');
        if (result.success) {
          Quest.updateProgress('gather_items', 1); // 开始即计入
          Renderer.setScreen('gathering');
        } else {
          showPopup(result.msg || '无法采集');
        }
      })();
      break;

    case 'deep_gather_ore':
      // 深度采集灵矿(进度条模式)
      (function() {
        var result = Gathering.deepStart(Game.player.position, 'ore');
        if (result.success) {
          Quest.updateProgress('gather_items', 1);
          Renderer.setScreen('gathering');
        } else {
          showPopup(result.msg || '无法采集');
        }
      })();
      break;

    case 'cancel_gather':
      (function() {
        if (Gathering.active) {
          Gathering.interrupt();
        }
        Gathering.cancel();
        Renderer.selectedResource = null;
        Renderer.setScreen('cell_info');
      })();
      break;

    case 'confirm_gather_done':
      Gathering.confirmDone();
      Renderer.selectedResource = null;
      Renderer.setScreen('cell_info');
      break;

    case 'select_resource':
      // action格式: select_resource:herb:item_id 或 select_resource:ore:item_id
      // parts[0]=select_resource, parts[1]=herb/ore, parts[2]=item_id
      Renderer.selectedResource = { type: arg, id: arg2 };
      Renderer.needsRedraw = true;
      break;

    case 'start_gather':
      (function() {
        var sel = Renderer.selectedResource;
        if (!sel) { showPopup('请先选择资源'); return; }
        var cellId = Game.player.position;
        var result = Gathering.start(cellId, sel.id, sel.type, Renderer._cellContent);
        if (result.success) {
          Renderer.selectedResource = null;
          Renderer.setScreen('gathering');
        } else {
          showPopup(result.msg);
        }
      })();
      break;

    case 'teleport':
      var tpResult = Game.teleport(arg);
      if (tpResult.success) {
        showPopup(tpResult.msg);
        Renderer.setScreen('cell_info');
      } else {
        showPopup(tpResult.msg);
      }
      break;

    case 'inv_tab':
      Renderer._invTab = arg;
      Renderer.scrollY = 0;
      Renderer.setScreen('inventory');
      Renderer.needsRedraw = true;
      break;

    case 'use_item':
      var invIdx = parseInt(arg);
      var inv = Game.player.inventory[invIdx];
      var item = inv ? Game.data.items[inv.id] : null;
      // 装备类物品 → 显示对比界面
      if (item && (item.type === 'weapon' || item.type === 'body' || item.type === 'head' || item.type === 'acc' || item.type === 'shoes')) {
        Renderer._equipCompare = { invIdx: invIdx, item: item, invItem: inv };
        Renderer.setScreen('equip_compare');
      } else {
        // 消耗品直接使用
        var useResult = Game.useItem(invIdx);
        showPopup(useResult.msg);
      }
      Renderer.needsRedraw = true;
      break;

    case 'equip_confirm':
      var eqIdx = parseInt(arg);
      var eqResult = Game.useItem(eqIdx);
      showPopup(eqResult.msg);
      Renderer._equipCompare = null;
      Renderer.setScreen('inventory');
      Renderer.needsRedraw = true;
      break;

    case 'back_inventory':
      Renderer._equipCompare = null;
      Renderer.setScreen('inventory');
      Renderer.needsRedraw = true;
      break;

    case 'use_skill':
      // 技能使用(arg为技能ID)
      (function() {
        var sk = Game.player.skills;
        if (!sk || !sk[arg]) { showPopup('未学习此技能'); return; }
        var skDef = Game.data.skills[arg];
        if (!skDef) { showPopup('技能数据异常'); return; }
        // 简单效果:消耗灵力,回复生命或增加属性
        if (skDef.type === 'heal') {
          var heal = Math.floor((skDef.power || 10) * (1 + Game.player.level * 0.1));
          Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + heal);
          Game.player.mp = Math.max(0, Game.player.mp - (skDef.mpCost || 5));
          showPopup('使用' + skDef.name + ',恢复' + heal + '点生命');
        } else if (skDef.type === 'buff') {
          Game.player.buffs = Game.player.buffs || {};
          Game.player.buffs[arg] = { power: skDef.power || 5, duration: skDef.duration || 3 };
          Game.player.mp = Math.max(0, Game.player.mp - (skDef.mpCost || 5));
          showPopup('使用' + skDef.name + ',增益生效');
        } else {
          showPopup('使用' + skDef.name);
        }
        Game.save();
        Renderer.needsRedraw = true;
      })();
      break;

    case 'add_stat':
      // 属性加点(兼容旧 action,统一走 skillPoints)
      (function() {
        var stat = arg;
        var r = Game.spendSkillPoint(stat, 1);
        if (r.success) {
          var sp = Game.player.skillPoints;
          showPopup('加点成功 +1 (' + sp + ' 点剩余)');
        } else {
          showPopup(r.msg);
        }
        Game.save();
        Renderer.needsRedraw = true;
      })();
      break;

    case 'equip_item':
      var eqResult = Game.equipItem(parseInt(arg));
      if (eqResult) {
        showPopup('装备成功');
      } else {
        showPopup('无法装备');
      }
      Renderer.needsRedraw = true;
      break;

    case 'battle_skill':
      Battle.playerAttack(arg);
      Renderer.needsRedraw = true;
      // 检查战斗是否结束
      if (Battle.result) {
        if (Battle.result === 'win') {
          Quest.updateProgress('kill_monsters', 1);
        }
      }
      break;

    case 'battle_flee':
      Battle.flee();
      Renderer.needsRedraw = true;
      break;

    case 'toggle_auto_battle':
      if (Battle.autoBattle) {
        Battle.stopAuto();
      } else {
        Battle.startAuto();
      }
      Renderer.needsRedraw = true;
      break;

    case 'toggle_battle_speed':
      Battle.battleSpeed = Battle.battleSpeed === 1 ? 2 : 1;
      Renderer.needsRedraw = true;
      break;

    case 'battle_end':
      var state = Battle.getState();
      if (state && state.result === 'win') {
        Spawner.markMonsterDefeated(Game.player.position, Battle.battleMonsterIdx);
        Battle.battleMonsterIdx = null;
      }
      Battle.endBattle(state && state.result);
      Renderer.setScreen('cell_info');
      break;

    case 'craft_tab':
      Renderer.craftTab = arg;
      Renderer.needsRedraw = true;
      break;

    case 'craft':
      var craftResult = Crafting.craft(arg);
      showPopup(craftResult.msg);
      if (craftResult.success) {
        var recipe = Game.data.recipes[arg];
        if (recipe) {
          if (recipe.type === 'alchemy') Quest.updateProgress('craft_success', 1);
          if (recipe.type === 'forge') Quest.updateProgress('forge_items', 1);
          Quest.updateProgress('craft_items', 1);
        }
      }
      Renderer.needsRedraw = true;
      break;

    case 'buy':
      var price = parseInt(arg2);
      if (Game.player.spiritStones >= price) {
        Game.player.spiritStones -= price;
        Game.addItem(arg, 1);
        Game.save();
        var itemName = Game.data.items[arg] ? Game.data.items[arg].name : arg;
        showPopup('购买了' + itemName);
      } else {
        showPopup('灵石不足');
      }
      Renderer.needsRedraw = true;
      break;

    case 'inv_item_menu': {
      // 显示物品操作菜单
      var invIdx = parseInt(arg);
      var inv = Game.player.inventory[invIdx];
      if (!inv) break;
      var item = Game.data.items[inv.id];
      if (!item) break;
      Renderer.showInvActionMenu(invIdx, item, inv);
      break;
    }

    case 'inv_item_use': {
      var useIdx = parseInt(arg);
      var useResult = Game.useItem(useIdx);
      showPopup(useResult.msg || (useResult.success ? '使用成功' : '无法使用'));
      Renderer.dismissInvActionMenu();
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_item_equip': {
      var eqIdx = parseInt(arg);
      var eqResult = Game.equipItem(eqIdx);
      showPopup(eqResult ? '装备成功' : '无法装备');
      Renderer.dismissInvActionMenu();
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_item_sell': {
      var sellIdx = parseInt(arg);
      var sellInv = Game.player.inventory[sellIdx];
      if (!sellInv) break;
      var sellItem = Game.data.items[sellInv.id];
      if (!sellItem) break;
      // 弹出数量选择弹窗
      Renderer.dismissInvActionMenu();
      Renderer.openSellQtyMenu(sellIdx, sellItem, sellInv);
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_sell_qty': {
      var m = Renderer._sellQtyMenu;
      if (!m) break;
      if (arg === 'max') {
        m.qty = m.inv.count;
      } else {
        var delta = parseInt(arg);
        m.qty = Math.max(1, Math.min(m.inv.count, m.qty + delta));
      }
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_sell_slider': {
      var m2 = Renderer._sellQtyMenu;
      if (!m2) break;
      var touchX = parseInt(arg);
      var boxW = SCREEN_W - 60, boxX = 30;
      var sliderX = boxX + 20, sliderW = boxW - 40;
      var ratio = Math.max(0, Math.min(1, (touchX - sliderX) / sliderW));
      m2.qty = Math.max(1, Math.round(ratio * m2.inv.count));
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_sell_confirm': {
      var m3 = Renderer._sellQtyMenu;
      if (!m3) break;
      var confirmItem = m3.item;
      var confirmQty = m3.qty;
      var confirmPrice = confirmItem.sellPrice || 1;
      var confirmTotal = confirmPrice * confirmQty;
      Game.player.spiritStones += confirmTotal;
      Game.removeItem(m3.inv.id, confirmQty);
      Renderer.dismissSellQtyMenu();
      Renderer.dismissInvActionMenu();
      showPopup('出售 ' + confirmQty + '个' + confirmItem.name + '，+' + confirmTotal + '灵石');
      Game.save();
      Renderer.needsRedraw = true;
      break;
    }

    case 'inv_sell_cancel':
      Renderer.dismissSellQtyMenu();
      Renderer.needsRedraw = true;
      break;

    case 'inv_item_cancel':
      Renderer.dismissInvActionMenu();
      Renderer.needsRedraw = true;
      break;

    case 'unequip_from_profile': {
      var unequipSlot = arg; // weapon/body/head/acc/shoes
      var unequipResult = Game.unequipItem(unequipSlot);
      showPopup(unequipResult ? '已卸下' : '卸下失败');
      Renderer.needsRedraw = true;
      break;
    }

    case 'gather_cancel':
      Gathering.cancel();
      Renderer.setScreen('cell_info');
      break;

    case 'accept_quest':
      Quest.accept(arg);
      showPopup('接取任务');
      Renderer.needsRedraw = true;
      break;

    case 'event_choice': {
      // arg = choice index
      var idx = parseInt(arg);
      var ev = Renderer.getActiveEvent && Renderer.getActiveEvent() || null;
      if (!ev) break;
      if (ev.type === 'wanderer') {
        if (idx === 0) {
          // 切磋:触发一场战斗(用当前格子的一只怪模拟修士)
          var cell = Game.getCurrentCell();
          var content = Spawner.getContent(cell ? cell.id : Game.player.position);
          var monsterId = null;
          if (content && content.monsters && content.monsters.length > 0) {
            // 用当前格第一只怪模拟,等级+1模拟修士强度
            monsterId = content.monsters[0].id;
          } else {
            // fallback:用等级相近的随机怪物
            var fallbackTable = (cell && cell.biome) ? cell.biome + '_lv' + Math.min(cell.level, 5) : 'plain_lv1';
            var ft = Game.data.spawnTables[fallbackTable] || Game.data.spawnTables['plain_lv1'];
            if (ft && ft.monsters && ft.monsters.length > 0) {
              monsterId = ft.monsters[Utils.randInt(0, ft.monsters.length - 1)].id;
            }
          }
          if (monsterId) {
            Battle.start([monsterId]);
            Renderer.setScreen('battle');
            showPopup('与云游修士切磋!');
          } else {
            showPopup('四周一片寂静...');
          }
        } else {
          showPopup('你婉拒了修士的邀请');
        }
      } else if (ev.type === 'ruin') {
        if (idx === 0) {
          // 进入古修洞府:采集当前格所有资源并给一个掉落
          showPopup('你进入了古修洞府,获得了一些材料!');
          var cell2 = Game.getCurrentCell();
          if (cell2) {
            var c2 = Spawner.getContent(cell2.id);
            if (c2) {
              if (c2.herbs.length > 0) { Game.addItem(c2.herbs[0].id, 3); }
              if (c2.ores.length > 0) { Game.addItem(c2.ores[0].id, 2); }
              Game.player.spiritStones += Utils.randInt(50, 200);
            }
          }
        } else {
          showPopup('你决定不冒险');
        }
      }
      // 关闭事件弹窗
      Renderer.dismissEvent();
      break;
    }

    case 'tutorial_next':
      var total = Renderer.TUTORIAL_STEPS.length;
      if (Renderer.tutorialStep < total - 1) {
        Renderer.tutorialStep++;
      } else {
        Renderer.showTutorial = false;
        Game.player.tutorialDone = true;
        Game.save();
      }
      Renderer.needsRedraw = true;
      break;
  }
}

// 微信小游戏入口
module.exports = {
  onLaunch: function() {
    canvas = wx.createCanvas();
    var info = wx.getSystemInfoSync();
    SCREEN_W = info.windowWidth;
    SCREEN_H = info.windowHeight;
    Renderer.init(canvas);

    // Pre-load title background image
    var bgImg = wx.createImage();
    bgImg.src = 'title_bg.png';
    bgImg.onload = function() { Renderer.titleBg = bgImg; };

    Renderer.setScreen('title');

    // 注册触摸事件
    wx.onTouchStart(onTouchStart);
    wx.onTouchMove(onTouchMove);
    wx.onTouchEnd(onTouchEnd);

    // 主循环(30fps)
    setInterval(loop, 33);

    console.log('山海界 启动成功');
  }
};
