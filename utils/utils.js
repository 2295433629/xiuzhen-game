// utils.js - 工具函数
var Utils = {
  rngState: 12345,

  // 确定性随机数（种子）
  seededRandom: function(seed) {
    if (seed !== undefined) this.rngState = seed;
    this.rngState = (this.rngState * 9301 + 49297) % 233280;
    return this.rngState / 233280;
  },

  // 普通随机数 [0, 1)
  random: function() {
    return Math.random();
  },

  // 随机整数 [min, max]
  randInt: function(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  // 随机选择数组元素
  choice: function(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // 按权重随机选择
  weightedChoice: function(items, weightKey) {
    weightKey = weightKey || 'weight';
    var total = 0;
    for (var i = 0; i < items.length; i++) {
      total += items[i][weightKey];
    }
    var r = Math.random() * total;
    var acc = 0;
    for (var i = 0; i < items.length; i++) {
      acc += items[i][weightKey];
      if (r <= acc) return items[i];
    }
    return items[items.length - 1];
  },

  // 格式化数字（万、亿）
  formatNum: function(n) {
    if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1) + '万';
    return n.toString();
  },

  // 格式化时间
  formatTime: function(seconds) {
    var h = Math.floor(seconds / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    var s = Math.floor(seconds % 60);
    if (h > 0) return h + '时' + m + '分' + s + '秒';
    if (m > 0) return m + '分' + s + '秒';
    return s + '秒';
  },

  // 限制范围
  clamp: function(v, min, max) {
    return Math.max(min, Math.min(max, v));
  },

  // 数组去重（简易Set polyfill）
  uniqueArray: function(arr) {
    var result = [];
    var seen = {};
    for (var i = 0; i < arr.length; i++) {
      var key = '#' + arr[i];
      if (!seen[key]) {
        seen[key] = true;
        result.push(arr[i]);
      }
    }
    return result;
  },

  // 深拷贝
  deepClone: function(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Array) {
      var arr = [];
      for (var i = 0; i < obj.length; i++) arr[i] = this.deepClone(obj[i]);
      return arr;
    }
    var cloned = {};
    for (var key in obj) {
      if (obj.hasOwnProperty(key)) cloned[key] = this.deepClone(obj[key]);
    }
    return cloned;
  },

  // 物品颜色
  rarityColor: function(rarity) {
    var colors = ['#999999', '#ffffff', '#4aa3ff', '#b347ff', '#ff8c00', '#ff3030'];
    return colors[rarity] || '#ffffff';
  },

  rarityName: function(rarity) {
    var names = ['劣质', '普通', '优秀', '稀有', '史诗', '传说'];
    return names[rarity] || '普通';
  },

  // 距离计算
  distance: function(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  },

  // 插值
  lerp: function(a, b, t) {
    return a + (b - a) * t;
  },

  // 当前时间戳（秒）
  now: function() {
    return Math.floor(Date.now() / 1000);
  },

  // 获取当前小时桶（整点时间戳，秒级）
  getHourBucket: function() {
    return Math.floor(Utils.now() / 3600) * 3600;
  },

  // 时间戳转日期字符串
  formatDate: function(timestamp) {
    var d = new Date(timestamp * 1000);
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    var h = d.getHours();
    var min = d.getMinutes();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day) + ' ' + (h < 10 ? '0' + h : h) + ':' + (min < 10 ? '0' + min : min);
  }
};

module.exports = Utils;
