// wx polyfill for Node.js testing
global.wx = {
  setStorageSync: function(key, val) { this._storage = this._storage || {}; this._storage[key] = val; },
  getStorageSync: function(key) { this._storage = this._storage || {}; return this._storage[key] || ''; },
  removeStorageSync: function(key) { this._storage = this._storage || {}; delete this._storage[key]; },
  getSystemInfoSync: function() { return { windowWidth: 375, windowHeight: 667, pixelRatio: 2 }; },
  createCanvas: function() { return { getContext: function() { return {}; }, width: 0, height: 0 }; },
  onTouchStart: function() {},
  onTouchEnd: function() {},
  request: function() {},
  showModal: function() {},
  getFileSystemManager: function() {
    var fs = require('fs');
    return {
      readFileSync: function(path, encoding) { return fs.readFileSync(path, encoding || 'utf8'); }
    };
  }
};
