// spawner.js - 格子内容生成（整点刷新版）
var Game = require('./game');
var Utils = require('../utils/utils');

// 群系 → 五行属性映射
var BIOME_ELEMENT = {
  forest: 'wood',
  mountain: 'metal',
  metal: 'metal',
  desert: 'fire',
  ice: 'water',
  swamp: 'earth',
  spring: 'water',
  plain: ''
};

function tableElement(tableKey) {
  var biome = tableKey.split('_lv')[0];
  return BIOME_ELEMENT[biome] || '';
}

var Spawner = {
  cache: {},

  // 获取缓存内容（检查整点刷新）
  getCached: function(cellId) {
    var c = this.cache[cellId];
    if (!c) return null;
    var currentBucket = Utils.getHourBucket();
    if (c.hourBucket !== currentBucket) {
      delete this.cache[cellId];
      return null;
    }
    return c;
  },

  // 生成格子内容（整点刷新）
  generate: function(cellId) {
    var cached = this.getCached(cellId);
    if (cached) return cached;

    var D = Game.data;
    var cell = D.map.cells[cellId];
    if (!cell || cell.type !== 'wild') return null;

    var tableKey = cell.biome + '_lv' + cell.level;
    var spawnTable = D.spawnTables[tableKey] || D.spawnTables['plain_lv1'];
    if (!spawnTable) return null;

    var content = {
      monsters: [],
      herbs: [],
      ores: [],
      hourBucket: Utils.getHourBucket(),
      gatheredHerbs: {},  // { herbId: countGathered }
      gatheredOres: {},  // { oreId: countGathered }
      defeatedMonsters: {}   // { monsterIdx: true } — 被击败的怪物索引
    };

    // 生成怪物
    var monCount = Utils.randInt(spawnTable.monsterCount ? spawnTable.monsterCount[0] : 1,
                                  spawnTable.monsterCount ? spawnTable.monsterCount[1] : 3);
    for (var i = 0; i < monCount; i++) {
      if (spawnTable.monsters && spawnTable.monsters.length > 0) {
        var mEntry = Utils.weightedChoice(spawnTable.monsters);
        var mDef = D.monsters[mEntry.id];
        if (mDef) {
          var mLevel = Utils.randInt(mEntry.minLevel || mDef.minLevel || 1, mEntry.maxLevel || mDef.maxLevel || 5);
          var elem = tableElement(tableKey);
          content.monsters.push({
            id: mEntry.id,
            name: mDef.name,
            level: mLevel,
            element: elem,
            color: mEntry.color || 'green',
            hp: Math.floor(mDef.hp * (1 + (mLevel - 1) * 0.15)),
            atk: Math.floor(mDef.atk * (1 + (mLevel - 1) * 0.12)),
            def: Math.floor(mDef.def * (1 + (mLevel - 1) * 0.10)),
            spd: mDef.spd,
            alive: true
          });
        }
      }
    }

    // 生成草药
    var herbCount = Utils.randInt(spawnTable.herbCount ? spawnTable.herbCount[0] : 2,
                                   spawnTable.herbCount ? spawnTable.herbCount[1] : 5);
    for (var i = 0; i < herbCount; i++) {
      if (spawnTable.herbs && spawnTable.herbs.length > 0) {
        var hEntry = Utils.weightedChoice(spawnTable.herbs);
        var hDef = D.items[hEntry.id];
        if (hDef) {
          var found = false;
          for (var j = 0; j < content.herbs.length; j++) {
            if (content.herbs[j].id === hEntry.id) {
              content.herbs[j].count++;
              found = true;
              break;
            }
          }
          if (!found) {
            content.herbs.push({
              id: hEntry.id,
              name: hDef.name,
              color: hEntry.color || 'green',
              count: 1
            });
          }
        }
      }
    }

    // 生成矿石
    var oreCount = Utils.randInt(spawnTable.oreCount ? spawnTable.oreCount[0] : 0,
                                  spawnTable.oreCount ? spawnTable.oreCount[1] : 2);
    for (var i = 0; i < oreCount; i++) {
      if (spawnTable.ores && spawnTable.ores.length > 0) {
        var oEntry = Utils.weightedChoice(spawnTable.ores);
        var oDef = D.items[oEntry.id];
        if (oDef) {
          var found = false;
          for (var j = 0; j < content.ores.length; j++) {
            if (content.ores[j].id === oEntry.id) {
              content.ores[j].count++;
              found = true;
              break;
            }
          }
          if (!found) {
            content.ores.push({
              id: oEntry.id,
              name: oDef.name,
              color: oEntry.color || 'green',
              count: 1
            });
          }
        }
      }
    }

    this.cache[cellId] = content;
    return content;
  },

  // 根据spawnTable key生成内容（建筑格等无cellId的场景）
  _buildingCache: {},

  // 根据spawnTable key生成内容（建筑格等无cellId的场景）
  generateFromTable: function(tableKey, cellId) {
    if (cellId && this._buildingCache[cellId]) {
      var bc = this._buildingCache[cellId];
      var currentBucket = Utils.getHourBucket();
      if (bc.hourBucket === currentBucket) return bc;
      delete this._buildingCache[cellId];
    }
    var D = Game.data;
    var spawnTable = D.spawnTables[tableKey] || D.spawnTables['plain_lv1'];
    if (!spawnTable) return null;
    var content = {
      monsters: [],
      herbs: [],
      ores: [],
      hourBucket: Utils.getHourBucket(),
      gatheredHerbs: {},
      gatheredOres: {},
      defeatedMonsters: {}   // { monsterIdx: true }
    };
    // 复用 generate 的逻辑
    var monCount = Utils.randInt(spawnTable.monsterCount ? spawnTable.monsterCount[0] : 1, spawnTable.monsterCount ? spawnTable.monsterCount[1] : 3);
    for (var i = 0; i < monCount; i++) {
      if (spawnTable.monsters && spawnTable.monsters.length > 0) {
        var mEntry = Utils.weightedChoice(spawnTable.monsters);
        var mDef = D.monsters[mEntry.id];
        if (mDef) {
          var mLevel = Utils.randInt(mEntry.minLevel || mDef.minLevel || 1, mEntry.maxLevel || mDef.maxLevel || 5);
          var elem = tableElement(tableKey);
          content.monsters.push({ id: mEntry.id, name: mDef.name, level: mLevel, element: elem, color: mEntry.color || 'green',
            hp: Math.floor(mDef.hp * (1 + (mLevel - 1) * 0.15)), atk: Math.floor(mDef.atk * (1 + (mLevel - 1) * 0.12)),
            def: Math.floor(mDef.def * (1 + (mLevel - 1) * 0.10)), spd: mDef.spd, alive: true });
        }
      }
    }
    var herbCount = Utils.randInt(spawnTable.herbCount ? spawnTable.herbCount[0] : 2, spawnTable.herbCount ? spawnTable.herbCount[1] : 5);
    for (var i2 = 0; i2 < herbCount; i2++) {
      if (spawnTable.herbs && spawnTable.herbs.length > 0) {
        var hEntry = Utils.weightedChoice(spawnTable.herbs);
        var hDef = D.items[hEntry.id];
        if (hDef) { var fnd = false; for (var j = 0; j < content.herbs.length; j++) { if (content.herbs[j].id === hEntry.id) { content.herbs[j].count++; fnd = true; break; } } if (!fnd) content.herbs.push({ id: hEntry.id, name: hDef.name, color: hEntry.color || 'green', count: 1 }); }
      }
    }
    var oreCount = Utils.randInt(spawnTable.oreCount ? spawnTable.oreCount[0] : 0, spawnTable.oreCount ? spawnTable.oreCount[1] : 2);
    for (var i3 = 0; i3 < oreCount; i3++) {
      if (spawnTable.ores && spawnTable.ores.length > 0) {
        var oEntry = Utils.weightedChoice(spawnTable.ores);
        var oDef = D.items[oEntry.id];
        if (oDef) { var fnd2 = false; for (var j2 = 0; j2 < content.ores.length; j2++) { if (content.ores[j2].id === oEntry.id) { content.ores[j2].count++; fnd2 = true; break; } } if (!fnd2) content.ores.push({ id: oEntry.id, name: oDef.name, color: oEntry.color || 'green', count: 1 }); }
      }
    }
    // 缓存建筑格内容
    if (cellId) {
      content.hourBucket = Utils.getHourBucket();
      this._buildingCache[cellId] = content;
    }
    return content;
  },

  // 标记草药已采集（按ID+数量记录，支持建筑格）
  markGathered: function(cellId, herbId, count) {
    var c = this.cache[cellId] || this._buildingCache[cellId];
    if (!c) return;
    if (!c.gatheredHerbs) c.gatheredHerbs = {};
    if (!c.gatheredHerbs[herbId]) c.gatheredHerbs[herbId] = 0;
    c.gatheredHerbs[herbId] += (count || 1);
  },

  // 标记矿石已采集（支持建筑格）
  markOreGathered: function(cellId, oreId, count) {
    var c = this.cache[cellId] || this._buildingCache[cellId];
    if (!c) return;
    if (!c.gatheredOres) c.gatheredOres = {};
    if (!c.gatheredOres[oreId]) c.gatheredOres[oreId] = 0;
    c.gatheredOres[oreId] += (count || 1);
  },

  // 标记某个怪物已击败（按其在 monsters 数组中的索引）
  markMonsterDefeated: function(cellId, monsterIdx) {
    var c = this.cache[cellId];
    if (!c) return;
    if (!c.defeatedMonsters) c.defeatedMonsters = {};
    c.defeatedMonsters[monsterIdx] = true;
  },

  // 获取过滤后的内容（排除已采集/已击败的）
  getContent: function(cellId) {
    var c = this.getCached(cellId);
    if (!c) c = this.generate(cellId);
    if (!c) return null;

    // 过滤草药
    var herbs = [];
    for (var i = 0; i < c.herbs.length; i++) {
      var h = c.herbs[i];
      var gathered = c.gatheredHerbs[h.id] || 0;
      if (h.count > gathered) {
        herbs.push({ id: h.id, name: h.name, color: h.color, count: h.count - gathered });
      }
    }

    // 过滤矿石
    var ores = [];
    for (var i = 0; i < c.ores.length; i++) {
      var o = c.ores[i];
      var gathered = c.gatheredOres[o.id] || 0;
      if (o.count > gathered) {
        ores.push({ id: o.id, name: o.name, color: o.color, count: o.count - gathered });
      }
    }

    // 过滤怪物：只排除被击败的
    var monsters = [];
    for (var mi = 0; mi < c.monsters.length; mi++) {
      if (!c.defeatedMonsters || !c.defeatedMonsters[mi]) {
        monsters.push(c.monsters[mi]);
      }
    }

    return { monsters: monsters, herbs: herbs, ores: ores };
  },

  // 清除缓存（整点刷新时调用，同时清除建筑格缓存）
  clearCache: function(cellId) {
    if (cellId) {
      delete this.cache[cellId];
      delete this._buildingCache[cellId];
    } else {
      this.cache = {};
      this._buildingCache = {};
    }
  },

  // 获取活跃怪物列表（排除已击败的）
  getAliveMonsters: function(cellId) {
    var content = this.getCached(cellId) || this.generate(cellId);
    if (!content) return [];
    if (!content) return [];
    var alive = [];
    for (var mi = 0; mi < content.monsters.length; mi++) {
      if (!content.defeatedMonsters || !content.defeatedMonsters[mi]) {
        alive.push(content.monsters[mi]);
      }
    }
    return alive;
  },

  getCachedRaw: function(cellId) {
    return this.cache[cellId] || null;
  }
};

module.exports = Spawner;
