// storage.js - 微信小游戏存档系统
var Storage = {
  SAVE_KEY: 'xiuzhen_save',
  SETTINGS_KEY: 'xiuzhen_settings',

  save: function(data) {
    try {
      var json = JSON.stringify(data);
      wx.setStorageSync(this.SAVE_KEY, json);
      return true;
    } catch (e) {
      console.error('Save failed:', e);
      return false;
    }
  },

  load: function() {
    try {
      var json = wx.getStorageSync(this.SAVE_KEY);
      if (!json) return null;
      return JSON.parse(json);
    } catch (e) {
      console.error('Load failed:', e);
      return null;
    }
  },

  hasSave: function() {
    try {
      var json = wx.getStorageSync(this.SAVE_KEY);
      return !!json;
    } catch (e) {
      return false;
    }
  },

  deleteSave: function() {
    try {
      wx.removeStorageSync(this.SAVE_KEY);
      return true;
    } catch (e) {
      return false;
    }
  },

  saveSettings: function(settings) {
    try {
      wx.setStorageSync(this.SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {}
  },

  loadSettings: function() {
    try {
      var json = wx.getStorageSync(this.SETTINGS_KEY);
      if (!json) return { sound: true, music: true, autoSave: true };
      return JSON.parse(json);
    } catch (e) {
      return { sound: true, music: true, autoSave: true };
    }
  }
};

module.exports = Storage;
