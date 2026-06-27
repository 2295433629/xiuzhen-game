// events.js - 随机事件系统
var Game = require('./game');
var Utils = require('../utils/utils');

var Events = {
  // 在野外移动时触发
  rollOnMove: function() {
    if (!Game.player) return null;
    var cell = Game.getCurrentCell();
    if (!cell || cell.type !== 'wild') return null;
    
    if (Math.random() > 0.08) return null; // 8%概率
    
    var eventType = Utils.choice(['gift', 'beast_tide', 'wanderer', 'ruin', 'storm', 'vein', 'poison']);
    
    switch (eventType) {
      case 'gift':
        return this.giftEvent();
      case 'beast_tide':
        return this.beastTide();
      case 'wanderer':
        return this.wanderer();
      case 'ruin':
        return this.ruin();
      case 'storm':
        return this.storm();
      case 'vein':
        return this.vein();
      case 'poison':
        return this.poisonEvent();
    }
    return null;
  },
  
  giftEvent: function() {
    var cell = Game.getCurrentCell();
    var level = cell.level || 1;
    var items = [];
    
    // 根据等级给稀有物品
    if (level >= 5) {
      var rareItems = ['purple_ginseng', 'blue_lingzhi', 'red_lingzhi', 'thousand_year_blood_ginseng'];
      var itemId = Utils.choice(rareItems);
      Game.addItem(itemId, 1);
      items.push(itemId);
    } else {
      Game.addItem('spirit_grass', Utils.randInt(3, 8));
      items.push('spirit_grass');
    }
    
    Game.addItem('spirit_stone', Utils.randInt(10, 50));
    
    return { type: 'gift', msg: '🎁 天降机缘！你发现了一些稀有材料！', items: items };
  },
  
  beastTide: function() {
    return { type: 'beast_tide', msg: '⚔ 妖兽潮来袭！当前区域怪物数量增加！', danger: true };
  },
  
  wanderer: function() {
    return { type: 'wanderer', msg: '👤 一位云游修士向你搭话，是否切磋？', choices: ['切磋', '拒绝'] };
  },
  
  ruin: function() {
    return { type: 'ruin', msg: '🏚 你发现了一处古修洞府！', discovery: true };
  },
  
  storm: function() {
    var cell = Game.getCurrentCell();
    return { type: 'storm', msg: '⛈ 天劫异象！当前区域怪物变得更强大了！', danger: true, cellBuff: { levelBoost: 1 } };
  },
  
  vein: function() {
    return { type: 'vein', msg: '💰 灵脉涌动！本格采集收益×2！', buff: { gatherBonus: 2 } };
  },
  
  poisonEvent: function() {
    var sect = Game.data.sects[Game.player.sect];
    if (sect && sect.bonus.type === 'poison') {
      return { type: 'poison', msg: '☠ 毒瘴弥漫，但你万毒门体质免疫！', immune: true };
    }
    Game.player.buffs.push({ type: 'poison', duration: 5, dmgRatio: 0.05 });
    return { type: 'poison', msg: '☠ 毒瘴弥漫！你中毒了(5步)', danger: true };
  }
};

module.exports = Events;
