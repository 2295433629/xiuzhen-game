// movement.js - 移动动画系统
var Game = require('./game');
var Utils = require('../utils/utils');

var Movement = {
  isMoving: false,
  moveStartTime: 0,
  moveDuration: 500,
  fromCellId: null,
  toCellId: null,
  onArrive: null,
  
  startMove: function(targetCellId, onArrive) {
    if (this.isMoving) return false;
    
    var currentCell = Game.getCurrentCell();
    if (!currentCell) return false;
    
    // 验证连通
    if (currentCell.connections.indexOf(targetCellId) === -1) return false;
    
    var target = Game.data.map.cells[targetCellId];
    if (!target || !target.enterable) return false;
    
    // 验证等级
    if (target.type === 'wild' && target.level > Game.player.realmOrder + 2) {
      return { error: '前方太危险了' };
    }
    
    this.isMoving = true;
    this.moveStartTime = Date.now();
    this.fromCellId = Game.player.position;
    this.toCellId = targetCellId;
    this.onArrive = onArrive;
    
    return true;
  },
  
  update: function() {
    if (!this.isMoving) return null;
    
    var elapsed = Date.now() - this.moveStartTime;
    var progress = Math.min(elapsed / this.moveDuration, 1.0);
    
    if (progress >= 1.0) {
      this.isMoving = false;
      Game.player.position = this.toCellId;
      
      var cell = Game.data.map.cells[this.toCellId];
      var callback = this.onArrive;
      this.onArrive = null;
      
      if (callback) callback(cell);
      
      return { arrived: true, cell: cell, progress: 1.0 };
    }
    
    return { arrived: false, progress: progress, fromId: this.fromCellId, toId: this.toCellId };
  },
  
  cancel: function() {
    this.isMoving = false;
    this.onArrive = null;
  }
};

module.exports = Movement;
