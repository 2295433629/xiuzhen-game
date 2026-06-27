// crafting.js - 炼丹/炼器系统
var Game = require('./game');
var Utils = require('../utils/utils');

var Crafting = {
  // 炼丹
  craft: function(recipeId) {
    var D = Game.data;
    var recipe = D.recipes[recipeId];
    if (!recipe) return { success: false, msg: '配方不存在' };
    
    // 检查是否已知
    if (Game.player.recipes.indexOf(recipeId) === -1) {
      return { success: false, msg: '尚未学会此配方' };
    }
    
    // 检查材料
    var ingredients = recipe.ingredients;
    for (var i = 0; i < ingredients.length; i++) {
      var need = ingredients[i];
      var have = Game.itemCount(need.id);
      if (have < need.count) {
        var itemName = D.items[need.id] ? D.items[need.id].name : need.id;
        return { success: false, msg: itemName + '不足(需' + need.count + ', 有' + have + ')' };
      }
    }
    
    // 消耗材料
    for (var i = 0; i < ingredients.length; i++) {
      Game.removeItem(ingredients[i].id, ingredients[i].count);
    }
    
    // 计算成功率
    var rate = recipe.successRate || 0.5;
    var sect = D.sects[Game.player.sect];
    if (sect && sect.bonus.type === 'alchemy' && recipe.type === 'alchemy') {
      rate = Math.min(0.99, rate * sect.bonus.value);
    }
    if (sect && sect.bonus.type === 'forge' && recipe.type === 'forge') {
      rate = Math.min(0.99, rate * sect.bonus.value);
    }
    
    // 判定
    if (Math.random() < rate) {
      var resultId = recipe.result.id;
      var resultItem = D.items[resultId];
      var q = undefined;
      if (resultItem && (resultItem.type === 'weapon' || resultItem.type === 'body' || resultItem.type === 'head' || resultItem.type === 'acc' || resultItem.type === 'shoes')) {
        q = this.rollCraftQuality(recipe.level);
      }
      Game.addItem(resultId, recipe.result.count, q);
      var itemName = D.items[resultId] ? D.items[resultId].name : resultId;
      if (recipe.type === 'alchemy') Game.player.stats.pillsCrafted++;
      else Game.player.stats.itemsForged++;
      Game.save();
      var qualityName = this.qualityName(q);
      return { success: true, msg: '炼制成功！获得' + (qualityName ? qualityName : '') + itemName + ' x' + recipe.result.count };
    } else {
      Game.addItem('scrap_iron', 1);
      Game.save();
      return { success: false, msg: '炼制失败...' };
    }
  },

  // 炼制品质
  rollCraftQuality: function(level) {
    var roll = Math.random();
    var chances = [0.20, 0.45, 0.25, 0.08, 0.015, 0.005]; // level 1
    if (level === 2) chances = [0.15, 0.35, 0.32, 0.14, 0.035, 0.005];
    if (level === 3) chances = [0.10, 0.25, 0.35, 0.20, 0.08, 0.02];
    if (level >= 4) chances = [0.05, 0.15, 0.30, 0.30, 0.15, 0.05];
    var acc = 0;
    for (var i = 0; i < chances.length; i++) {
      acc += chances[i];
      if (roll < acc) return i;
    }
    return 1;
  },

  qualityName: function(q) {
    var names = ['[劣质] ', '[普通] ', '[优秀] ', '[稀有] ', '[史诗] ', '[传说] '];
    return names[q] || '';
  },

  // 学习配方
  learnRecipe: function(recipeId) {
    if (Game.player.recipes.indexOf(recipeId) !== -1) return false;
    Game.player.recipes.push(recipeId);
    return true;
  },

  // 获取已知配方列表
  getKnownRecipes: function(type) {
    var D = Game.data;
    var result = [];
    for (var i = 0; i < Game.player.recipes.length; i++) {
      var r = D.recipes[Game.player.recipes[i]];
      if (r && (!type || r.type === type)) {
        // 检查材料是否足够
        var canCraft = true;
        var mats = [];
        for (var j = 0; j < r.ingredients.length; j++) {
          var have = Game.itemCount(r.ingredients[j].id);
          mats.push({ id: r.ingredients[j].id, need: r.ingredients[j].count, have: have });
          if (have < r.ingredients[j].count) canCraft = false;
        }
        result.push({
          id: r.id,
          name: r.name,
          type: r.type,
          level: r.level,
          rate: r.successRate,
          ingredients: mats,
          result: r.result,
          canCraft: canCraft
        });
      }
    }
    return result;
  }
};

module.exports = Crafting;
