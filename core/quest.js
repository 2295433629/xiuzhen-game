// quest.js - 任务系统
var Game = require('./game');
var Utils = require('../utils/utils');

var Quest = {
  tasks: [],
  
  // 定义所有任务
  init: function() {
    this.tasks = [
      // 主线任务
      { id: 'main_001', name: '初入宗门', type: 'main', desc: '在宗门内探索一番', objective: { type: 'visit_cell', count: 3 }, progress: 0, rewards: { exp: 100, spiritStones: 500, items: [{ id: 'qi_pill', count: 3 }] }, prereq: [] },
      { id: 'main_002', name: '修炼之路', type: 'main', desc: '将修为提升到100', objective: { type: 'cultivation_exp', target: 100 }, progress: 0, rewards: { exp: 200, spiritStones: 300, items: [{ id: 'heal_powder', count: 5 }] }, prereq: ['main_001'] },
      { id: 'main_003', name: '初战妖兽', type: 'main', desc: '击败3只妖兽', objective: { type: 'kill_monsters', count: 3 }, progress: 0, rewards: { exp: 300, spiritStones: 500, items: [{ id: 'iron_sword', count: 1 }] }, prereq: ['main_002'] },
      { id: 'main_004', name: '炼气圆满', type: 'main', desc: '突破到炼气九层', objective: { type: 'reach_realm', target: 'qi_refining_9' }, progress: 0, rewards: { exp: 1000, spiritStones: 1000, items: [{ id: 'foundation_pill', count: 1 }] }, prereq: ['main_003'] },
      { id: 'main_005', name: '筑基大道', type: 'main', desc: '突破到筑基初期', objective: { type: 'reach_realm', target: 'foundation_1' }, progress: 0, rewards: { exp: 2000, spiritStones: 2000, items: [{ id: 'spirit_pill', count: 5 }] }, prereq: ['main_004'] },
      { id: 'main_006', name: '金丹之路', type: 'main', desc: '突破到金丹初期', objective: { type: 'reach_realm', target: 'jindan_1' }, progress: 0, rewards: { exp: 5000, spiritStones: 5000, items: [{ id: 'fine_iron_sword', count: 1 }] }, prereq: ['main_005'] },
      { id: 'main_007', name: '元婴大道', type: 'main', desc: '突破到元婴初期', objective: { type: 'reach_realm', target: 'yuanying_1' }, progress: 0, rewards: { exp: 10000, spiritStones: 10000, items: [{ id: 'dark_iron_sword', count: 1 }] }, prereq: ['main_006'] },
      { id: 'main_008', name: '化神之路', type: 'main', desc: '突破到化神初期', objective: { type: 'reach_realm', target: 'huashen_1' }, progress: 0, rewards: { exp: 50000, spiritStones: 50000, items: [{ id: 'spirit_crystal_sword', count: 1 }] }, prereq: ['main_007'] },
      
      // 日常任务
      { id: 'daily_kill', name: '日常·除妖', type: 'daily', desc: '击败5只妖兽', objective: { type: 'kill_monsters', count: 5 }, progress: 0, rewards: { exp: 200, spiritStones: 200, items: [] }, prereq: [], resetDaily: true },
      { id: 'daily_gather', name: '日常·采集', type: 'daily', desc: '采集10个材料', objective: { type: 'gather_items', count: 10 }, progress: 0, rewards: { exp: 150, spiritStones: 150, items: [] }, prereq: [], resetDaily: true },
      { id: 'daily_craft', name: '日常·炼制', type: 'daily', desc: '炼制3件物品', objective: { type: 'craft_items', count: 3 }, progress: 0, rewards: { exp: 200, spiritStones: 300, items: [] }, prereq: [], resetDaily: true },
      
      // 支线任务
      { id: 'side_001', name: '草药采集者', type: 'side', desc: '采集20个草药', objective: { type: 'gather_items', count: 20 }, progress: 0, rewards: { exp: 500, spiritStones: 500, items: [{ id: 'qi_pill', count: 5 }] }, prereq: ['main_002'] },
      { id: 'side_002', name: '炼丹初试', type: 'side', desc: '成功炼制5颗丹药', objective: { type: 'craft_success', count: 5 }, progress: 0, rewards: { exp: 800, spiritStones: 800, items: [{ id: 'foundation_pill', count: 1 }] }, prereq: ['main_003'] },
      { id: 'side_003', name: '装备大师', type: 'side', desc: '炼制3件装备', objective: { type: 'forge_items', count: 3 }, progress: 0, rewards: { exp: 1000, spiritStones: 1000, items: [{ id: 'diamond_pill', count: 2 }] }, prereq: ['main_003'] },
      { id: 'side_004', name: '探险家', type: 'side', desc: '探索20个格子', objective: { type: 'visit_cell', count: 20 }, progress: 0, rewards: { exp: 1000, spiritStones: 1000, items: [{ id: 'spirit_pill', count: 5 }] }, prereq: ['main_002'] },
    ];
  },
  
  // 获取可接取任务
  getAvailable: function() {
    if (this.tasks.length === 0) this.init();
    if (!Game.player) return [];
    
    var completed = Game.player.completedTasks || [];
    var active = Game.player.activeTasks || [];
    var result = [];
    
    for (var i = 0; i < this.tasks.length; i++) {
      var task = this.tasks[i];
      
      // 已完成
      if (completed.indexOf(task.id) !== -1) continue;
      // 已接取
      if (active.indexOf(task.id) !== -1) continue;
      
      // 检查前置
      var canTake = true;
      for (var j = 0; j < task.prereq.length; j++) {
        if (completed.indexOf(task.prereq[j]) === -1) { canTake = false; break; }
      }
      if (canTake) result.push(task);
    }
    return result;
  },
  
  // 获取进行中任务
  getActive: function() {
    if (this.tasks.length === 0) this.init();
    if (!Game.player) return [];
    
    var active = Game.player.activeTasks || [];
    var result = [];
    for (var i = 0; i < this.tasks.length; i++) {
      if (active.indexOf(this.tasks[i].id) !== -1) {
        var task = Utils.deepClone(this.tasks[i]);
        // 从存档恢复进度
        var saved = (Game.player.taskProgress || {})[task.id];
        if (saved) task.progress = saved;
        result.push(task);
      }
    }
    return result;
  },
  
  // 接取任务
  accept: function(taskId) {
    if (!Game.player) return false;
    if (!Game.player.activeTasks) Game.player.activeTasks = [];
    if (!Game.player.taskProgress) Game.player.taskProgress = {};
    
    if (Game.player.activeTasks.indexOf(taskId) !== -1) return false;
    if ((Game.player.completedTasks || []).indexOf(taskId) !== -1) return false;
    
    Game.player.activeTasks.push(taskId);
    Game.player.taskProgress[taskId] = 0;
    Game.save();
    return true;
  },
  
  // 更新任务进度
  updateProgress: function(type, amount) {
    if (!Game.player || !Game.player.activeTasks) return;
    amount = amount || 1;
    
    var active = this.getActive();
    var updated = false;
    
    for (var i = 0; i < active.length; i++) {
      var task = active[i];
      if (task.objective.type === type) {
        task.progress += amount;
        Game.player.taskProgress[task.id] = task.progress;
        
        if (task.progress >= (task.objective.count || task.objective.target || 1)) {
          this.complete(task.id);
        }
        updated = true;
      }
    }
    
    if (updated) Game.save();
  },
  
  // 检查境界类任务（境界改变后调用，自动完成已达成的境界任务）
  checkRealm: function() {
    if (!Game.player) return;
    var active = this.getActive();
    for (var i = 0; i < active.length; i++) {
      if (active[i].objective.type === 'reach_realm' && active[i].objective.target === Game.player.realm) {
        var completed = this.complete(active[i].id);
        if (completed) {
          // 自动尝试接取下一个主线任务
          this.autoAcceptNext();
        }
      }
    }
  },

  // 自动接取最新可用的主线任务
  autoAcceptNext: function() {
    if (!Game.player) return;
    var available = this.getAvailable();
    for (var i = 0; i < available.length; i++) {
      if (available[i].type === 'main') {
        this.accept(available[i].id);
        return;
      }
    }
  },
  
  // 完成任务
  complete: function(taskId) {
    if (!Game.player) return null;

    // 找任务定义
    var task = null;
    for (var i = 0; i < this.tasks.length; i++) {
      if (this.tasks[i].id === taskId) { task = this.tasks[i]; break; }
    }
    if (!task) {
      // 防御：即使找不到定义，也从active移除防止堆积
      var idx = Game.player.activeTasks.indexOf(taskId);
      if (idx !== -1) Game.player.activeTasks.splice(idx, 1);
      if (!Game.player.completedTasks) Game.player.completedTasks = [];
      if (Game.player.completedTasks.indexOf(taskId) === -1) {
        Game.player.completedTasks.push(taskId);
      }
      return null;
    }

    // 从active移除
    var idx = Game.player.activeTasks.indexOf(taskId);
    if (idx !== -1) Game.player.activeTasks.splice(idx, 1);

    // 加入completed
    if (!Game.player.completedTasks) Game.player.completedTasks = [];
    Game.player.completedTasks.push(taskId);

    // 发放奖励
    if (task.rewards) {
      if (task.rewards.exp) Game.player.exp += task.rewards.exp;
      if (task.rewards.spiritStones) Game.player.spiritStones += task.rewards.spiritStones;
      if (task.rewards.items) {
        for (var i = 0; i < task.rewards.items.length; i++) {
          Game.addItem(task.rewards.items[i].id, task.rewards.items[i].count);
        }
      }
    }

    Game.save();
    return task;
  },
  
  // 每日重置（每天首次登录/启动时调用，防止重复重置）
  dailyReset: function() {
    if (!Game.player) return;
    var today = Utils.formatDate(Utils.now()).slice(0, 10); // 'YYYY-MM-DD'
    if (Game.player.lastDailyReset === today) return; // 今日已重置

    var completed = Game.player.completedTasks || [];
    var newCompleted = [];
    for (var i = 0; i < completed.length; i++) {
      var isDaily = false;
      for (var j = 0; j < this.tasks.length; j++) {
        if (this.tasks[j].id === completed[i] && this.tasks[j].resetDaily) {
          isDaily = true; break;
        }
      }
      if (!isDaily) newCompleted.push(completed[i]);
    }
    Game.player.completedTasks = newCompleted;
    Game.player.lastDailyReset = today;
    Game.save();
  }
};

module.exports = Quest;
