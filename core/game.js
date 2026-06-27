// game.js - 核心游戏状态管理
var Storage = require('./storage');
var Utils = require('../utils/utils');

// 数据缓存
var Data = {
  map: null,
  items: null,
  monsters: null,
  realms: null,
  skills: null,
  sects: null,
  recipes: null,
  shops: null,
  spawnTables: null
};

// 加载所有JSON数据（微信小游戏不支持require JSON，使用.js包装模块）
function loadData() {
  Data.map = require('../data/map');
  Data.items = require('../data/items');
  Data.monsters = require('../data/monsters');
  Data.realms = require('../data/realms');
  Data.skills = require('../data/skills');
  Data.sects = require('../data/sects');
  Data.recipes = require('../data/recipes');
  Data.shops = require('../data/shops');
  Data.spawnTables = require('../data/spawn_tables');
}

loadData();

var Game = {
  player: null,
  state: 'title', // title, map, battle, gathering, crafting, shop, menu
  screen: null,   // current screen renderer
  lastSave: 0,
  callbacks: {},

  // 初始化新游戏
  newGame: function(sectId, name) {
    var sect = Data.sects[sectId];
    var realm = Data.realms['qi_refining_1'];

    this.player = {
      name: name || '无名修士',
      sect: sectId,
      realm: 'qi_refining_1',
      realmOrder: 1,
      level: 1,
      exp: 0,
      cultivationExp: 0,
      position: 'central_plaza',
      hp: realm.hpBase,
      maxHp: realm.hpBase,
      mp: realm.mpBase,
      maxMp: realm.mpBase,
      atk: realm.atkBase,
      def: realm.defBase,
      spirit: realm.spiritBase,
      spd: 10,
      crit: 5,
      allDmg: 0,
      critDmg: 1.5,
      spiritStones: 100,
      gold: 0,
      inventory: [],
      equipment: { weapon: null, body: null, head: null, acc: null, shoes: null },
      skills: sect.startSkills.slice(),
      skillPoints: 0,
      recipes: sect.startRecipes.slice(),
      sectContribution: 0,
      buffs: [],
      lastOnline: Utils.now(),
      lastCultivate: Utils.now(),
      stats: {
        monstersKilled: 0,
        itemsGathered: 0,
        pillsCrafted: 0,
        itemsForged: 0,
        deaths: 0,
        playTime: 0
      }
    };

    // 给新手物品
    this.addItem('wood_sword', 1, 0);
    this.addItem('cloth_robe', 1, 0);
    this.addItem('heal_powder', 5);
    this.addItem('spirit_grass', 5);

    // 自动装备初始装备
    this.equipItem(0); // wood_sword
    this.equipItem(0); // cloth_robe (索引前移)

    this.state = 'map';
    this.save();
  },

  // 加载存档
  loadGame: function() {
    var data = Storage.load();
    if (!data) return false;
    this.player = data.player;
    // 兼容旧档：确保 lastOnline 存在
    if (!this.player.lastOnline) this.player.lastOnline = Utils.now();
    this.state = 'map';

    // 离线修炼收益
    this.calculateOfflineCultivation();
    // 重算装备/宗门加成（兼容存档版本变更）
    this.recalcStats();
    return true;
  },

  // 保存
  save: function() {
    if (!this.player) return;
    this.player.lastOnline = Utils.now();
    Storage.save({ player: this.player, version: 1, savedAt: Utils.now() });
    this.lastSave = Utils.now();
  },

  // 离线修炼
  calculateOfflineCultivation: function() {
    if (!this.player) return;
    var now = Utils.now();
    var offline = now - this.player.lastOnline;
    if (offline < 60) return; // 不足1分钟不计

    // 最多8小时离线修炼
    var maxOffline = 8 * 3600;
    if (offline > maxOffline) offline = maxOffline;

    var realm = Data.realms[this.player.realm];
    if (!realm) return;

    var sect = Data.sects[this.player.sect];
    var cultBonus = sect ? sect.bonus.value : 1;
    if (sect && sect.bonus.type === 'cultivation') cultBonus = sect.bonus.value;
    else cultBonus = 1;

    var rate = realm.cultivateSpeed * cultBonus;
    var gained = Math.floor(offline * rate * 0.5); // 离线50%效率

    this.player.cultivationExp += gained;

    return { time: offline, exp: gained };
  },

  // 修炼(在线)
  cultivate: function() {
    if (!this.player) return null;
    var now = Utils.now();
    var elapsed = now - this.player.lastCultivate;
    if (elapsed < 1) return null;

    var realm = Data.realms[this.player.realm];
    if (!realm) return null;

    var sect = Data.sects[this.player.sect];
    var cultBonus = (sect && sect.bonus.type === 'cultivation') ? sect.bonus.value : 1;

    var rate = realm.cultivateSpeed * cultBonus;
    var gained = Math.floor(elapsed * rate);

    this.player.cultivationExp += gained;
    this.player.lastCultivate = now;

    // 检查是否可以突破
    this.checkBreakthrough();

    return { exp: gained };
  },

  // 检查突破
  checkBreakthrough: function() {
    if (!this.player) return false;
    var realm = Data.realms[this.player.realm];
    if (!realm || !realm.expNeeded) return false;

    if (this.player.cultivationExp >= realm.expNeeded) {
      return true;
    }
    return false;
  },

  // 突破
  breakthrough: function() {
    if (!this.player) return { success: false, msg: '无存档' };
    var realm = Data.realms[this.player.realm];
    if (!realm) return { success: false, msg: '境界错误' };

    // 检查经验
    if (this.player.cultivationExp < (realm.expNeeded || 0)) {
      return { success: false, msg: '修炼经验不足' };
    }

    // 检查突破丹药
    var breakItem = realm.breakthroughItem;
    var breakRate = realm.breakthroughRate || 1;

    if (breakItem) {
      var itemIdx = this.findItem(breakItem);
      if (itemIdx === -1) {
        return { success: false, msg: '需要' + (Data.items[breakItem] ? Data.items[breakItem].name : breakItem) };
      }
      // 消耗丹药
      this.removeItem(breakItem, 1);
    }

    // 判定突破
    if (Math.random() <= breakRate) {
      // 找下一境界
      var nextOrder = realm.order + 1;
      var nextRealm = null;
      for (var key in Data.realms) {
        if (Data.realms[key].order === nextOrder) {
          nextRealm = Data.realms[key];
          break;
        }
      }

      if (nextRealm) {
        this.player.realm = nextRealm.id;
        this.player.realmOrder = nextRealm.order;
        this.player.exp = 0;
        this.player.cultivationExp = 0;

        // 更新属性
        this.player.maxHp = nextRealm.hpBase;
        this.player.maxMp = nextRealm.mpBase;
        this.player.atk = nextRealm.atkBase;
        this.player.def = nextRealm.defBase;
        this.player.spirit = nextRealm.spiritBase;
        this.player.hp = this.player.maxHp;
        this.player.mp = this.player.maxMp;

        this.recalcStats();
        this.player.skillPoints += 1;

        return { success: true, msg: '突破成功!进入' + nextRealm.name };
      }
      return { success: false, msg: '已达最高境界' };
    } else {
      this.player.exp = Math.floor(this.player.exp * 0.7);
      return { success: false, msg: '突破失败,经验损失30%' };
    }
  },

  // 重算装备加成
  recalcStats: function() {
    if (!this.player) return;
    var realm = Data.realms[this.player.realm];
    if (!realm) return;

    var baseAtk = realm.atkBase + (this.player.skillBonus ? this.player.skillBonus.atk : 0);
    var baseDef = realm.defBase + (this.player.skillBonus ? this.player.skillBonus.def : 0);
    var baseHp = realm.hpBase + (this.player.skillBonus ? this.player.skillBonus.hp : 0) * 10;
    var baseMp = realm.mpBase + (this.player.skillBonus ? this.player.skillBonus.mp : 0) * 5;
    var baseCrit = (this.player.skillBonus ? this.player.skillBonus.crit : 0);
    var baseSpd = (this.player.skillBonus ? this.player.skillBonus.spd : 0);

    // 装备加成
    var eq = this.player.equipment;
    var bonusAtk = 0, bonusDef = 0, bonusHp = 0, bonusMp = 0, bonusCrit = 0, bonusSpd = 0, bonusAllDmg = 0;

    for (var slot in eq) {
      if (eq[slot]) {
        var item = Data.items[eq[slot]];
        var q = this.getEquippedQuality(slot);
        var mult = this.qualityMultiplier(q);
        if (item && item.stats) {
          if (item.stats.atk) bonusAtk += Math.floor(item.stats.atk * mult);
          if (item.stats.def) bonusDef += Math.floor(item.stats.def * mult);
          if (item.stats.hp) bonusHp += Math.floor(item.stats.hp * mult);
          if (item.stats.mp) bonusMp += Math.floor(item.stats.mp * mult);
          if (item.stats.crit) bonusCrit += Math.floor(item.stats.crit * mult);
          if (item.stats.spd) bonusSpd += Math.floor(item.stats.spd * mult);
          if (item.stats.allDmg) bonusAllDmg += Math.floor(item.stats.allDmg * mult);
        }
      }
    }

    // 宗门加成
    var sect = Data.sects[this.player.sect];
    if (sect) {
      if (sect.bonus.type === 'attack') baseAtk = Math.floor(baseAtk * sect.bonus.value);
      if (sect.bonus.type === 'defense') baseDef = Math.floor(baseDef * sect.bonus.value);
    }

    this.player.atk = baseAtk + bonusAtk;
    this.player.def = baseDef + bonusDef;
    this.player.maxHp = baseHp + bonusHp;
    this.player.maxMp = baseMp + bonusMp;
    this.player.crit = 5 + bonusCrit + baseCrit;
    this.player.spd = 10 + bonusSpd + baseSpd;
    this.player.allDmg = bonusAllDmg;

    // 限制当前HP/MP
    if (this.player.hp > this.player.maxHp) this.player.hp = this.player.maxHp;
    if (this.player.mp > this.player.maxMp) this.player.mp = this.player.maxMp;
  },

  // 获取已装备物品的品质
  getEquippedQuality: function(slot) {
    var q = this.player.equipment[slot + '_quality'];
    if (q !== undefined) return q;
    return 1;
  },

  // 物品系统
  addItem: function(itemId, count, quality) {
    count = count || 1;
    var item = Data.items[itemId];
    if (!item) return false;

    var stack = item.stack || 1;

    // 装备类物品强制 stack=1 且独立存储
    if (item.type === 'weapon' || item.type === 'body' || item.type === 'head' || item.type === 'acc' || item.type === 'shoes') {
      stack = 1;
      for (var i = 0; i < count; i++) {
        var q = quality;
        if (q === undefined) q = this.rollQuality(item);
        this.player.inventory.push({ id: itemId, count: 1, quality: q });
      }
      return true;
    }

    // 尝试堆叠
    if (stack > 1) {
      for (var i = 0; i < this.player.inventory.length; i++) {
        var inv = this.player.inventory[i];
        if (inv.id === itemId && inv.count < stack) {
          var canAdd = Math.min(count, stack - inv.count);
          inv.count += canAdd;
          count -= canAdd;
          if (count <= 0) return true;
        }
      }
    }

    // 新槽位
    while (count > 0) {
      var add = Math.min(count, stack);
      this.player.inventory.push({ id: itemId, count: add });
      count -= add;
    }
    return true;
  },

  // 装备品质随机
  rollQuality: function(item) {
    var rarity = item.rarity || 1;
    var roll = Math.random();
    // 基础装备更容易获得低品质，高级装备更容易获得高品质
    var chances = [0.40, 0.35, 0.18, 0.05, 0.018, 0.002]; // 劣质/普通/优秀/稀有/史诗/传说
    if (rarity >= 4) {
      chances = [0.10, 0.25, 0.35, 0.20, 0.08, 0.02];
    } else if (rarity >= 3) {
      chances = [0.20, 0.30, 0.30, 0.14, 0.05, 0.01];
    } else if (rarity >= 2) {
      chances = [0.30, 0.35, 0.24, 0.08, 0.025, 0.005];
    }
    var acc = 0;
    for (var i = 0; i < chances.length; i++) {
      acc += chances[i];
      if (roll < acc) return i;
    }
    return 1;
  },

  // 品质倍率
  qualityMultiplier: function(quality) {
    var mults = [0.8, 1.0, 1.2, 1.5, 2.0, 3.0];
    return mults[quality] || 1.0;
  },

  removeItem: function(itemId, count) {
    count = count || 1;
    var removed = 0;
    var inv = this.player.inventory;
    for (var i = inv.length - 1; i >= 0; i--) {
      if (inv[i].id === itemId) {
        var canRemove = Math.min(count - removed, inv[i].count);
        inv[i].count -= canRemove;
        removed += canRemove;
        if (inv[i].count <= 0) inv.splice(i, 1);
        if (removed >= count) return true;
      }
    }
    return removed >= count;
  },

  findItem: function(itemId) {
    for (var i = 0; i < this.player.inventory.length; i++) {
      if (this.player.inventory[i].id === itemId) return i;
    }
    return -1;
  },

  itemCount: function(itemId) {
    var count = 0;
    for (var i = 0; i < this.player.inventory.length; i++) {
      if (this.player.inventory[i].id === itemId) count += this.player.inventory[i].count;
    }
    return count;
  },

  equipItem: function(invIdx) {
    var inv = this.player.inventory[invIdx];
    if (!inv) return false;
    var item = Data.items[inv.id];
    if (!item || !item.type) return false;

    var slot = null;
    if (item.type === 'weapon') slot = 'weapon';
    else if (item.type === 'body') slot = 'body';
    else if (item.type === 'head') slot = 'head';
    else if (item.type === 'acc') slot = 'acc';
    else if (item.type === 'shoes') slot = 'shoes';
    else return false;

    // 交换装备
    var old = this.player.equipment[slot];
    var oldQuality = this.player.equipment[slot + '_quality'] || 1;
    var quality = inv.quality !== undefined ? inv.quality : this.rollQuality(item);

    this.player.equipment[slot] = inv.id;
    this.player.equipment[slot + '_quality'] = quality;

    // 从背包移除
    inv.count--;
    if (inv.count <= 0) this.player.inventory.splice(invIdx, 1);

    // 旧装备放回背包，保留品质
    if (old) this.addItem(old, 1, oldQuality);

    this.recalcStats();
    return true;
  },

  unequipItem: function(slot) {
    var eqId = this.player.equipment[slot];
    if (!eqId) return false;
    var q = this.player.equipment[slot + '_quality'] || 1;
    this.addItem(eqId, 1, q);
    this.player.equipment[slot] = null;
    this.player.equipment[slot + '_quality'] = undefined;
    this.recalcStats();
    return true;
  },

  useItem: function(invIdx) {
    var inv = this.player.inventory[invIdx];
    if (!inv) return { success: false, msg: '物品不存在' };
    var item = Data.items[inv.id];
    if (!item) return { success: false, msg: '物品数据错误' };

    if (item.type === 'pill') {
      var effect = item.effect;
      if (!effect) return { success: false, msg: '无效果' };

      if (effect.type === 'heal_hp') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + effect.value);
      } else if (effect.type === 'heal_mp') {
        this.player.mp = Math.min(this.player.maxMp, this.player.mp + effect.value);
      } else if (effect.type === 'cure_poison') {
        this.player.buffs = this.player.buffs.filter(function(b) { return b.type !== 'poison'; });
      } else if (effect.type === 'cultivation_buff') {
        this.player.buffs.push({
          type: 'cultivation',
          value: effect.value,
          expire: Utils.now() + effect.duration
        });
      } else if (effect.type === 'buff_atk') {
        this.player.buffs.push({
          type: 'atk',
          value: effect.value,
          battles: effect.duration
        });
      } else if (effect.type === 'buff_def') {
        this.player.buffs.push({
          type: 'def',
          value: effect.value,
          battles: effect.duration
        });
      } else if (effect.type === 'breakthrough') {
        return { success: false, msg: '突破丹药在突破界面使用' };
      } else if (effect.type === 'revive') {
        if (this.player.hp > 0) return { success: false, msg: '未死亡' };
        this.player.hp = Math.floor(this.player.maxHp * effect.value);
      } else if (effect.type === 'auto_revive') {
        return { success: false, msg: '被动效果，死亡时自动触发' };
      } else if (effect.type === 'reset_stats') {
        this.player.skillPoints += 5;
      } else {
        return { success: false, msg: '未知效果' };
      }

      this.removeItem(inv.id, 1);
      return { success: true, msg: '使用了' + item.name };
    }
    return { success: false, msg: '该物品无法使用' };
  },

  // 分配技能点
  spendSkillPoint: function(stat, points) {
    if (!this.player) return { success: false, msg: "无存档" };
    points = points || 1;
    if (this.player.skillPoints < points) {
      return { success: false, msg: "技能点不足" };
    }
    var valid = ["atk", "def", "hp", "mp", "crit", "spd"];
    if (valid.indexOf(stat) === -1) {
      return { success: false, msg: "无效属性" };
    }
    this.player.skillPoints -= points;
    if (!this.player.skillBonus) this.player.skillBonus = { atk: 0, def: 0, hp: 0, mp: 0, crit: 0, spd: 0 };
    this.player.skillBonus[stat] += points;
    this.recalcStats();
    return { success: true, msg: "加点成功" };
  },

  // BFS 寻路：返回从 startId 到 targetId 的最短路径（含两端），不可达返回 null
  findPath: function(startId, targetId) {
    if (startId === targetId) return [startId];
    var visited = {};
    var parent = {};
    var queue = [startId];
    visited[startId] = true;
    parent[startId] = null;
    while (queue.length > 0) {
      var cur = queue.shift();
      var cell = Data.map.cells[cur];
      if (!cell) continue;
      for (var i = 0; i < cell.connections.length; i++) {
        var nb = cell.connections[i];
        if (!visited[nb]) {
          visited[nb] = true;
          parent[nb] = cur;
          if (nb === targetId) {
            var path = [];
            var node = targetId;
            while (node !== null) {
              path.unshift(node);
              node = parent[node];
            }
            return path;
          }
          queue.push(nb);
        }
      }
    }
    return null;
  },

  // 检查目标地块是否可达
  isReachable: function(cellId) {
    if (!this.player) return false;
    return this.findPath(this.player.position, cellId) !== null;
  },

  // 移动（支持任意可达地块，自动寻路）
  // 移动状态（供渲染器读取）
  moving: null,  // { path: [...], index: 0, startTime: t, speed: ms/格 }

  // 启动自动移动（返回路径但不立即改变位置）
  startMoveTo: function(cellId) {
    if (!this.player) return { success: false, msg: '无存档' };
    var targetCell = Data.map.cells[cellId];
    if (!targetCell) return { success: false, msg: '目标不存在' };

    var path = this.findPath(this.player.position, cellId);
    if (!path) return { success: false, msg: '无法到达' };

    // 检查等级
    if (targetCell.type === 'wild' && targetCell.level > this.player.realmOrder + 2) {
      return { success: false, msg: '前方太危险了' };
    }

    // 如果路径长度为1（已在目标格），直接返回成功
    if (path.length <= 1) {
      return { success: true, alreadyHere: true };
    }

    // 启动移动状态
    this.moving = {
      path: path,
      index: 0,
      startTime: Date.now(),
      speed: 300  // 300ms 每格
    };
    return { success: true, moving: true };
  },

  // 每帧调用：推进移动，返回 { moved: true/false, arrived: true/false, cell: ... }
  tickMove: function() {
    if (!this.moving || !this.player) return null;

    var m = this.moving;
    var elapsed = Date.now() - m.startTime;
    var targetIndex = Math.floor(elapsed / m.speed);

    if (targetIndex >= m.path.length - 1) {
      // 到达终点
      var finalCellId = m.path[m.path.length - 1];
      this.player.position = finalCellId;
      var arrivedCell = Data.map.cells[finalCellId];
      this.moving = null;
      return { moved: true, arrived: true, cell: arrivedCell };
    }

    // 还在移动中
    if (targetIndex > m.index) {
      // 更新玩家位置到路径上的格子
      m.index = targetIndex;
      this.player.position = m.path[targetIndex];
      return { moved: true, arrived: false };
    }

    return { moved: false, arrived: false };
  },

  // 旧方法保留（直接瞬移）
  moveTo: function(cellId) {
    if (!this.player) return { success: false, msg: '无存档' };
    var targetCell = Data.map.cells[cellId];
    if (!targetCell) return { success: false, msg: '目标不存在' };

    var path = this.findPath(this.player.position, cellId);
    if (!path) return { success: false, msg: '无法到达' };

    if (targetCell.type === 'wild' && targetCell.level > this.player.realmOrder + 2) {
      return { success: false, msg: '前方太危险了' };
    }

    this.player.position = cellId;
    return { success: true, cell: targetCell, path: path };
  },

  teleport: function(cellId) {
    if (!this.player) return { success: false, msg: '无存档' };
    var cost = 50;
    if (this.player.spiritStones < cost) {
      return { success: false, msg: '灵石不足(需' + cost + ')' };
    }
    var target = Data.map.cells[cellId];
    if (!target || !target.teleport) {
      return { success: false, msg: '无法传送到此处' };
    }
    this.player.spiritStones -= cost;
    this.player.position = cellId;
    return { success: true, msg: '传送到' + target.name };
  },

  // 获取当前可移动列表
  getAvailableMoves: function() {
    if (!this.player) return [];
    var cell = Data.map.cells[this.player.position];
    if (!cell) return [];
    return cell.connections;
  },

  // 获取当前格子
  getCurrentCell: function() {
    if (!this.player) return null;
    return Data.map.cells[this.player.position];
  },

  // 获取玩家显示状态
  getPlayerDisplay: function() {
    if (!this.player) return '';
    var realm = Data.realms[this.player.realm];
    var sect = Data.sects[this.player.sect];
    var p = this.player;
    return {
      name: p.name,
      sect: sect ? sect.name : '',
      sectIcon: sect ? sect.icon : '',
      realm: realm ? realm.name : '',
      level: p.level,
      hp: p.hp,
      maxHp: p.maxHp,
      mp: p.mp,
      maxMp: p.maxMp,
      atk: p.atk,
      def: p.def,
      spirit: p.spirit,
      spd: p.spd,
      crit: p.crit,
      exp: p.exp,
      expNeeded: realm ? realm.expNeeded : 0,
      spiritStones: p.spiritStones,
      gold: p.gold,
      skillPoints: p.skillPoints
    };
  },

  // 注册回调
  on: function(event, fn) {
    if (!this.callbacks[event]) this.callbacks[event] = [];
    this.callbacks[event].push(fn);
  },

  emit: function(event, data) {
    var fns = this.callbacks[event];
    if (fns) {
      for (var i = 0; i < fns.length; i++) fns[i](data);
    }
  }
};

// 导出数据和游戏对象
Game.data = Data;

module.exports = Game;
