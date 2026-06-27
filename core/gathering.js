// gathering.js - 采集系统（逐秒掉落版，配合小时桶刷新）
var Game = require('./game');
var Utils = require('../utils/utils');
var Spawner = require('./spawner');

var Gathering = {
  active: false,
  cellId: null,
  targetId: null,      // 正在采集的物品ID
  targetType: null,     // 'herb' 或 'ore'
  targetDura: 0,       // 当前耐久（每次掉落扣1，为0时消失）
  targetMaxDura: 10,   // 最大耐久（不同资源可配置）
  startTime: 0,
  lastDropSec: -1,     // 上次掉落秒数（避免每秒多次）
  results: [],
  log: [],
  done: false,
  interrupted: false,   // 是否被中断

  // ========== 开始采集某个资源 ==========
  start: function(cellId, targetId, targetType, cachedContent) {
    var D = Game.data;
    var cell = D.map.cells[cellId];
    if (!cell) return { success: false, msg: '无效的地块' };

    var content = cachedContent || this.getCellContent(cell);
    if (!content) return { success: false, msg: '无法获取资源' };

    // 直接在 herbs + ores 中查找目标（不依赖 targetType 参数）
    var found = null;
    var poolType = null;
    var herbs = content.herbs || [];
    var ores = content.ores || [];
    for (var i = 0; i < herbs.length; i++) {
      if (herbs[i].id === targetId) { found = herbs[i]; poolType = 'herb'; break; }
    }
    if (!found) {
      for (var j = 0; j < ores.length; j++) {
        if (ores[j].id === targetId) { found = ores[j]; poolType = 'ore'; break; }
      }
    }
    if (!found) return { success: false, msg: '资源已消失' };

    var item = D.items[targetId];
    if (!item) return { success: false, msg: '资源数据异常' };

    this.active = true;
    this.cellId = cellId;
    this.targetId = targetId;
    this.targetType = poolType;  // 直接用找到的类型
    // 耐久：普通资源10，稀有资源6，传说资源3
    var rarity = item.rarity || 1;
    this.targetMaxDura = Math.max(3, 12 - rarity * 2); // rarity1=10, rarity2=8, rarity3=6, rarity5=3
    this.targetDura = this.targetMaxDura;
    this.startTime = Utils.now();
    this.lastDropSec = -1;
    this.results = [];
    this.log = ['开始采集 ' + item.name + '...'];
    this.done = false;
    this.interrupted = false;

    return { success: true };
  },

  // ========== 深度采集（启动，逐秒掉落） ==========
  deepStart: function(cellId, targetType, cachedContent) {
    var D = Game.data;
    var cell = D.map.cells[cellId];
    if (!cell) return { success: false, msg: '无效的地块' };

    var content = cachedContent || this.getCellContent(cell);
    if (!content) return { success: false, msg: '当前地块无可采集资源' };

    var pool = (targetType === 'ore') ? (content.ores || []) : (content.herbs || []);
    if (pool.length === 0) return { success: false, msg: targetType === 'ore' ? '无灵矿可采' : '无灵药可采' };

    // 优先采集有耐久的资源
    var target = null;
    for (var i = 0; i < pool.length; i++) {
      if ((pool[i].count || 1) > 0) { target = pool[i]; break; }
    }
    if (!target) return { success: false, msg: '资源已耗尽' };

    return this.start(cellId, target.id, targetType, content);
  },

  // ========== 获取地块内容（使用Spawner过滤后内容） ==========
  getCellContent: function(cell) {
    if (cell.type === 'wild') {
      return Spawner.getContent(cell.id);
    } else if (cell.type === 'building') {
      var sectId = cell.sect || Game.player.sect;
      var sectBiomes = {aoyun:'mountain',wanjian:'mountain',lingmu:'forest',huolian:'desert',bingji:'ice',wandu:'swamp'};
      var fakeKey = (sectBiomes[sectId]||'plain') + '_lv1';
      if (!Game.data.spawnTables[fakeKey]) fakeKey = 'plain_lv1';
      return Spawner.generateFromTable(fakeKey, cell.id);
    }
    return null;
  },

  // ========== 采集tick（每帧调用，内部按秒判定） ==========
  tick: function() {
    if (!this.active || this.done) return null;

    var now = Utils.now();
    var elapsedSec = now - this.startTime; // 秒数（Utils.now返回秒）

    // 每秒掉落一次
    if (elapsedSec > this.lastDropSec) {
      this.lastDropSec = elapsedSec;
      var dropResult = this.dropOnce();
      if (dropResult) {
        this.log.push(dropResult.msg);
      }

      // 耐久为0 → 采集完毕
      if (this.targetDura <= 0) {
        this.finishGather();
        return { done: true, results: this.results, log: this.log };
      }
    }

    return {
      gathering: true,
      progress: this.targetDura / this.targetMaxDura,
      log: this.log.slice(-3),
      targetId: this.targetId,
      cellId: this.cellId
    };
  },

  // ========== 单次掉落判定 ==========
  dropOnce: function() {
    var D = Game.data;
    var item = D.items[this.targetId];
    if (!item) { this.targetDura = 0; return null; }

    // 掉落数量概率：0(20%) 1(40%) 2(25%) 3(10%) 4(5%)
    var rand = Math.random();
    var count = 0;
    if (rand < 0.20) count = 0;
    else if (rand < 0.60) count = 1;
    else if (rand < 0.85) count = 2;
    else if (rand < 0.95) count = 3;
    else count = 4;

    var msg = '';
    if (count > 0) {
      Game.addItem(this.targetId, count);
      this.results.push({ id: this.targetId, count: count });
      msg = '获得 ' + item.name + ' x' + count;
    } else {
      msg = '什么也没采到...';
    }

    // 稀有掉落（5%概率，掉种子/幼苗）
    if (Math.random() < 0.05) {
      var rareId = this.getRareDrop(this.targetId);
      if (rareId) {
        Game.addItem(rareId, 1);
        this.results.push({ id: rareId, count: 1 });
        var rareItem = D.items[rareId];
        msg += ' | 🌟 稀有掉落！' + (rareItem ? rareItem.name : rareId) + ' x1';
      }
    }

    // 扣耐久
    this.targetDura--;

    return { msg: msg };
  },

  // ========== 稀有掉落：查找同类种子/幼苗 ==========
  getRareDrop: function(itemId) {
    var D = Game.data;
    var item = D.items[itemId];
    if (!item) return null;

    // 根据物品名/ID推断种子ID
    var seedId = null;
    var seedlingId = null;

    // 命名规则：xxx_herb → xxx_seed, xxx_seedling
    var base = itemId.replace('_herb', '').replace('_mushroom', '').replace('_grass', '');
    var candidates = [
      base + '_seed',
      base + '_seedling',
      itemId.replace('_herb', '_seed'),
      itemId.replace('_herb', '_seedling')
    ];

    for (var i = 0; i < candidates.length; i++) {
      if (D.items[candidates[i]]) return candidates[i];
    }

    // fallback：从该spawnTable里随机选一个不同ID的物品
    var cell = D.map.cells[this.cellId];
    if (cell && cell.biome) {
      var st = D.spawnTables[cell.biome + '_lv' + (cell.level || 1)];
      if (st) {
        var pool = this.targetType === 'herb' ? (st.herbs || []) : (st.ores || []);
        if (pool.length > 1) {
          for (var j = 0; j < 10; j++) {
            var pick = pool[Utils.randInt(0, pool.length - 1)];
            if (pick.id !== this.targetId && D.items[pick.id]) return pick.id;
          }
        }
      }
    }
    return null;
  },

  // ========== 采集完成 ==========
  finishGather: function() {
    this.done = true;
    this.active = false;

    var D = Game.data;
    var item = D.items[this.targetId];
    var itemName = item ? item.name : this.targetId;
    this.log.push(itemName + ' 采集完毕，资源已枯竭');

    // 计算本次采集的总数量
    var totalCount = 0;
    for (var ri = 0; ri < this.results.length; ri++) {
      totalCount += this.results[ri].count || 1;
    }

    // 标记已采集（按实际采集量扣除）
    if (this.targetType === 'herb') Spawner.markGathered(this.cellId, this.targetId, totalCount);
    else Spawner.markOreGathered(this.cellId, this.targetId, totalCount);

    Game.player.stats.itemsGathered = (Game.player.stats.itemsGathered || 0) + this.results.length;
    Game.save();
  },

  // ========== 中断采集 ==========
  interrupt: function() {
    this.interrupted = true;
    this.active = false;
    this.done = false;
    this.log.push('采集已中断，已获得的物品已保留');
    Game.save();
  },

  // ========== 取消/关闭采集界面 ==========
  cancel: function() {
    this.active = false;
    this.done = false;
    this.interrupted = false;
    this.results = [];
    this.log = [];
  },

  // ========== 确认完成（点击确认返回地图） ==========
  confirmDone: function() {
    this.done = false;
    this.active = false;
    this.results = [];
    this.log = [];
  }
};

module.exports = Gathering;
