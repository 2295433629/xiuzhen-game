// renderer.js - Canvas渲染系统
var Game = require('./game');
var Utils = require('../utils/utils');

var SCREEN_W = 0;
var SCREEN_H = 0;
var canvas = null;
var ctx = null;
var dpr = 1;
var popupMsg = '';
var popupTime = 0;
var eventPopup = null;  // 当前显示的随机事件
var eventPopupTime = 0; // 事件弹窗显示时间

// 外部设置弹窗（在module.exports之后赋值）
// 颜色主题
var COLORS = {
  bg: '#1a1a2e',
  bg2: '#16213e',
  panel: '#0f3460',
  panelLight: '#1a4a7a',
  text: '#e0e0e0',
  textDim: '#888888',
  textBright: '#ffffff',
  gold: '#ffd700',
  green: '#4caf50',
  red: '#f44336',
  blue: '#2196f3',
  purple: '#9c27b0',
  orange: '#ff9800',
  border: '#333355',
  hp: '#f44336',
  mp: '#2196f3',
  exp: '#4caf50'
};

var Renderer = {
  currentScreen: 'title',
  scrollY: 0,
  touchAreas: [],
  titleBg: null,
  needsRedraw: true,
  animFrame: 0,
  lastFrame: 0,
  selectedResource: null, // {type:'herb'/'ore', id:'xxx'}
  _cellContent: null,     // 当前地块内容缓存
  _lastCellId: null,      // 缓存对应的地块ID
  showTutorial: false,    // 新手引导浮层
  tutorialStep: 0,       // 当前引导步骤索引
  // 地图拖拽状态
  mapDrag: null,        // {startX, startY, startScrollX, startScrollY}
  touchStartPos: null,   // {x, y} 触摸开始的屏幕坐标
  
  init: function(c) {
    canvas = c;
    ctx = c.getContext('2d');
    var info = wx.getSystemInfoSync();
    SCREEN_W = info.windowWidth;
    SCREEN_H = info.windowHeight;
    dpr = info.pixelRatio;
    canvas.width = SCREEN_W * dpr;
    canvas.height = SCREEN_H * dpr;
    ctx.scale(dpr, dpr);
  },

  getW: function() { return SCREEN_W; },
  getH: function() { return SCREEN_H; },

  setScreen: function(screen) {
    this.currentScreen = screen;
    this.scrollY = 0;
    this.needsRedraw = true;
    this._cellContent = null;
    this._lastCellId = null;
    // 切换到地图时，以玩家当前位置为中心
    if (screen === 'map') {
      this.centerOnPlayer();
    }
  },

  // 主渲染循环
  render: function() {
    this.animFrame++;
    if (!ctx) return;
    
    // 清屏
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    this.touchAreas = [];
    
    switch (this.currentScreen) {
      case 'title': this.drawTitle(); break;
      case 'map': this.drawMap(); break;
      case 'cell_info': this.drawCellInfo(); break;
      case 'battle': this.drawBattle(); break;
      case 'gathering': this.drawGathering(); break;
      case 'inventory': this.drawInventory(); break;
      case 'equip_compare': this.drawEquipCompare(); break;
      case 'character': this.drawCharacter(); break;
      case 'skills': this.drawSkills(); break;
      case 'crafting': this.drawCrafting(); break;
      case 'skill_learn': this.drawSkillLearn(); break;
      case 'shop': this.drawShop(); break;
      case 'teleport': this.drawTeleport(); break;
      case 'quests': this.drawQuests(); break;
      case 'cultivation': this.drawCultivation(); break;
      case 'breakthrough_confirm': this.drawBreakthroughConfirm(); break;
      case 'skill_allocate': this.drawSkillAllocate(); break;
      case 'menu': this.drawMenu(); break;
      case 'sect_select': this.drawSectSelect(); break;
    }

    this.needsRedraw = false;

    // 弹窗
    this.drawPopup();

    // 任务追踪（右上角浮窗）
    this.drawQuestTracker();

    // 新手引导（覆盖层，最顶层）
    this.drawTutorialGuide();
  },

  drawPopup: function() {
    if (!popupMsg) return;
    var now = Utils.now();
    if (now - popupTime > 2) { popupMsg = ''; return; }
    
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    var textW = ctx.measureText(popupMsg).width;
    var boxW = Math.min(SCREEN_W - 40, textW + 40);
    var boxH = 40;
    var bx = (SCREEN_W - boxW) / 2;
    var by = SCREEN_H - 100;
    
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    this.roundRectPath(bx, by, boxW, boxH, 8);
    ctx.fill();
    
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(popupMsg, SCREEN_W / 2, by + 25);
  },

  // ========== 标题画面 ==========
  drawTitle: function() {
    var cx = SCREEN_W / 2;

    // 背景图（优先拉伸覆盖）
    if (this.titleBg && this.titleBg.width > 0) {
      ctx.drawImage(this.titleBg, 0, 0, SCREEN_W, SCREEN_H);
    } else {
      ctx.fillStyle = COLORS.bg2;
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    }

    // 暗色遮罩（确保文字可读）
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 标题
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('山海界', cx, SCREEN_H * 0.25);
    
    ctx.fillStyle = COLORS.green;
    ctx.font = '14px sans-serif';
    ctx.fillText('六宗问道 · 修仙养成', cx, SCREEN_H * 0.25 + 30);
    
    // 按钮
    var hasSave = Game.player != null;
    if (hasSave) {
      this.drawButton('继续游戏', cx, SCREEN_H * 0.5, 200, 50, 'continue');
      this.drawButton('新游戏', cx, SCREEN_H * 0.5 + 70, 200, 50, 'newgame');
    } else {
      this.drawButton('开始游戏', cx, SCREEN_H * 0.5, 200, 50, 'newgame');
    }
    
    // 版本号
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('v1.0.0', cx, SCREEN_H - 20);
  },

  // ========== 宗门选择 ==========
  drawSectSelect: function() {
    var cx = SCREEN_W / 2;
    var D = Game.data;
    
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('选择宗门', cx, 40);
    
    var sects = ['aoyun', 'wanjian', 'lingmu', 'huolian', 'bingji', 'wandu'];
    var y = 80;
    var cardH = 85;
    var cardW = SCREEN_W - 40;
    var cardX = 20;
    
    for (var i = 0; i < sects.length; i++) {
      var sect = D.sects[sects[i]];
      if (!sect) continue;
      
      // 卡片背景
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(cardX, y, cardW, cardH, 8);
      ctx.fill();
      
      // 左侧图标
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(sect.icon, cardX + 12, y + 38);
      
      // 宗门名
      ctx.fillStyle = sect.color;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(sect.name, cardX + 52, y + 28);
      
      // 加成
      ctx.fillStyle = COLORS.text;
      ctx.font = '13px sans-serif';
      ctx.fillText(sect.bonus.desc, cardX + 52, y + 48);
      
      // 描述
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '11px sans-serif';
      ctx.fillText(sect.desc, cardX + 52, y + 65);
      
      this.touchAreas.push({ x: cardX, y: y, w: cardW, h: cardH, action: 'select_sect:' + sects[i] });
      y += cardH + 10;
    }
    
    // 返回
    this.drawButton('返回', cx, SCREEN_H - 50, 100, 40, 'back_title');
  },

  // ========== 世界地图（全地图网格视图 + 缩放）==========
  mapScrollX: 0,
  mapScrollY: 0,
  mapDrag: null,
  mapZoom: 1,            // 缩放级别索引（0/1/2）
  showLegend: false,     // 是否显示等级图例
  ZOOM_LEVELS: [1, 2, 4], // 倍率数组
  MAP_BASE: 6,
  MAP_COLS: 51,
  MAP_ROWS: 63,
  selectedCellId: null,
  mapDragged: false,

  cellPx: function() { return this.MAP_BASE * this.ZOOM_LEVELS[this.mapZoom]; },
  mapPxW: function() { return this.MAP_COLS * this.cellPx(); },
  mapPxH: function() { return this.MAP_ROWS * this.cellPx(); },
  zoomValue: function() { return this.ZOOM_LEVELS[this.mapZoom]; },

  clampScroll: function() {
    var pw = this.mapPxW(), ph = this.mapPxH();
    var MAP_TOP = 56, MAP_BOTTOM = SCREEN_H - 50 - 80;
    var mapAreaW = SCREEN_W, mapAreaH = MAP_BOTTOM - MAP_TOP;
    // mapScrollX: 正值=地图向左滚（看到右边内容），0=地图左边缘对齐屏幕左侧
    // mapScrollY: 正值=地图向上滚（看到下方内容），负值下限=顶部对齐状态栏
    var minSX = 0;
    var maxSX = pw > mapAreaW ? pw - mapAreaW : 0;
    var minSY = 0;
    var maxSY = ph > mapAreaH ? ph - mapAreaH : 0;
    // 居中：地图比屏幕小时，让 scroll 使地图居中
    if (pw <= mapAreaW) { minSX = maxSX = Math.floor((pw - mapAreaW) / 2); }
    if (ph <= mapAreaH) { minSY = maxSY = Math.floor((ph - mapAreaH) / 2); }
    // Y 方向额外偏移：地图顶部从状态栏底部开始
    // sx = (wx-24)*cs - mapScrollX; 要让世界(24,10)出现在屏幕(MAP_TOP)处：
    // sy = (wy-10)*cs - mapScrollY = MAP_TOP when wy=10, mapScrollY=0 → sy=0
    // 所以需要把 Y 全部往下偏 MAP_TOP，通过 mapScrollY 初始值为 -MAP_TOP 实现
    this.mapScrollX = Math.min(maxSX, Math.max(minSX, this.mapScrollX));
    this.mapScrollY = Math.min(maxSY, Math.max(minSY, this.mapScrollY));
  },

  centerOnPlayer: function() {
    var cell = Game.getCurrentCell();
    if (!cell) return;
    var MAP_TOP = 56, INFO_H = 80;
    var MAP_BOTTOM = SCREEN_H - 50 - INFO_H;
    var MAP_AREA_H = MAP_BOTTOM - MAP_TOP;
    var cs = this.cellPx();
    // 让玩家出现在地图区域中央
    var targetSX = (cell.pos.x - 24) * cs + cs / 2 - SCREEN_W / 2;
    var targetSY = (cell.pos.y - 10) * cs + cs / 2 - MAP_AREA_H / 2;
    this.mapScrollX = targetSX;
    this.mapScrollY = targetSY;
    this.clampScroll();
  },

  worldToScreen: function(wx, wy) {
    var cs = this.cellPx();
    return { x: (wx - 24) * cs - this.mapScrollX, y: (wy - 10) * cs - this.mapScrollY + 56 };
  },

  screenToWorld: function(sx, sy) {
    var cs = this.cellPx();
    return { x: Math.floor((sx + this.mapScrollX) / cs + 24), y: Math.floor(((sy - 56) + this.mapScrollY) / cs + 10) };
  },

  // 根据等级返回野外格颜色（等级越高越危险，颜色越深红）
  _levelColor: function(lv) {
    if (lv <= 1) return '#2e7d32';
    if (lv === 2) return '#558b2f';
    if (lv === 3) return '#9e9d24';
    if (lv === 4) return '#f57f17';
    if (lv === 5) return '#e53935';
    if (lv === 6) return '#8e24aa';
    if (lv >= 7) return '#880e4f';
    return '#2e7d32';
  },

  // 宗门专属色
  _sectColor: function(sect) {
    var m = {
      aoyun: '#FFD700',   // 金
      wanjian: '#C0C0C0', // 银白
      lingmu: '#4caf50',  // 木绿
      huolian: '#ff5722',  // 火红
      bingji: '#00bcd4',  // 冰蓝
      wandu: '#9c27b0'    // 毒紫
    };
    return m[sect] || '#1a237e';
  },

  getCellColor: function(cell) {
    if (cell.type === 'building') {
      // 有宗门归属的建筑用宗门专属色，无宗门用浅紫色
      return cell.sect ? this._sectColor(cell.sect) : '#5c6bc0';
    }
    // 野外格按等级着色
    return this._levelColor(cell.level || 1);
  },

  // 获取宗门名简称（用于显示）
  _sectShortName: function(sect) {
    var m = {
      aoyun: '\u50B2\u4E91',    // 傲
      wanjian: '\u4E07\u5251', // 万
      lingmu: '\u7075\u6728',  // 灵
      huolian: '\u706B\u83B2',  // 火
      bingji: '\u51B0\u59D0',  // 冰
      wandu: '\u4E07\u6BD2'    // 万
    };
    return m[sect] || '';
  },

  drawMap: function() {
    var D = Game.data;
    var cell = Game.getCurrentCell();
    if (!cell) return;
    
    // 如果正在自动移动，每帧居中玩家
    if (Game.moving) {
      this.centerOnPlayer();
    }
    
    this.drawStatusBar();

    var MAP_TOP = 56, INFO_H = 80;
    var MAP_BOTTOM = SCREEN_H - 50 - INFO_H;
    var MAP_AREA_H = MAP_BOTTOM - MAP_TOP;
    var cs = this.cellPx();
    var zv = this.zoomValue();

    // 不自动居中，用户可自由拖拽
    this.clampScroll();

    var connSet = {};
    for (var ci = 0; ci < cell.connections.length; ci++) connSet[cell.connections[ci]] = true;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, MAP_TOP, SCREEN_W, MAP_AREA_H);

    var cells = D.map.cells;
    var gap = zv >= 2 ? 1 : 0;
    var showChar = zv >= 4 && cs >= 18;
    var showName = zv >= 2;
    var showLines = zv >= 2;

    for (var id in cells) {
      var c = cells[id];
      var sx = (c.pos.x - 24) * cs - this.mapScrollX;
      var sy = (c.pos.y - 10) * cs - this.mapScrollY + MAP_TOP;
      if (sx + cs < 0 || sx > SCREEN_W) continue;
      if (sy + cs < MAP_TOP || sy > MAP_BOTTOM) continue;
      var baseColor = this.getCellColor(c);
      ctx.fillStyle = baseColor;
      ctx.fillRect(sx, sy, cs - gap, cs - gap);

      // 宗门格顶部加彩条
      if (c.type === 'building' && c.sect) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(sx, sy, cs - gap, 2);
      }

      if (showChar) {
        if (c.type === 'building' && c.sect) {
          // 宗门格显示简称
          var short = this._sectShortName(c.sect);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold ' + Math.max(7, cs / 3) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(short, sx + (cs - gap) / 2, sy + (cs - gap) / 2 + 4);
        } else if (c.type === 'wild') {
          // 野外格显示等级
          var lv = c.level || 1;
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = 'bold ' + Math.max(7, cs / 3) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('L' + lv, sx + (cs - gap) / 2, sy + (cs - gap) / 2 + 4);
        } else {
          // 普通建筑显示首字
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.font = Math.max(7, cs / 2.5) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(c.name.charAt(0), sx + (cs - gap) / 2, sy + (cs - gap) / 2 + 4);
        }
      } else if (zv >= 2 && c.type === 'wild' && cs >= 10) {
        // 2x/4x 时，野外格显示彩色危险点
        var lv = c.level || 1;
        ctx.fillStyle = '#fff';
        var dotR = Math.max(2, cs / 6);
        ctx.beginPath();
        ctx.arc(sx + (cs - gap) / 2, sy + (cs - gap) / 2, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (showLines) {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
      for (var id in cells) {
        var c = cells[id];
        var sx2 = (c.pos.x - 24) * cs - this.mapScrollX + cs / 2;
        var sy2 = (c.pos.y - 10) * cs - this.mapScrollY + cs / 2 + MAP_TOP;
        if (sx2 < -cs || sx2 > SCREEN_W + cs || sy2 < MAP_TOP - cs || sy2 > MAP_BOTTOM + cs) continue;
        for (var ki = 0; ki < c.connections.length; ki++) {
          var nc = cells[c.connections[ki]];
          if (!nc) continue;
          if (c.pos.x < nc.pos.x || (c.pos.x === nc.pos.x && c.pos.y < nc.pos.y)) {
            ctx.beginPath();
            ctx.moveTo(sx2, sy2);
            ctx.lineTo((nc.pos.x - 24) * cs - this.mapScrollX + cs / 2, (nc.pos.y - 10) * cs - this.mapScrollY + cs / 2 + MAP_TOP);
            ctx.stroke();
          }
        }
      }
    }

    var borderW = zv >= 2 ? 2 : 1;
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = borderW;
    for (var ki = 0; ki < cell.connections.length; ki++) {
      var nc = cells[cell.connections[ki]];
      if (!nc) continue;
      ctx.strokeRect((nc.pos.x - 24) * cs - this.mapScrollX, (nc.pos.y - 10) * cs - this.mapScrollY + MAP_TOP, cs, cs);
    }

    var px = (cell.pos.x - 24) * cs - this.mapScrollX;
    var py = (cell.pos.y - 10) * cs - this.mapScrollY + MAP_TOP;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = borderW + 1;
    ctx.strokeRect(px, py, cs, cs);

    if (this.animFrame % 40 < 20) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.arc(px + cs / 2, py + cs / 2, Math.max(2, cs / 4), 0, Math.PI * 2); ctx.fill();
    }

    // 选中格子高亮（金色脉冲边框，区别于当前格的白框）
    if (this.selectedCellId && this.selectedCellId !== cell.id) {
      var sc = cells[this.selectedCellId];
      if (sc) {
        var spx = (sc.pos.x - 24) * cs - this.mapScrollX;
        var spy = (sc.pos.y - 10) * cs - this.mapScrollY + MAP_TOP;
        // 呼吸脉冲效果
        var pulse = Math.abs(Math.sin(this.animFrame * 0.08));
        ctx.strokeStyle = 'rgba(255,215,0,' + (0.5 + pulse * 0.5) + ')';
        ctx.lineWidth = zv >= 2 ? 3 : 2;
        ctx.strokeRect(spx - 2, spy - 2, cs + 4, cs + 4);
        // 外发光
        ctx.strokeStyle = 'rgba(255,215,0,' + (pulse * 0.3) + ')';
        ctx.lineWidth = 1;
        ctx.strokeRect(spx - 4, spy - 4, cs + 8, cs + 8);
      }
    }

    if (showName) {
      var nameX = px + cs / 2, nameY = py - 3;
      if (nameY > MAP_TOP) {
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        var nameW = ctx.measureText(cell.name).width + 6;
        ctx.fillRect(nameX - nameW / 2, nameY - 11, nameW, 13);
        ctx.fillStyle = '#ffffff'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(cell.name, nameX, nameY);
      }
    }

    for (var id in cells) {
      var c = cells[id];
      var sx = (c.pos.x - 24) * cs - this.mapScrollX;
      var sy = (c.pos.y - 10) * cs - this.mapScrollY + MAP_TOP;
      if (sx + cs < 0 || sx > SCREEN_W) continue;
      if (sy + cs < MAP_TOP || sy > MAP_BOTTOM) continue;
      this.touchAreas.push({ x: sx, y: sy, w: cs, h: cs, action: 'tap_cell:' + id });
    }

    var infoY = MAP_BOTTOM;
    ctx.fillStyle = 'rgba(13,17,23,0.95)'; ctx.fillRect(0, infoY, SCREEN_W, INFO_H);
    ctx.strokeStyle = '#333355'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, infoY); ctx.lineTo(SCREEN_W, infoY); ctx.stroke();
    this.drawCellInfoBar(cell, infoY, INFO_H, D, connSet);

    // 缩放按钮：⊙ -倍率 + （右上角，避开微信关闭按钮）
    var zmY = MAP_TOP + 48; // 状态栏下方
    var x0 = SCREEN_W - 126;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    // this.roundRectPath(x0, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('\u2299', x0 + 12, zmY + 15); // ⊙ 居中
    this.touchAreas.push({ x: x0, y: zmY, w: 24, h: 20, action: 'zoom_center' });

    // this.roundRectPath(x0 + 28, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 16px sans-serif';
    ctx.fillText('\u2212', x0 + 40, zmY + 15); // - 缩小
    this.touchAreas.push({ x: x0 + 28, y: zmY, w: 24, h: 20, action: 'zoom_map:out' });

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.roundRectPath(x0 + 56, zmY, 36, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif';
    ctx.fillText(zv + 'x', x0 + 74, zmY + 14);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    // this.roundRectPath(x0 + 96, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px sans-serif';
    ctx.fillText('+', x0 + 108, zmY + 15); // 放大
    this.touchAreas.push({ x: x0 + 96, y: zmY, w: 24, h: 20, action: 'zoom_map:in' });

    // 等级图例按钮（缩放≥2时显示，左侧）
    if (zv >= 2) {
      var lgX = 8, lgY = zmY, lgW = 36, lgH = 20;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      this.roundRectPath(lgX, lgY, lgW, lgH, 4); ctx.fill();
      ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u56FE\u4F8B', lgX + lgW / 2, lgY + 14); // 图例
      this.touchAreas.push({ x: lgX, y: lgY, w: lgW, h: lgH, action: 'toggle_legend' });

      // 图例面板（点击后显示在左侧中部）
      if (this.showLegend) {
        var legX = 8, legY = lgY + lgH + 4, legW = 88, legH = 116;
        ctx.fillStyle = 'rgba(13,17,23,0.95)';
        this.roundRectPath(legX, legY, legW, legH, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
        this.roundRectPath(legX, legY, legW, legH, 6); ctx.stroke();
        var entries = [
          { color: '#2e7d32', label: '1-2 \u5B89\u5168' },
          { color: '#9e9d24', label: '3 \u9002\u4E2D' },
          { color: '#f57f17', label: '4 \u6709\u6311\u6218' },
          { color: '#e53935', label: '5 \u5371\u9669' },
          { color: '#8e24aa', label: '6 \u9AD8\u5371' },
          { color: '#880e4f', label: '7-8 \u7981\u533A' },
        ];
        for (var li = 0; li < entries.length; li++) {
          var dotX = legX + 10, dotY = legY + 14 + li * 17;
          ctx.fillStyle = entries[li].color;
          ctx.fillRect(dotX, dotY - 5, 16, 8);
          ctx.fillStyle = COLORS.textDim; ctx.font = '9px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(entries[li].label, dotX + 20, dotY + 3);
        }
        // 宗门色块说明
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(legX + 6, legY + 116, legW - 12, 1);
        ctx.fillStyle = '#FFD700'; ctx.fillRect(legX + 10, legY + 124, 10, 6);
        ctx.fillStyle = COLORS.textDim; ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('\u5B97\u95E8\u5C71\u95E8', legX + 24, legY + 130);
      }
    }

    // 选中格子信息浮层
    if (this.selectedCellId && cells[this.selectedCellId]) {
      this.drawSelectedCellPopup(cells[this.selectedCellId]);
    }

    this.drawBottomBar();
  },

  drawSelectedCellPopup: function(cell) {
    var Spawner = require('./spawner');
    var D = Game.data;
    var PW = 180, PH = 110;
    // 浮层位置：屏幕中央偏上
    var px = Math.max(8, Math.min(SCREEN_W - PW - 8, (SCREEN_W - PW) / 2));
    var py = 56 + 8;

    // 背景
    ctx.fillStyle = 'rgba(13,17,23,0.96)';
    this.roundRectPath(px, py, PW, PH, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1;
    this.roundRectPath(px, py, PW, PH, 8);
    ctx.stroke();

    // 标题
    var title = cell.name;
    if (cell.type === 'wild' && cell.level) title += ' Lv.' + cell.level;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, px + PW / 2, py + 18);

    // 类型
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '10px sans-serif';
    var tstr = cell.type === 'building' ? '建筑' : '野外';
    if (cell.biome) tstr += ' · ' + cell.biome;
    ctx.fillText(tstr, px + PW / 2, py + 33);

    // 内容摘要
    ctx.textAlign = 'left';
    var content = Spawner.getCached ? Spawner.getCached(cell.id) : null;
    if (!content && cell.type === 'wild') content = Spawner.generate(cell.id);
    var info = '';
    if (cell.type === 'wild') {
      if (content && content.monsters && content.monsters.length) info += '妖兽 ';
      if (content && content.herbs && content.herbs.length) info += '灵药 ';
      if (content && content.ores && content.ores.length) info += '灵矿 ';
      if (!info) info = '空旷区域';
    } else {
      var bf = []; var b = cell.building;
      if (b === 'plaza' || b === 'teleport_hub') { bf.push('传送'); bf.push('商店'); }
      else if (b === 'alchemy_room') bf.push('炼丹');
      else if (b === 'forge_room') bf.push('炼器');
      else if (b === 'shop') bf.push('商店');
      else if (b === 'arena') bf.push('演武');
      else if (b === 'task_hall') bf.push('任务');
      else if (b === 'gate') { bf.push('商店'); bf.push('出入'); }
      bf.push('修炼');
      info = bf.join(' · ');
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = '10px sans-serif';
    ctx.fillText(info, px + 10, py + 50);

    // 通路信息
    var cc = cell.connections ? cell.connections.length : 0;
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '10px sans-serif';
    ctx.fillText('通路: ' + cc + (cell.teleport ? '  传送' : ''), px + 10, py + 64);

    // 前往按钮
    var btnX = px + 8, btnY = py + 72, btnW = PW - 16, btnH = 26;
    var isCurrent = (Game.player && Game.player.position === cell.id);
    if (!isCurrent) {
      var canReach = Game.isReachable(cell.id);
      ctx.fillStyle = canReach ? COLORS.green : '#334455';
      this.roundRectPath(btnX, btnY, btnW, btnH, 5);
      ctx.fill();
      ctx.fillStyle = COLORS.textBright;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(canReach ? '前往此处' : '不可直达', px + PW / 2, btnY + 17);
      ctx.textAlign = 'left';
      if (canReach) {
        this.touchAreas.push({ x: btnX, y: btnY, w: btnW, h: btnH, action: 'move_to_cell:' + cell.id });
      }
    } else {
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(btnX, btnY, btnW, btnH, 5);
      ctx.fill();
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('当前位置', px + PW / 2, btnY + 17);
      ctx.textAlign = 'left';
    }
  },

  drawCellInfoBar: function(cell, y, h, D, connSet) {
    var Spawner = require('./spawner');
    var isCurrent = (Game.player && Game.player.position === cell.id);

    var dn = cell.name;
    if (cell.type === 'wild' && cell.level) dn += ' Lv.' + cell.level;
    ctx.fillStyle = COLORS.gold; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(dn, 10, y + 16);

    ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
    var ts = cell.type === 'building' ? '建筑' : '野外';
    if (cell.biome) ts += ' . ' + cell.biome;
    ctx.fillText(ts, SCREEN_W - 10, y + 16);

    var info = '';
    if (cell.type === 'wild') {
      var content = Spawner.getCached ? Spawner.getCached(cell.id) : null;
      if (!content) content = Spawner.generate(cell.id);
      if (content) {
        var p = [];
        if (content.monsters && content.monsters.length) p.push('妖兽x' + content.monsters.length);
        if (content.herbs && content.herbs.length) p.push('灵药x' + content.herbs.length);
        if (content.ores && content.ores.length) p.push('灵矿x' + content.ores.length);
        info = p.length ? p.join('  ') : '空旷区域';
      } else {
        var st = D.spawn_tables && D.spawn_tables[cell.id];
        if (st) {
          var p = [];
          if (st.monsters && st.monsters.length) p.push('有妖兽');
          if (st.herbs && st.herbs.length) p.push('有灵药');
          if (st.ores && st.ores.length) p.push('有灵矿');
          info = p.join('  ') || '空旷';
        } else { info = '空旷区域'; }
      }
      if (cell.boss) info = 'BOSS  ' + info;
      if (cell.secret) info = '秘境  ' + info;
    } else if (cell.type === 'building') {
      var bf = []; var b = cell.building;
      if (b === 'plaza' || b === 'teleport_hub') { bf.push('传送'); bf.push('商店'); }
      else if (b === 'alchemy_room') bf.push('炼丹');
      else if (b === 'forge_room') bf.push('炼器');
      else if (b === 'shop') bf.push('商店');
      else if (b === 'arena') bf.push('演武');
      else if (b === 'task_hall') bf.push('任务');
      else if (b === 'gate') { bf.push('商店'); bf.push('出入'); }
      bf.push('修炼');
      info = bf.join(' . ');
    }
    ctx.fillStyle = COLORS.text; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(info, 10, y + 34);

    var cc = cell.connections ? cell.connections.length : 0;
    var ct = '通路:' + cc;
    if (cell.teleport) ct += ' 传送';
    if (cell.sect) ct += ' ' + (D.sects[cell.sect] ? D.sects[cell.sect].name : cell.sect);
    ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(ct, 10, y + 50);

    if (isCurrent) {
      ctx.fillStyle = COLORS.panelLight;
      this.roundRectPath(SCREEN_W - 70, y + 40, 60, 22, 4); ctx.fill();
      ctx.fillStyle = COLORS.textBright; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('进入', SCREEN_W - 40, y + 55);
      this.touchAreas.push({ x: SCREEN_W - 70, y: y + 40, w: 60, h: 22, action: 'open_cell_info' });
    } else {
      var canReach = connSet && connSet[cell.id];
      ctx.fillStyle = canReach ? COLORS.green : COLORS.textDim;
      ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(canReach ? '点击前往 >' : '不可直达', SCREEN_W - 10, y + 50);
    }
  },

  // 触摸开始：只记录单指起点
  onMapTouchStart: function(touches) {
    if (touches.length === 1) {
      // touch 坐标是 CSS 像素，canvas 内部已 scale(dpr)，转为 canvas 坐标
      var cx = touches[0].x * dpr;
      var cy = touches[0].y * dpr;
      this.mapDrag = { startX: cx, startY: cy, startScrollX: this.mapScrollX, startScrollY: this.mapScrollY };
      this.touchStartPos = { x: cx, y: cy };
      this.mapDragged = false;
    } else {
      this.mapDrag = null; this.touchStartPos = null; this.mapDragged = false;
    }
    this.needsRedraw = true;
  },

  onMapTouchMove: function(touches) {
    if (touches.length === 1 && this.mapDrag) {
      var cx = touches[0].x * dpr;
      var cy = touches[0].y * dpr;
      this.lastMoveX = cx;
      this.lastMoveY = cy;
      var dx = cx - this.mapDrag.startX;
      var dy = cy - this.mapDrag.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) this.mapDragged = true;
      this.mapScrollX = this.mapDrag.startScrollX - dx;
      this.mapScrollY = this.mapDrag.startScrollY - dy;
      this.clampScroll();
      this.touchStartPos = null;
    } else {
      this.lastMoveX = null;
      this.lastMoveY = null;
    }
    this.needsRedraw = true;
  },

  // 触摸结束：滑动近距移动 + 点击选格
  onMapTouchEnd: function() {
    var SWIPE_PX = 22;
    if (this.mapDragged && this.lastMoveX !== null && Game.player) {
      var sx = this.mapDrag.startX;
      var sy = this.mapDrag.startY;
      var dx = this.lastMoveX - sx;
      var dy = this.lastMoveY - sy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= SWIPE_PX) {
        var nx = Math.round(dx / dist);
        var ny = Math.round(dy / dist);
        var curCell = Game.getCurrentCell();
        if (curCell) {
          var tx = curCell.pos.x + nx;
          var ty = curCell.pos.y + ny;
          var cells = Game.data.map.cells;
          var targetId = null;
          for (var tid in cells) {
            if (cells[tid].pos.x === tx && cells[tid].pos.y === ty) {
              targetId = tid;
              break;
            }
          }
          if (targetId && Game.isReachable(targetId)) {
            this.mapDrag = null;
            this.mapDragged = false;
            this.selectedCellId = null;
            this.needsRedraw = true;
            Game.moveTo(targetId);
            return;
          }
        }
      }
    }

    // 默认点击选格
    if (!this.mapDragged && this.touchStartPos) {
      var sx = this.touchStartPos.x;
      var sy = this.touchStartPos.y;
      var D = Game.data;
      var cs = this.cellPx();
      var cells = D.map.cells;
      var found = null;
      for (var id in cells) {
        var c = cells[id];
        var cx = (c.pos.x - 24) * cs - this.mapScrollX;
        var cy = (c.pos.y - 10) * cs - this.mapScrollY + 56;
        if (sx >= cx && sx < cx + cs && sy >= cy && sy < cy + cs) {
          found = id;
          break;
        }
      }
      if (found) {
        this.selectedCellId = (this.selectedCellId === found) ? null : found;
      } else {
        this.selectedCellId = null;
      }
    }
    this.mapDrag = null;
    this.mapDragged = false;
    this.needsRedraw = true;
  },

  // 固定级别放（+/- 按钮）
  zoomMap: function(delta) {
    var oldLevel = this.mapZoom;
    this.mapZoom = Math.max(0, Math.min(this.ZOOM_LEVELS.length - 1, this.mapZoom + delta));
    if (this.mapZoom === oldLevel) return;
    var oldCs = this.MAP_BASE * this.ZOOM_LEVELS[oldLevel];
    var newCs = this.cellPx();
    var cx = SCREEN_W / 2;
    var cy = 56 + (SCREEN_H - 56 - 50 - 80) / 2; // 地图区域中心
    this.mapScrollX = cx - (cx + this.mapScrollX) * (newCs / oldCs);
    this.mapScrollY = cy - (cy + this.mapScrollY) * (newCs / oldCs);
    // 但我们的 sy 公式是 (wy-10)*cs - scrollY + 56，所以 scrollY 的参考原点不同
    // 简化：用世界坐标不变性重新计算
    // 缩放前世界中心: scrollX = sx, scrollY = sy
    // 屏幕中心对应的世界坐标: wx = (cx + sx) / oldCs + 24, wy = ((cy - 56) + sy) / oldCs + 10
    var worldCX = (cx + this.mapScrollX) / oldCs + 24;
    var worldCY = ((cy - 56) + this.mapScrollY) / oldCs + 10;
    // 缩放后要保持同一世界坐标在屏幕中心
    this.mapScrollX = (worldCX - 24) * newCs - cx;
    this.mapScrollY = (worldCY - 10) * newCs - (cy - 56);
    this.clampScroll();
    this.needsRedraw = true;
  },

  // ========== 通用绘制方法 ==========

  // 圆角矩形路径（微信小游戏无roundRect）
  roundRectPath: function(x, y, w, h, r) {
    r = r || 0;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  },

  // 绘制按钮
  drawButton: function(text, cx, cy, w, h, action) {
    var bx = cx - w / 2;
    var by = cy - h / 2;
    
    ctx.fillStyle = COLORS.panelLight;
    this.roundRectPath(bx, by, w, h, 6);
    ctx.fill();
    
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    this.roundRectPath(bx, by, w, h, 6);
    ctx.stroke();
    
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy);
    
    if (action) {
      this.touchAreas.push({ x: bx, y: by, w: w, h: h, action: action });
    }
  },

  // ========== 状态栏（HP/MP/名称/境界）==========
  drawStatusBar: function() {
    var p = Game.player;
    if (!p) return;
    
    var D = Game.data;
    var realm = D.realms[p.realm];
    var sect = D.sects[p.sect];
    
    // 背景
    ctx.fillStyle = 'rgba(22,33,62,0.95)';
    ctx.fillRect(0, 0, SCREEN_W, 56);
    
    // 左侧：宗门图标 + 名称
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    if (sect) {
      ctx.fillStyle = COLORS.gold;
      ctx.fillText(sect.icon + ' ' + p.name, 10, 18);
    } else {
      ctx.fillStyle = COLORS.text;
      ctx.fillText(p.name, 10, 18);
    }
    
    // 境界
    ctx.fillStyle = COLORS.purple;
    ctx.font = '11px sans-serif';
    if (realm) {
      ctx.fillText(realm.name, 10, 34);
    }
    
    // HP条
    var barY = 42;
    var barH = 8;
    var barW = (SCREEN_W - 20) / 2 - 50;
    
    ctx.fillStyle = '#333355';
    ctx.fillRect(10, barY, barW, barH);
    ctx.fillStyle = COLORS.hp;
    var hpW = Math.max(0, (p.hp / p.maxHp) * barW);
    ctx.fillRect(10, barY, hpW, barH);
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(Utils.formatNum(p.hp) + '/' + Utils.formatNum(p.maxHp), 12, barY + 6);
    
    // MP条
    var mpX = 10 + barW + 5;
    ctx.fillStyle = '#333355';
    ctx.fillRect(mpX, barY, barW, barH);
    ctx.fillStyle = COLORS.mp;
    var mpW = Math.max(0, (p.mp / p.maxMp) * barW);
    ctx.fillRect(mpX, barY, mpW, barH);
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '9px sans-serif';
    ctx.fillText(Utils.formatNum(p.mp) + '/' + Utils.formatNum(p.maxMp), mpX + 2, barY + 6);
    // 右侧：灵石 + 经验 + 进入按钮
    var rightX = SCREEN_W - 10;
    ctx.fillStyle = COLORS.gold;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('灵石:' + Utils.formatNum(p.spiritStones || 0), rightX, 20);
    ctx.fillStyle = COLORS.purple;
    ctx.fillText('EXP:' + Utils.formatNum(p.exp || 0), rightX, 34);
    

  },

    // ========== 底部导航栏 ==========
  drawBottomBar: function() {
    var btnW = (SCREEN_W - 10) / 5;
    var btnH = 44;
    var y = SCREEN_H - 50;
    
    ctx.fillStyle = 'rgba(22,33,62,0.95)';
    ctx.fillRect(0, y, SCREEN_W, 50);
    
    var buttons = [
      { icon: '🎒', name: '背包', action: 'inventory' },
      { icon: '👤', name: '角色', action: 'character' },
      { icon: '⚡', name: '技能', action: 'skills' },
      { icon: '🧘', name: '修炼', action: 'cultivation' },
      { icon: '🌀', name: '传送', action: 'teleport' }
    ];
    
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var x = 5 + i * btnW;
      var isActive = (this.currentScreen === btn.action);
      
      if (isActive) {
        ctx.fillStyle = COLORS.panelLight;
        this.roundRectPath(x, y + 3, btnW - 2, btnH, 4);
        ctx.fill();
      }
      
      ctx.fillStyle = isActive ? COLORS.textBright : COLORS.text;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(btn.icon, x + btnW / 2, y + 20);
      
      ctx.font = '10px sans-serif';
      ctx.fillText(btn.name, x + btnW / 2, y + 36);
      
      this.touchAreas.push({ x: x, y: y + 3, w: btnW - 2, h: btnH, action: btn.action });
    }
  },

  // ========== 格子详情画面 ==========
  // ========== 地块详情界面 ==========
  drawCellInfo: function() {
    var cell = Game.getCurrentCell();
    if (!cell) return;
    var D = Game.data;
    var Spawner = require('./spawner');
    this.touchAreas = []; // 重置触摸区

    // --- 背景（保证完整覆盖）---
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // --- 顶部横条：返回 + 标题 + 空白 ---
    ctx.fillStyle = 'rgba(22,33,62,0.97)';
    ctx.fillRect(0, 0, SCREEN_W, 52);

    // 返回按钮（左上）
    ctx.fillStyle = COLORS.panelLight;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.fill();
    ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.stroke();
    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('< 返回', 34, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.touchAreas.push({ x: 8, y: 8, w: 52, h: 36, action: 'back_map' });

    // 标题（居中）
    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cell.name, SCREEN_W / 2, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // 副标题行
    var subY = 54;
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0, subY, SCREEN_W, 24);
    ctx.fillStyle = COLORS.textDim; ctx.font = '11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var subParts = [];
    if (cell.type === 'building') subParts.push('建筑');
    else subParts.push('野外');
    if (cell.biome) subParts.push(cell.biome);
    if (cell.boss) subParts.push('BOSS');
    if (cell.secret) subParts.push('秘境');

    // 等级彩色标签（野外格才显示），放在右上角
    if (cell.type === 'wild' && cell.level) {
      var lv = cell.level;
      var dangerLabel = lv >= 7 ? '\u5371\u9669\u533A' : lv >= 5 ? '\u9A0E\u9669' : lv >= 3 ? '\u9002\u4E2D' : '\u5B89\u5168';
      var dangerColor = lv >= 7 ? '#880e4f' : lv >= 5 ? '#e53935' : lv >= 3 ? '#f57f17' : '#2e7d32';
      ctx.fillStyle = dangerColor;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Lv.' + lv + ' ' + dangerLabel, SCREEN_W - 12, subY + 15);
      ctx.textAlign = 'left';
    }
    ctx.fillText(subParts.join('  ·  '), SCREEN_W / 2, subY + 15);
    ctx.textAlign = 'left';

    // --- 底部固定操作区 ---
    var BTN_H = 44;
    var BTN_Y = SCREEN_H - 50;
    ctx.fillStyle = 'rgba(22,33,62,0.97)';
    ctx.fillRect(0, BTN_Y - 6, SCREEN_W, BTN_H + 12);

    if (cell.type === 'wild') {
      var padX = 12;
      var gap = 8;
      var sel = this.selectedResource;

      // 提前获取怪物列表，用于判断是否显示"快速挑战"
      var mc = this._cellContent;
      var hasMonsters = !!(mc && mc.monsters && mc.monsters.length > 0);

      if (sel) {
        var bw2 = (SCREEN_W - padX * 2 - gap) / 2;
        var bx1 = padX;
        var bx2 = padX + bw2 + gap;

        // 采集该资源（绿色）
        var selItem = D.items[sel.id];
        var selName = selItem ? selItem.name : '资源';
        ctx.fillStyle = COLORS.green;
        this.roundRectPath(bx1, BTN_Y, bw2, BTN_H, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        this.roundRectPath(bx1, BTN_Y, bw2, BTN_H, 7); ctx.fill();
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('采集 ' + selName, bx1 + bw2 / 2, BTN_Y + 17);
        ctx.font = '9px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillText('持续掉落', bx1 + bw2 / 2, BTN_Y + 32);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        this.touchAreas.push({ x: bx1, y: BTN_Y, w: bw2, h: BTN_H, action: 'start_gather' });

        // 快速挑战（有怪时才显示）
        if (hasMonsters) {
          ctx.fillStyle = '#c0392b';
          this.roundRectPath(bx2, BTN_Y, bw2, BTN_H, 7); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          this.roundRectPath(bx2, BTN_Y, bw2, BTN_H, 7); ctx.fill();
          ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('快速挑战', bx2 + bw2 / 2, BTN_Y + 22);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          this.touchAreas.push({ x: bx2, y: BTN_Y, w: bw2, h: BTN_H, action: 'quick_battle' });
        }

      } else {
        var bw3 = (SCREEN_W - padX * 2 - gap * 2) / 3;
        var bx1 = padX;
        var bx2 = padX + bw3 + gap;
        var bx3 = padX + (bw3 + gap) * 2;

        // 快速采集（绿色/灰色）
        var now = Utils.now();
        var qEnd = Game.player.quickGatherCooldown || 0;
        var onCooldown = now < qEnd;
        var remaining = onCooldown ? Math.ceil(qEnd - now) : 0;
        var coolMin = onCooldown ? Math.floor(remaining / 60) : 0;
        var coolSec = onCooldown ? (remaining % 60) : 0;
        var btnText = onCooldown ? ('冷却 ' + (coolMin > 0 ? coolMin + 'm' : '') + coolSec + 's') : '快速采集';
        ctx.fillStyle = onCooldown ? '#555555' : COLORS.green;
        this.roundRectPath(bx1, BTN_Y, bw3, BTN_H, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        this.roundRectPath(bx1, BTN_Y, bw3, BTN_H, 7); ctx.fill();
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(btnText, bx1 + bw3 / 2, BTN_Y + 22);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        this.touchAreas.push({ x: bx1, y: BTN_Y, w: bw3, h: BTN_H, action: onCooldown ? '' : 'quick_gather' });

        // 深度采集（青色）
        ctx.fillStyle = '#16a085';
        this.roundRectPath(bx2, BTN_Y, bw3, BTN_H, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        this.roundRectPath(bx2, BTN_Y, bw3, BTN_H, 7); ctx.fill();
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('深度采集', bx2 + bw3 / 2, BTN_Y + 22);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        this.touchAreas.push({ x: bx2, y: BTN_Y, w: bw3, h: BTN_H, action: 'deep_gather_herb' });

        // 快速挑战（有怪时才显示）
        if (hasMonsters) {
          ctx.fillStyle = '#c0392b';
          this.roundRectPath(bx3, BTN_Y, bw3, BTN_H, 7); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          this.roundRectPath(bx3, BTN_Y, bw3, BTN_H, 7); ctx.fill();
          ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('快速挑战', bx3 + bw3 / 2, BTN_Y + 22);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          this.touchAreas.push({ x: bx3, y: BTN_Y, w: bw3, h: BTN_H, action: 'quick_battle' });
        }
      }

    } else {
      ctx.fillStyle = COLORS.textDim; ctx.font = '12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('请选择上方功能', SCREEN_W / 2, BTN_Y + BTN_H / 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // --- 内容区（可滚动占满中间）---
    var contentTop = subY + 24;
    var contentBot = BTN_Y - 6;
    var contentH = contentBot - contentTop;
    var pad = 12;
    var cardW = SCREEN_W - pad * 2;
    var y = contentTop + 10;

    if (cell.type === 'wild') {
      // ===== 怪物卡片 =====
      // 优先使用缓存的内容，避免重新生成导致资源ID变化
      var content = null;
      if (this._cellContent && this._lastCellId === cell.id) {
        content = this._cellContent;
      } else {
        // 使用 getContent 过滤已采集/已击败的资源
        content = Spawner.getContent(cell.id);
        if (!content) content = Spawner.generate(cell.id);
        this._lastCellId = cell.id;
        this._cellContent = content;
      }

      var monsterList = content && content.monsters ? content.monsters : [];
      if (monsterList.length > 0) {
        // 卡片标题
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.fillText('妖兽出没', pad, y + 12);
        y += 22;

        // 每只怪物一行卡片
        var pLevel = Game.player ? (D.realms[Game.player.realm] ? D.realms[Game.player.realm].level : 1) : 1;
        for (var mi = 0; mi < monsterList.length; mi++) {
          var mDef = D.monsters[monsterList[mi].id];
          if (!mDef) continue;
          var minL = mDef.minLevel || 1;
          var maxL = mDef.maxLevel || minL;
          var avgL = Math.round((minL + maxL) / 2);
          var danger = avgL > pLevel + 3 ? 2 : (avgL > pLevel + 1 ? 1 : 0);
          var dangerColor = danger === 2 ? COLORS.red : (danger === 1 ? COLORS.gold : COLORS.green);
          var dangerTxt = danger === 2 ? '危险' : (danger === 1 ? '注意' : '安全');
          var mCardH = 36;

          ctx.fillStyle = COLORS.panel;
          this.roundRectPath(pad, y, cardW, mCardH, 6); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
          this.roundRectPath(pad, y, cardW, mCardH, 6); ctx.stroke();

          // 名字
          ctx.fillStyle = COLORS.text; ctx.font = '13px sans-serif';
          ctx.fillText(mDef.name, pad + 10, y + 14);
          // 等级
          ctx.fillStyle = COLORS.textDim; ctx.font = '11px sans-serif';
          ctx.fillText('Lv.' + minL + '-' + maxL, pad + 10, y + 28);
          // 危险度 + 挑战按钮
          ctx.fillStyle = dangerColor; ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(dangerTxt, SCREEN_W - pad - 78, y + 22);
          // 挑战按钮（小）
          ctx.fillStyle = '#c0392b';
          this.roundRectPath(SCREEN_W - pad - 70, y + 4, 60, 28, 4); ctx.fill();
          ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('挑战', SCREEN_W - pad - 40, y + 21);
          ctx.textAlign = 'left';

          // 点击整个卡片区域进入手动战斗
          this.touchAreas.push({ x: pad, y: y, w: cardW, h: mCardH, action: 'attack_monster:' + mi });

          y += mCardH + 6;
          if (y > contentBot - 40) break; // 防止溢出
        }
      }

      // ===== 采集卡片 =====
      var herbs = content && content.herbs ? content.herbs : [];
      var ores = content && content.ores ? content.ores : [];
      if (herbs.length > 0 || ores.length > 0) {
        // 分栏标题
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.fillText('可采集资源', pad, y + 12);
        y += 22;

        // 灵药区
        if (herbs.length > 0) {
          ctx.fillStyle = COLORS.green; ctx.font = 'bold 11px sans-serif';
          ctx.fillText('灵药（点击选中）', pad, y + 10);
          y += 18;
          var hCol = 2;
          var hCellW = (cardW - 6) / hCol;
          var hCellH = 34;
          var sel = this.selectedResource;
          for (var hi = 0; hi < herbs.length; hi++) {
            var hDef = D.items[herbs[hi].id];
            if (!hDef) continue;
            var hColIdx = hi % hCol;
            var hRow = Math.floor(hi / hCol);
            var hx = pad + hColIdx * (hCellW + 6);
            var hy = y + hRow * (hCellH + 4);

            var isSel = sel && sel.type === 'herb' && sel.id === herbs[hi].id;
            ctx.fillStyle = isSel ? '#2a4a2a' : '#1a2a1a';
            this.roundRectPath(hx, hy, hCellW, hCellH, 4); ctx.fill();
            if (isSel) {
              ctx.strokeStyle = COLORS.green; ctx.lineWidth = 2;
              this.roundRectPath(hx, hy, hCellW, hCellH, 4); ctx.stroke();
              ctx.lineWidth = 1;
            }
            ctx.fillStyle = COLORS.green; ctx.font = '11px sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(hDef.name, hx + 8, hy + hCellH / 2);
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            this.touchAreas.push({ x: hx, y: hy, w: hCellW, h: hCellH, action: 'select_resource:herb:' + herbs[hi].id });

            if (y + (hRow + 1) * (hCellH + 4) > contentBot - 10) break;
          }
          var hRows = Math.ceil(herbs.length / hCol);
          y += hRows * (hCellH + 4) + 10;
        }

        // 灵矿区
        if (ores.length > 0 && y < contentBot - 40) {
          ctx.fillStyle = COLORS.blue; ctx.font = 'bold 11px sans-serif';
          ctx.fillText('灵矿（点击选中）', pad, y + 10);
          y += 18;
          var oCol = 2;
          var oCellW = (cardW - 6) / oCol;
          var oCellH = 34;
          for (var oi = 0; oi < ores.length; oi++) {
            var oDef = D.items[ores[oi].id];
            if (!oDef) continue;
            var oColIdx = oi % oCol;
            var oRow = Math.floor(oi / oCol);
            var ox = pad + oColIdx * (oCellW + 6);
            var oy = y + oRow * (oCellH + 4);

            var isOSel = sel && sel.type === 'ore' && sel.id === ores[oi].id;
            ctx.fillStyle = isOSel ? '#2a2a4a' : '#1a1a2a';
            this.roundRectPath(ox, oy, oCellW, oCellH, 4); ctx.fill();
            if (isOSel) {
              ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 2;
              this.roundRectPath(ox, oy, oCellW, oCellH, 4); ctx.stroke();
              ctx.lineWidth = 1;
            }
            ctx.fillStyle = COLORS.blue; ctx.font = '11px sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(oDef.name, ox + 8, oy + oCellH / 2);
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            this.touchAreas.push({ x: ox, y: oy, w: oCellW, h: oCellH, action: 'select_resource:ore:' + ores[oi].id });

            if (y + (oRow + 1) * (oCellH + 4) > contentBot - 10) break;
          }
          var oRows = Math.ceil(ores.length / oCol);
          y += oRows * (oCellH + 4) + 10;
        }
      }

      // ===== 空区域提示 =====
      if (monsterList.length === 0 && herbs.length === 0 && ores.length === 0) {
        ctx.fillStyle = COLORS.textDim; ctx.font = '13px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('此地空旷，无可探索内容', SCREEN_W / 2, contentTop + contentH / 2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }

    } else {
      // ===== 建筑格：功能网格 =====
      var building = cell.building;
      var funcs = [];
      // 公共区域
      if (building === 'plaza' || building === 'teleport_hub' || building === 'sect_gate') {
        funcs.push({ name: '商店', icon: '\u{1F3EA}', action: 'open_shop' });
        funcs.push({ name: '传送', icon: '\u{1F300}', action: 'open_teleport' });
      }
      if (building === 'teleport_point') {
        funcs.push({ name: '传送', icon: '\u{1F300}', action: 'open_teleport' });
      }
      // 炼丹房
      if (building === 'alchemy') {
        funcs.push({ name: '炼丹', icon: '\u2697', action: 'open_crafting' });
      }
      // 锻造坊
      if (building === 'forge') {
        funcs.push({ name: '炼器', icon: '\u{1F528}', action: 'open_crafting' });
      }
      // 演武场
      if (building === 'arena') {
        funcs.push({ name: '演武', icon: '\u2694', action: 'quick_battle' });
        funcs.push({ name: '学习技能', icon: '\u{1F4DA}', action: 'skill_learn' });
      }
      // 任务堂
      if (building === 'task_hall') {
        funcs.push({ name: '任务', icon: '\u{1F4DC}', action: 'open_quests' });
      }
      // 仓库
      if (building === 'storage') {
        funcs.push({ name: '仓库', icon: '\u{1F4E6}', action: 'open_inventory' });
      }
      // 灵园
      if (building === 'garden') {
        funcs.push({ name: '灵园采集', icon: '\u{1F33F}', action: 'quick_gather' });
      }
      // 特殊建筑
      if (building === 'special_cultivate') {
        funcs.push({ name: '悟道修炼', icon: '\u{1F9D8}', action: 'open_cultivate' });
      }
      if (building === 'special_tribulation') {
        funcs.push({ name: '渡劫突破', icon: '\u26A1', action: 'breakthrough' });
      }
      if (building === 'special_enlighten') {
        funcs.push({ name: '悟道', icon: '\u{1F4A0}', action: 'open_cultivate' });
      }
      if (building === 'special_trial') {
        funcs.push({ name: '试炼', icon: '\u{1F3AF}', action: 'quick_battle' });
      }
      if (building === 'special_secret') {
        funcs.push({ name: '秘境探索', icon: '\u{1F5DD}', action: 'deep_gather_herb' });
      }
      if (building === 'special_dual') {
        funcs.push({ name: '双修', icon: '\u{1F525}', action: 'open_cultivate' });
      }
      if (building === 'special_batch_forge') {
        funcs.push({ name: '批量锻造', icon: '\u{1F528}', action: 'open_crafting' });
      }
      if (building === 'special_poison') {
        funcs.push({ name: '毒术修炼', icon: '\u{1F976}', action: 'open_cultivate' });
      }
      if (building === 'special_poison_forge') {
        funcs.push({ name: '炼毒', icon: '\u2697', action: 'open_crafting' });
      }
      // 通用：所有建筑都有修炼
      funcs.push({ name: '修炼', icon: '\u{1F9D8}', action: 'open_cultivate' });

      if (funcs.length > 0) {
        ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 12px sans-serif';
        ctx.fillText('可用功能', pad, y + 12);
        y += 22;

        var fCol = 3;
        var fCellW = (cardW - (fCol - 1) * 8) / fCol;
        var fCellH = 60;
        for (var fi = 0; fi < funcs.length; fi++) {
          var fColIdx = fi % fCol;
          var fRow = Math.floor(fi / fCol);
          var fx2 = pad + fColIdx * (fCellW + 8);
          var fy = y + fRow * (fCellH + 8);
          if (fy + fCellH > contentBot - 10) break;

          ctx.fillStyle = COLORS.panel;
          this.roundRectPath(fx2, fy, fCellW, fCellH, 8); ctx.fill();
          ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1;
          this.roundRectPath(fx2, fy, fCellW, fCellH, 8); ctx.stroke();

          ctx.fillStyle = COLORS.textBright; ctx.font = '18px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(funcs[fi].icon, fx2 + fCellW / 2, fy + 22);
          ctx.fillStyle = COLORS.text; ctx.font = '12px sans-serif';
          ctx.fillText(funcs[fi].name, fx2 + fCellW / 2, fy + 44);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

          this.touchAreas.push({ x: fx2, y: fy, w: fCellW, h: fCellH, action: funcs[fi].action });
        }
      } else {
        ctx.fillStyle = COLORS.textDim; ctx.font = '13px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('此处暂无功能', SCREEN_W / 2, contentTop + contentH / 2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }
    }

    // 随机事件弹窗（在地图上方显示）
    this.drawEventPopup();
  },

  // ========== 随机事件弹窗 ==========
  drawEventPopup: function() {
    if (!eventPopup || !eventPopup.msg) return;

    // 有 choices 的事件：弹窗保持，等玩家点击
    if (eventPopup.choices && eventPopup.choices.length > 0) {
      this._drawEventChoicePopup();
      return;
    }

    // 无 choices 的事件：4秒自动消失
    var age = Utils.now() - eventPopupTime;
    if (age > 4000) { eventPopup = null; return; }

    var alpha = age < 500 ? age / 500 : (age > 3000 ? (4000 - age) / 1000 : 1);
    alpha = Math.max(0, Math.min(1, alpha));

    var boxW = SCREEN_W - 40;
    var boxH = 70;
    var bx = 20;
    var by = 90;

    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = '#1a1a2e';
    this.roundRectPath(bx, by, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    this.roundRectPath(bx, by, boxW, boxH, 10);
    ctx.stroke();
    ctx.globalAlpha = 1;

    var typeLabel = '';
    var typeColor = '#AAAAAA';
    if (eventPopup.type === 'gift') { typeLabel = '\uD83C\uDF1F 奇遇'; typeColor = '#FFD700'; }
    else if (eventPopup.type === 'beast_tide') { typeLabel = '\u2694\uFE0F 妖兽潮'; typeColor = '#F44336'; }
    else if (eventPopup.type === 'wanderer') { typeLabel = '\uD83D\uDC64 修士'; typeColor = '#2196F3'; }
    else if (eventPopup.type === 'ruin') { typeLabel = '\uD83C\uDFDA\uFE0F 古修洞府'; typeColor = '#9C27B0'; }
    else if (eventPopup.type === 'storm') { typeLabel = '\u26C8\uFE0F 天劫'; typeColor = '#FF9800'; }
    else if (eventPopup.type === 'vein') { typeLabel = '\uD83D\uDCB0 灵脉'; typeColor = '#4CAF50'; }
    else if (eventPopup.type === 'poison') { typeLabel = '\u2620\uFE0F 毒瘴'; typeColor = '#8BC34A'; }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = typeColor;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(typeLabel, bx + 12, by + 20);

    ctx.fillStyle = COLORS.textBright;
    ctx.font = '13px sans-serif';
    var msg = eventPopup.msg;
    var maxW = boxW - 24;
    if (ctx.measureText(msg).width > maxW) {
      var truncated = msg;
      while (ctx.measureText(truncated + '...').width > maxW && truncated.length > 0) {
        truncated = truncated.slice(0, -1);
      }
      msg = truncated + '...';
    }
    ctx.fillText(msg, bx + 12, by + 44);

    var barW = (boxW - 24) * (1 - age / 4000);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(bx + 12, by + boxH - 10, boxW - 24, 4);
    ctx.fillStyle = typeColor;
    ctx.fillRect(bx + 12, by + boxH - 10, barW, 4);

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  },

  // 有 choices 的事件：按钮交互弹窗
  _drawEventChoicePopup: function() {
    var ev = eventPopup;
    var bx = 20;
    var by = 80;
    var boxW = SCREEN_W - 40;
    var boxH = 120;

    // 半透明遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    ctx.fillStyle = '#1a1a2e';
    this.roundRectPath(bx, by, boxW, boxH, 12);
    ctx.fill();
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    this.roundRectPath(bx, by, boxW, boxH, 12);
    ctx.stroke();

    // 标题
    var typeLabel = ev.type === 'wanderer' ? '\uD83D\uDC64 云游修士' : '\uD83C\uDFDA\uFE0F 奇遇';
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(typeLabel, bx + 14, by + 24);

    // 消息
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '13px sans-serif';
    ctx.fillText(ev.msg, bx + 14, by + 50);

    // 按钮
    var btnW = (boxW - 40) / ev.choices.length;
    for (var i = 0; i < ev.choices.length; i++) {
      var btnX = bx + 14 + i * (btnW + 12);
      var btnY = by + boxH - 42;
      var btnH = 32;
      var isAccept = (ev.choices[i] === '切磋' || ev.choices[i] === '进入');
      ctx.fillStyle = isAccept ? '#1a6b3a' : '#444';
      this.roundRectPath(btnX, btnY, btnW, btnH, 6);
      ctx.fill();
      ctx.fillStyle = COLORS.textBright;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ev.choices[i], btnX + btnW / 2, btnY + btnH / 2 + 4);
      this.touchAreas.push({ x: btnX, y: btnY, w: btnW, h: btnH, action: 'event_choice:' + i });
    }
    ctx.textAlign = 'left';
  },

  // ========== 战斗画面 ==========
  drawBattle: function() {
    var Battle = require('./battle');
    var state = Battle.getState();
    var D = Game.data;
    
    // 背景
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 敌人区域
    var y = 60;
    ctx.fillStyle = COLORS.panel;
    this.roundRectPath(10, y, SCREEN_W - 20, 120, 8);
    ctx.fill();
    
    y += 15;
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('【敌人】', 20, y);
    y += 25;
    
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      ctx.fillStyle = e.alive ? COLORS.text : COLORS.textDim;
      ctx.font = '13px sans-serif';
      ctx.fillText(e.name, 25, y);
      
      if (e.alive) {
        // HP条
        ctx.fillStyle = '#333355';
        ctx.fillRect(120, y - 10, 150, 12);
        ctx.fillStyle = COLORS.hp;
        var ew = Math.max(0, (e.hp / e.maxHp) * 150);
        ctx.fillRect(120, y - 10, ew, 12);
        ctx.fillStyle = COLORS.text;
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(e.hp + '/' + e.maxHp, 270, y);
        ctx.textAlign = 'left';
      }
      y += 22;
    }
    
    // 玩家状态区
    y = 190;
    ctx.fillStyle = COLORS.panel;
    this.roundRectPath(10, y, SCREEN_W - 20, 100, 8);
    ctx.fill();
    
    y += 15;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(Game.player.name, 20, y);
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px sans-serif';
    y += 20;
    
    // HP
    ctx.fillStyle = COLORS.hp;
    ctx.fillRect(20, y, 120, 14);
    ctx.fillStyle = COLORS.hp;
    var pw = Math.max(0, (state.player.hp / state.player.maxHp) * 120);
    ctx.fillRect(20, y, pw, 14);
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.player.hp + '/' + state.player.maxHp, 80, y + 11);
    
    // MP
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.mp;
    ctx.fillRect(150, y, 100, 14);
    ctx.fillStyle = COLORS.mp;
    var mw = Math.max(0, (state.player.mp / state.player.maxMp) * 100);
    ctx.fillRect(150, y, mw, 14);
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.player.mp + '/' + state.player.maxMp, 200, y + 11);
    ctx.textAlign = 'left';
    
    // 战斗日志
    y = 300;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(10, y, SCREEN_W - 20, 120);
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '11px sans-serif';
    for (var i = 0; i < Math.min(8, state.log.length); i++) {
      ctx.fillText(state.log[state.log.length - 1 - i], 15, y + 110 - i * 13);
    }
    
    // 自动战斗开关 + 技能按钮 + 逃跑按钮
    y = 430;

    // 自动战斗开关（左上）
    var autoOn = state.autoBattle;
    ctx.fillStyle = autoOn ? COLORS.green : '#444466';
    this.roundRectPath(15, y, 80, 28, 4); ctx.fill();
    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(autoOn ? '自动:开' : '自动:关', 55, y + 14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.touchAreas.push({ x: 15, y: y, w: 80, h: 28, action: 'toggle_auto_battle' });

    // 战斗加速按钮（自动战斗时显示）
    if (autoOn) {
      var spdOn = state.battleSpeed === 2;
      ctx.fillStyle = spdOn ? COLORS.orange : '#444466';
      this.roundRectPath(105, y, 60, 28, 4); ctx.fill();
      ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(spdOn ? '加速' : '常速', 135, y + 14);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      this.touchAreas.push({ x: 105, y: y, w: 60, h: 28, action: 'toggle_battle_speed' });
    }

    // 逃跑按钮（右侧）
    ctx.fillStyle = COLORS.panelLight;
    this.roundRectPath(SCREEN_W - 85, y, 70, 28, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = '11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('逃跑', SCREEN_W - 50, y + 14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.touchAreas.push({ x: SCREEN_W - 85, y: y, w: 70, h: 28, action: 'battle_flee' });

    y += 38;
    // 技能按钮
    var skills = Game.player.skills || ['basic_strike'];
    var btnW = Math.min(80, (SCREEN_W - 30) / Math.min(4, skills.length));

    for (var i = 0; i < Math.min(4, skills.length); i++) {
      var sk = D.skills[skills[i]];
      if (!sk) continue;
      var bx = 15 + i * (btnW + 5);
      
      ctx.fillStyle = Game.player.mp >= (sk.mpCost || 0) ? COLORS.panelLight : '#333355';
      this.roundRectPath(bx, y, btnW, 50, 6);
      ctx.fill();
      
      ctx.fillStyle = Game.player.mp >= (sk.mpCost || 0) ? COLORS.textBright : COLORS.textDim;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sk.name, bx + btnW / 2, y + 20);
      ctx.font = '9px sans-serif';
      ctx.fillText('MP:' + (sk.mpCost || 0), bx + btnW / 2, y + 35);
      
      if (Game.player.mp >= (sk.mpCost || 0)) {
        this.touchAreas.push({ x: bx, y: y, w: btnW, h: 50, action: 'use_skill:' + skills[i] });
      }
    }
    
    // 战斗结束提示
    if (state.result) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      if (state.result === 'win') {
        ctx.fillText('战斗胜利！', SCREEN_W / 2, SCREEN_H / 2 - 30);
      } else if (state.result === 'lose') {
        ctx.fillText('战斗失败...', SCREEN_W / 2, SCREEN_H / 2 - 30);
      } else {
        ctx.fillText('成功逃脱', SCREEN_W / 2, SCREEN_H / 2 - 30);
      }
      
      this.drawButton('确定', SCREEN_W / 2, SCREEN_H / 2 + 20, 140, 44, 'battle_end');
    }
  },

  // ========== 采集界面（逐秒掉落+耐久模式）==========
  drawGathering: function() {
    var Gathering = require('./gathering');
    var D = Game.data;
    this.touchAreas = [];

    // 背景
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // --- 顶部栏 ---
    ctx.fillStyle = 'rgba(22,33,62,0.97)';
    ctx.fillRect(0, 0, SCREEN_W, 52);
    ctx.fillStyle = COLORS.panelLight;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.fill();
    ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.stroke();
    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('< 中断', 34, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.touchAreas.push({ x: 8, y: 8, w: 52, h: 36, action: 'cancel_gather' });

    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('采集中', SCREEN_W / 2, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    var y = 70;

    if (Gathering.done) {
      // ===== 采集完成 =====
      ctx.fillStyle = COLORS.gold; ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('采集完成！', SCREEN_W / 2, y);
      y += 35;

      // 奖励面板
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(16, y, SCREEN_W - 32, 160, 8); ctx.fill();
      var ry = y + 15;
      ctx.fillStyle = COLORS.green; ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left'; ctx.fillText('获得物品：', 26, ry);
      ry += 22;

      // 合并显示结果
      var merged = {};
      for (var ri = 0; ri < Gathering.results.length; ri++) {
        var r = Gathering.results[ri];
        if (!merged[r.id]) merged[r.id] = 0;
        merged[r.id] += r.count;
      }
      for (var id in merged) {
        var it = D.items[id];
        if (!it) continue;
        ctx.fillStyle = COLORS.text; ctx.font = '13px sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(it.name + ' x' + merged[id], 30, ry);
        ry += 20;
        if (ry > y + 140) break;
      }
      y += 175;

      // 完成按钮
      ctx.fillStyle = COLORS.green;
      this.roundRectPath(40, y, SCREEN_W - 80, 50, 8); ctx.fill();
      ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('返回', SCREEN_W / 2, y + 25);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      this.touchAreas.push({ x: 40, y: y, w: SCREEN_W - 80, h: 50, action: 'confirm_gather_done' });

    } else if (Gathering.active) {
      // ===== 采集中 =====
      var item = D.items[Gathering.targetId];
      var itemName = item ? item.name : '未知物品';
      var itemColor = Gathering.targetType === 'ore' ? COLORS.blue : COLORS.green;
      var isInterrupted = Gathering.interrupted;

      // 物品卡片（带耐久条）
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(16, y, SCREEN_W - 32, 70, 8); ctx.fill();
      ctx.fillStyle = itemColor; ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(itemName, SCREEN_W / 2, y + 22);
      ctx.fillStyle = COLORS.textDim; ctx.font = '12px sans-serif';
      ctx.fillText(Gathering.targetType === 'herb' ? '灵药' : '灵矿', SCREEN_W / 2, y + 40);

      // 耐久条
      var duraRatio = Gathering.targetDura / Gathering.targetMaxDura;
      var duraW = SCREEN_W - 64;
      ctx.fillStyle = '#2a2a4a';
      ctx.fillRect(16, y + 52, duraW, 10);
      ctx.fillStyle = duraRatio > 0.3 ? itemColor : COLORS.red;
      ctx.fillRect(16, y + 52, duraW * duraRatio, 10);
      ctx.fillStyle = COLORS.textDim; ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('耐久 ' + Gathering.targetDura + '/' + Gathering.targetMaxDura, SCREEN_W / 2, y + 60);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      y += 85;

      // 采集中旋转动画（简单）
      var animPhase = (this.animFrame % 60) / 60;
      ctx.save();
      ctx.translate(SCREEN_W / 2, y + 20);
      ctx.rotate(animPhase * Math.PI * 2);
      ctx.strokeStyle = itemColor; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COLORS.text; ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('采集中...', SCREEN_W / 2, y + 42);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      y += 55;

      // 实时掉落日志
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(16, y, SCREEN_W - 32, 150, 8); ctx.fill();
      ctx.fillStyle = COLORS.textDim; ctx.font = '11px sans-serif';
      ctx.textAlign = 'left'; ctx.fillText('掉落记录：', 26, y + 16);
      var logLines = Gathering.log.slice(-7);
      ctx.font = '11px sans-serif';
      for (var li = 0; li < logLines.length; li++) {
        var line = logLines[li];
        var lineColor = (line.indexOf('稀有') !== -1) ? COLORS.gold : (line.indexOf('什么') !== -1) ? COLORS.textDim : COLORS.text;
        ctx.fillStyle = lineColor;
        ctx.fillText(line, 26, y + 34 + li * 16);
      }
      y += 165;

      // 中断按钮
      ctx.fillStyle = COLORS.panelLight;
      this.roundRectPath(40, y, SCREEN_W - 80, 44, 8); ctx.fill();
      ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1;
      this.roundRectPath(40, y, SCREEN_W - 80, 44, 8); ctx.stroke();
      ctx.fillStyle = COLORS.textDim; ctx.font = '13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('中断采集（已获物品保留）', SCREEN_W / 2, y + 22);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      this.touchAreas.push({ x: 40, y: y, w: SCREEN_W - 80, h: 44, action: 'cancel_gather' });

    } else if (Gathering.interrupted) {
      // ===== 采集中断 =====
      ctx.fillStyle = COLORS.orange; ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('采集已中断', SCREEN_W / 2, y);
      y += 35;

      ctx.fillStyle = COLORS.text; ctx.font = '13px sans-serif';
      ctx.fillText('已获得的物品已保留', SCREEN_W / 2, y);
      y += 40;

      // 合并显示结果
      if (Gathering.results.length > 0) {
        ctx.fillStyle = COLORS.panel;
        this.roundRectPath(16, y, SCREEN_W - 32, 120, 8); ctx.fill();
        var iy = y + 15;
        ctx.fillStyle = COLORS.green; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left'; ctx.fillText('获得物品：', 26, iy);
        iy += 22;
        var im = {};
        for (var ii = 0; ii < Gathering.results.length; ii++) {
          if (!im[Gathering.results[ii].id]) im[Gathering.results[ii].id] = 0;
          im[Gathering.results[ii].id] += Gathering.results[ii].count;
        }
        for (var iid in im) {
          var iit = D.items[iid];
          if (!iit) continue;
          ctx.fillStyle = COLORS.text; ctx.font = '13px sans-serif';
          ctx.fillText(iit.name + ' x' + im[iid], 30, iy);
          iy += 20;
          if (iy > y + 105) break;
        }
        y += 135;
      }

      ctx.fillStyle = COLORS.green;
      this.roundRectPath(40, y, SCREEN_W - 80, 50, 8); ctx.fill();
      ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('返回', SCREEN_W / 2, y + 25);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      this.touchAreas.push({ x: 40, y: y, w: SCREEN_W - 80, h: 50, action: 'confirm_gather_done' });

    } else {
      // ===== 未激活 =====
      ctx.fillStyle = COLORS.textDim; ctx.font = '14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('采集已结束', SCREEN_W / 2, SCREEN_H / 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
  },

  // ========== 背包画面 ==========
  drawInventory: function() {
    var D = Game.data;
    var p = Game.player;
    
    // 初始化tab
    if (this._invTab === undefined) this._invTab = 'all';
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('背包 (' + p.inventory.length + ')', SCREEN_W / 2, 40);
    
    // 灵石/金币
    ctx.fillStyle = COLORS.text;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('💎' + Utils.formatNum(p.spiritStones), 20, 65);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('💰' + Utils.formatNum(p.gold), 80, 65);
    
    // Tab栏
    var tabs = [
      { id: 'all', label: '全部' },
      { id: 'equip', label: '装备' },
      { id: 'pill', label: '丹药' },
      { id: 'herb', label: '灵药' },
      { id: 'ore', label: '灵矿' },
      { id: 'material', label: '材料' }
    ];
    var tabY = 80;
    var tabH = 24;
    var tabW = 46;
    var tabGap = 4;
    var tabStartX = 10;
    
    for (var ti = 0; ti < tabs.length; ti++) {
      var tab = tabs[ti];
      var tx = tabStartX + ti * (tabW + tabGap);
      var active = this._invTab === tab.id;
      ctx.fillStyle = active ? '#4a6741' : COLORS.panel;
      this.roundRectPath(tx, tabY, tabW, tabH, 4);
      ctx.fill();
      ctx.strokeStyle = active ? '#7a9a71' : '#555';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = active ? '#fff' : COLORS.textDim;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tab.label, tx + tabW / 2, tabY + 16);
      this.touchAreas.push({ x: tx, y: tabY, w: tabW, h: tabH, action: 'inv_tab:' + tab.id });
    }
    
    // 根据tab过滤
    var allTypes = ['weapon', 'body', 'head', 'acc', 'shoes'];
    var filtered = [];
    for (var fi = 0; fi < p.inventory.length; fi++) {
      var inv = p.inventory[fi];
      var item = D.items[inv.id];
      if (!item) continue;
      var t = item.type;
      if (this._invTab === 'all') {
        filtered.push({ inv: inv, idx: fi });
      } else if (this._invTab === 'equip') {
        if (allTypes.indexOf(t) >= 0) filtered.push({ inv: inv, idx: fi });
      } else {
        if (t === this._invTab) filtered.push({ inv: inv, idx: fi });
      }
    }
    
    // 物品列表
    var y = 115;
    var itemH = 38;
    var maxShow = Math.floor((SCREEN_H - y - 60) / itemH);
    
    var startIdx = Math.max(0, Math.min(this.scrollY, filtered.length - maxShow));
    
    for (var i = startIdx; i < Math.min(startIdx + maxShow, filtered.length); i++) {
      var entry = filtered[i];
      var inv = entry.inv;
      var item = D.items[inv.id];
      var origIdx = entry.idx;
      
      var iy = y + (i - startIdx) * itemH;
      
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(10, iy, SCREEN_W - 20, itemH - 4, 4);
      ctx.fill();
      
      // 物品名
      var q = inv.quality !== undefined ? inv.quality : 1;
      ctx.fillStyle = Utils.rarityColor(item.rarity || 1);
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      
      var qName = '';
      if (item.type === 'weapon' || item.type === 'body' || item.type === 'head' || item.type === 'acc' || item.type === 'shoes') {
        qName = Utils.rarityName(q);
        ctx.fillText(qName + item.name + ' x' + inv.count, 20, iy + 16);
      } else {
        ctx.fillText(item.name + ' x' + inv.count, 20, iy + 16);
      }
      
      // 物品类型
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      var typeNames = { pill: '丹药', material: '材料', herb: '灵药', ore: '灵矿', weapon: '武器', body: '防具', head: '头饰', acc: '饰品', shoes: '鞋子' };
      ctx.fillText(typeNames[item.type] || item.type, SCREEN_W - 20, iy + 16);
      
      this.touchAreas.push({ x: 10, y: iy, w: SCREEN_W - 20, h: itemH - 4, action: 'inv_item_menu:' + origIdx });
    }
    
    // 空状态
    if (filtered.length === 0) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无物品', SCREEN_W / 2, y + 40);
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },


  // ========== 装备对比界面 ==========
  drawEquipCompare: function() {
    var D = Game.data;
    var p = Game.player;
    var cmp = this._equipCompare;
    if (!cmp || !cmp.item) {
      this.setScreen('inventory');
      return;
    }
    this.touchAreas = [];
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    var slot = cmp.item.type;
    var slotNames = {weapon:'武器', body:'防具', head:'头饰', acc:'饰品', shoes:'鞋子'};
    var curId = p.equipment[slot];
    var curItem = curId ? D.items[curId] : null;
    
    // 顶部栏
    ctx.fillStyle = 'rgba(30,40,70,0.95)';
    ctx.fillRect(0, 0, SCREEN_W, 50);
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('装备对比 - ' + slotNames[slot], SCREEN_W/2, 32);
    ctx.textAlign = 'left';
    
    // 品质
    var newQ = cmp.invItem.quality !== undefined ? cmp.invItem.quality : 1;
    var curQ = curId ? (p.equipment[slot + '_quality'] || 1) : 1;
    var newMult = Game.qualityMultiplier(newQ);
    var curMult = Game.qualityMultiplier(curQ);
    
    // 三栏布局：左侧新装备 | 中央属性名 | 右侧当前装备
    var col1X = 15;
    var col2X = SCREEN_W/2 - 30;
    var col3X = SCREEN_W/2 + 50;
    var startY = 70;
    var rowH = 32;
    
    // 新装备卡片
    ctx.fillStyle = 'rgba(20,35,55,0.9)';
    this.roundRectPath(10, startY, SCREEN_W/2 - 20, 200, 8);
    ctx.fill();
    ctx.strokeStyle = Utils.rarityColor(cmp.item.rarity || 1);
    ctx.lineWidth = 2;
    this.roundRectPath(10, startY, SCREEN_W/2 - 20, 200, 8);
    ctx.stroke();
    
    ctx.fillStyle = Utils.rarityColor(cmp.item.rarity || 1);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(Utils.rarityName(newQ) + cmp.item.name, col1X + 5, startY + 25);
    
    // 当前装备卡片
    ctx.fillStyle = 'rgba(20,35,55,0.9)';
    this.roundRectPath(SCREEN_W/2 + 10, startY, SCREEN_W/2 - 20, 200, 8);
    ctx.fill();
    if (curItem) {
      ctx.strokeStyle = Utils.rarityColor(curItem.rarity || 1);
      ctx.lineWidth = 2;
      this.roundRectPath(SCREEN_W/2 + 10, startY, SCREEN_W/2 - 20, 200, 8);
      ctx.stroke();
      
      ctx.fillStyle = Utils.rarityColor(curItem.rarity || 1);
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(Utils.rarityName(curQ) + curItem.name, col3X, startY + 25);
    } else {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '14px sans-serif';
      ctx.fillText('(无装备)', col3X, startY + 25);
    }
    
    // 属性标签
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('新装备', SCREEN_W/4, startY + 48);
    ctx.fillText('当前', SCREEN_W*3/4, startY + 48);
    ctx.textAlign = 'left';
    
    // 属性对比行
    var stats = ['atk','def','hp','mp','crit','spd'];
    var statNames = {atk:'攻击', def:'防御', hp:'生命', mp:'灵气', crit:'暴击%', spd:'速度'};
    var y = startY + 75;
    
    for (var i = 0; i < stats.length; i++) {
      var sk = stats[i];
      var sName = statNames[sk];
      var newVal = cmp.item.stats && cmp.item.stats[sk] ? Math.floor(cmp.item.stats[sk] * newMult) : 0;
      var curVal = curItem && curItem.stats && curItem.stats[sk] ? Math.floor(curItem.stats[sk] * curMult) : 0;
      var diff = newVal - curVal;
      
      // 中央属性名
      ctx.fillStyle = COLORS.text;
      ctx.font = '12px sans-serif';
      ctx.fillText(sName, col2X, y);
      
      // 左侧新值
      if (diff > 0) {
        ctx.fillStyle = COLORS.green;
      } else if (diff < 0) {
        ctx.fillStyle = COLORS.red;
      } else {
        ctx.fillStyle = COLORS.text;
      }
      ctx.fillText(newVal + '', col1X + 5, y);
      
      // 右侧当前值
      ctx.fillStyle = COLORS.text;
      ctx.fillText(curVal + '', col3X, y);
      
      // 差值箭头
      if (diff !== 0) {
        ctx.font = '11px sans-serif';
        ctx.fillStyle = diff > 0 ? COLORS.green : COLORS.red;
        ctx.fillText((diff > 0 ? '↑' : '↓') + Math.abs(diff), col1X + 55, y);
      }
      
      y += rowH;
    }
    
    // 底部按钮
    var btnY = SCREEN_H - 50;
    this.drawButton('装 备', 30, btnY, 110, 40, 'equip_confirm:' + cmp.invIdx);
    this.drawButton('返 回', SCREEN_W - 140, btnY, 110, 40, 'back_inventory');
    
    // 提示
    if (newQ < curQ) {
      ctx.fillStyle = COLORS.orange;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('提示：新装备品质较低，建议对比后决定', SCREEN_W/2, SCREEN_H - 90);
      ctx.textAlign = 'left';
    }
  },


  // ========== 技能学习界面 ==========
  drawSkillLearn: function() {
    var D = Game.data;
    var p = Game.player;
    var realm = D.realms[p.realm];
    this.touchAreas = [];

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // 顶部
    ctx.fillStyle = 'rgba(22,33,62,0.97)';
    ctx.fillRect(0, 0, SCREEN_W, 52);
    ctx.fillStyle = COLORS.panelLight;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.fill();
    ctx.strokeStyle = COLORS.border; ctx.lineWidth = 1;
    this.roundRectPath(8, 8, 52, 36, 6); ctx.stroke();
    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('< 返回', 34, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    this.touchAreas.push({ x: 8, y: 8, w: 52, h: 36, action: 'back_cell_info' });

    ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('学习技能', SCREEN_W / 2, 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // 灵石显示
    ctx.fillStyle = COLORS.textDim; ctx.font = '11px sans-serif';
    ctx.fillText('灵石: ' + p.spiritStones, SCREEN_W - 10, 38);

    // 收集当前境界可学习的技能
    var learned = p.skills || {};
    var learnable = [];
    for (var sid in D.skills) {
      if (learned[sid]) continue; // 已学会
      var sk = D.skills[sid];
      // showInBattle=true 表示可学习
      if (!sk.learnLevel) continue; // 仅显示需学习的技能
      if (sk.learnLevel > realm.level + 2) continue; // 超出当前境界+2级不显示
      var cost = sk.learnLevel * 50 + 100; // 根据境界需求定价
      learnable.push({ id: sid, def: sk, cost: cost });
    }

    if (learnable.length === 0) {
      ctx.fillStyle = COLORS.textDim; ctx.font = '13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('当前境界暂无可学习技能', SCREEN_W / 2, SCREEN_H / 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      return;
    }

    // 按境界需求排序
    learnable.sort(function(a, b) { return a.def.learnLevel - b.def.learnLevel; });

    var pad = 12, cardW = SCREEN_W - pad * 2;
    var cardH = 56;
    var startY = 58;
    var maxVisible = 8; // 最多显示8个技能

    // 标题行
    ctx.fillStyle = COLORS.textDim; ctx.font = '11px sans-serif';
    ctx.fillText('当前境界: ' + realm.name + '  (可学习' + learnable.length + '个)', pad, startY - 8);

    var displayCount = Math.min(learnable.length, maxVisible);
    for (var i = 0; i < displayCount; i++) {
      var sk = learnable[i];
      var cy = startY + i * (cardH + 6);

      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(pad, cy, cardW, cardH, 6); ctx.fill();

      // 技能名
      ctx.fillStyle = COLORS.textBright; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(sk.def.name, pad + 10, cy + 18);

      // 类型+消耗
      ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif';
      var typeTxt = sk.def.type === 'attack' ? '攻击' : (sk.def.type === 'heal' ? '治疗' : (sk.def.type === 'buff' ? '辅助' : sk.def.type));
      ctx.fillText(typeTxt + ' | 消耗: ' + sk.cost + ' 灵石', pad + 10, cy + 32);

      // 学习按钮
      var canAfford = p.spiritStones >= sk.cost;
      var btnW = 68, btnH = 30;
      var btnX = SCREEN_W - pad - btnW, btnY = cy + (cardH - btnH) / 2;
      ctx.fillStyle = canAfford ? '#1a6b3a' : '#3a3a3a';
      this.roundRectPath(btnX, btnY, btnW, btnH, 5); ctx.fill();
      ctx.fillStyle = canAfford ? COLORS.textBright : COLORS.textDim;
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('学习', btnX + btnW / 2, btnY + btnH / 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      this.touchAreas.push({ x: btnX, y: btnY, w: btnW, h: btnH, action: 'confirm_learn_skill:' + sk.id + ':' + sk.cost });
    }

    // 底部按钮
    var btnY = SCREEN_H - 50;
    ctx.fillStyle = 'rgba(22,33,62,0.97)';
    ctx.fillRect(0, btnY - 6, SCREEN_W, 60);
    this.drawButton('返 回', (SCREEN_W - 130) / 2, btnY, 130, 40, 'back_cell_info');
  },

  // ========== 角色画面 ==========
  drawCharacter: function() {
    var D = Game.data;
    var p = Game.player;
    var realm = D.realms[p.realm];
    var sect = D.sects[p.sect];
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('角色信息', SCREEN_W / 2, 40);
    
    var y = 70;
    ctx.textAlign = 'left';
    
    // 基本信息
    ctx.fillStyle = COLORS.gold;
    ctx.font = '14px sans-serif';
    ctx.fillText(p.name, 20, y);
    y += 22;
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px sans-serif';
    ctx.fillText('宗门: ' + (sect ? sect.name : '无'), 20, y);
    y += 18;
    ctx.fillText('境界: ' + (realm ? realm.name : '未知'), 20, y);
    y += 18;
    ctx.fillText('等级: ' + p.level, 20, y);
    y += 25;
    
    // 属性
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('【属性】', 20, y);
    y += 20;
    
    var stats = [
      ['生命', p.hp + '/' + p.maxHp, COLORS.hp],
      ['灵气', p.mp + '/' + p.maxMp, COLORS.mp],
      ['攻击', p.atk, COLORS.red],
      ['防御', p.def, COLORS.blue],
      ['暴击', p.crit + '%', COLORS.orange],
      ['速度', p.spd, COLORS.green],
      ['增伤', (p.allDmg || 0) + '%', '#c9a0ff']
    ];
    
    for (var i = 0; i < stats.length; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var sx = 20 + col * 150;
      var sy = y + row * 18;
      ctx.fillStyle = COLORS.text;
      ctx.font = '12px sans-serif';
      ctx.fillText(stats[i][0] + ':', sx, sy);
      ctx.fillStyle = stats[i][2];
      ctx.fillText(stats[i][1], sx + 50, sy);
    }
    y += 60;
    
    // 经验
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px sans-serif';
    ctx.fillText('经验: ' + Utils.formatNum(p.exp) + ' / ' + Utils.formatNum(realm ? realm.expNeeded : 0), 20, y);
    y += 20;
    ctx.fillText('修为: ' + Utils.formatNum(p.cultivationExp), 20, y);
    y += 30;
    
    // 装备
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('【装备】', 20, y);
    y += 20;
    
    var eq = p.equipment;
    var eqSlots = ['weapon', 'body', 'head', 'acc', 'shoes'];
    var eqNames = ['武器', '防具', '头饰', '饰品', '鞋子'];
    
    for (var i = 0; i < eqSlots.length; i++) {
      var eqItem = eq[eqSlots[i]];
      ctx.fillStyle = COLORS.text;
      ctx.font = '11px sans-serif';
      ctx.fillText(eqNames[i] + ':', 20, y);
      
      if (eqItem) {
        var item = D.items[eqItem];
        var q = p.equipment[eqSlots[i] + '_quality'] || 1;
        ctx.fillStyle = Utils.rarityColor(item ? item.rarity : 1);
        ctx.fillText(Utils.rarityName(q) + (item ? item.name : eqItem), 60, y);
        // 卸下按钮
        var unequipBtnW = 44;
        var unequipBtnH = 16;
        var unequipBtnX = SCREEN_W - unequipBtnW - 20;
        ctx.fillStyle = '#5a3a2a';
        this.roundRectPath(unequipBtnX, y - unequipBtnH + 2, unequipBtnW, unequipBtnH, 3);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('卸下', unequipBtnX + unequipBtnW / 2, y - 1);
        ctx.textAlign = 'left';
        this.touchAreas.push({ x: unequipBtnX, y: y - unequipBtnH + 2, w: unequipBtnW, h: unequipBtnH, action: 'unequip_from_profile:' + eqSlots[i] });
      } else {
        ctx.fillStyle = COLORS.textDim;
        ctx.fillText('空', 60, y);
      }
      y += 18;
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 技能画面 ==========
  drawSkills: function() {
    var D = Game.data;
    var p = Game.player;
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('技能加点', SCREEN_W / 2, 40);
    
    // 可用点数
    ctx.fillStyle = COLORS.gold;
    ctx.font = '14px sans-serif';
    ctx.fillText('可用点数: ' + p.skillPoints, SCREEN_W / 2, 65);
    
    var y = 100;
    ctx.textAlign = 'left';
    
    // 六属性
    var stats = ['atk', 'def', 'hp', 'mp', 'crit', 'spd'];
    var statNames = ['攻击', '防御', '生命', '灵气', '暴击', '速度'];
    var bonus = p.skillBonus || { atk: 0, def: 0, hp: 0, mp: 0, crit: 0, spd: 0 };
    
    for (var i = 0; i < stats.length; i++) {
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(20, y, SCREEN_W - 40, 45, 6);
      ctx.fill();
      
      ctx.fillStyle = COLORS.text;
      ctx.font = '14px sans-serif';
      ctx.fillText(statNames[i], 35, y + 20);
      
      ctx.fillStyle = COLORS.textBright;
      ctx.font = '13px sans-serif';
      ctx.fillText('+' + bonus[stats[i]], 35, y + 36);
      
      // 加点按钮
      var canAdd = p.skillPoints > 0;
      ctx.fillStyle = canAdd ? COLORS.green : '#333355';
      this.roundRectPath(SCREEN_W - 70, y + 8, 40, 28, 4);
      ctx.fill();
      
      ctx.fillStyle = canAdd ? COLORS.textBright : COLORS.textDim;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', SCREEN_W - 50, y + 27);
      ctx.textAlign = 'left';
      
      if (canAdd) {
        this.touchAreas.push({ x: SCREEN_W - 70, y: y + 8, w: 40, h: 28, action: 'skill_add_' + stats[i] + '_1' });
      }
      
      y += 55;
    }
    
    // 已学技能
    y += 10;
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('【已学技能】', 20, y);
    y += 20;
    
    for (var i = 0; i < p.skills.length; i++) {
      var sk = D.skills[p.skills[i]];
      if (!sk) continue;
      ctx.fillStyle = COLORS.text;
      ctx.font = '12px sans-serif';
      ctx.fillText(sk.name + ' - 威力:' + (sk.power || 1) + ' MP:' + (sk.mpCost || 0), 25, y);
      y += 16;
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 炼制画面 ==========
  drawCrafting: function() {
    var D = Game.data;
    var p = Game.player;
    var Crafting = require('./crafting');
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('炼制', SCREEN_W / 2, 40);
    
    // 分页标签
    var tabs = [{ name: '炼丹', type: 'alchemy' }, { name: '炼器', type: 'forge' }];
    for (var i = 0; i < tabs.length; i++) {
      var tx = 20 + i * 100;
      var isActive = (this.craftTab || 'alchemy') === tabs[i].type;
      ctx.fillStyle = isActive ? COLORS.panelLight : COLORS.panel;
      this.roundRectPath(tx, 55, 90, 30, 4);
      ctx.fill();
      ctx.fillStyle = isActive ? COLORS.textBright : COLORS.text;
      ctx.font = '13px sans-serif';
      ctx.fillText(tabs[i].name, tx + 45, 75);
      this.touchAreas.push({ x: tx, y: 55, w: 90, h: 30, action: 'craft_tab:' + tabs[i].type });
    }
    
    // 配方列表
    var recipes = Crafting.getKnownRecipes(this.craftTab || 'alchemy');
    var y = 100;
    
    for (var i = 0; i < recipes.length; i++) {
      var r = recipes[i];
      if (y > SCREEN_H - 100) break;
      
      ctx.fillStyle = r.canCraft ? COLORS.panel : '#222233';
      this.roundRectPath(15, y, SCREEN_W - 30, 70, 6);
      ctx.fill();
      
      ctx.fillStyle = r.canCraft ? COLORS.gold : COLORS.textDim;
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(r.name, 25, y + 18);
      
      ctx.fillStyle = COLORS.text;
      ctx.font = '11px sans-serif';
      ctx.fillText('成功率: ' + Math.floor(r.rate * 100) + '%', 25, y + 35);
      
      // 材料
      var matStr = '';
      for (var j = 0; j < r.ingredients.length; j++) {
        var mat = r.ingredients[j];
        var matItem = D.items[mat.id];
        matStr += (matItem ? matItem.name : mat.id) + ':' + mat.have + '/' + mat.need + ' ';
      }
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '10px sans-serif';
      ctx.fillText(matStr, 25, y + 50);
      
      // 炼制按钮
      if (r.canCraft) {
        ctx.fillStyle = COLORS.green;
        this.roundRectPath(SCREEN_W - 75, y + 15, 50, 30, 4);
        ctx.fill();
        ctx.fillStyle = COLORS.textBright;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('炼制', SCREEN_W - 50, y + 35);
        ctx.textAlign = 'left';
        this.touchAreas.push({ x: SCREEN_W - 75, y: y + 15, w: 50, h: 30, action: 'craft:' + r.id });
      }
      
      y += 78;
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 商店画面 ==========
  drawShop: function() {
    var D = Game.data;
    var p = Game.player;
    var cell = Game.getCurrentCell();
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('商店', SCREEN_W / 2, 40);
    
    // 灵石
    ctx.fillStyle = COLORS.gold;
    ctx.font = '13px sans-serif';
    ctx.fillText('💎灵石: ' + Utils.formatNum(p.spiritStones), SCREEN_W / 2, 65);
    
    // 获取商店物品
    var shopId = (cell && cell.sect) ? cell.sect + '_shop' : 'central_shop';
    var shop = D.shops[shopId] || D.shops['central_shop'];
    var items = shop ? shop.items : [];
    
    var y = 90;
    for (var i = 0; i < items.length; i++) {
      var si = items[i];
      var item = D.items[si.id];
      if (!item) continue;
      
      ctx.fillStyle = COLORS.panel;
      this.roundRectPath(15, y, SCREEN_W - 30, 50, 6);
      ctx.fill();
      
      ctx.fillStyle = Utils.rarityColor(item.rarity || 1);
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, 25, y + 18);
      
      ctx.fillStyle = COLORS.text;
      ctx.font = '11px sans-serif';
      ctx.fillText(item.desc || '', 25, y + 35);
      
      ctx.fillStyle = COLORS.gold;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💎' + si.price, SCREEN_W - 70, y + 28);
      
      // 购买按钮
      if (p.spiritStones >= si.price) {
        ctx.fillStyle = COLORS.green;
        this.roundRectPath(SCREEN_W - 55, y + 30, 40, 16, 3);
        ctx.fill();
        ctx.fillStyle = COLORS.textBright;
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('购买', SCREEN_W - 35, y + 42);
        this.touchAreas.push({ x: SCREEN_W - 55, y: y + 30, w: 40, h: 16, action: 'buy:' + si.id + ':' + si.price });
      }
      ctx.textAlign = 'left';
      
      y += 58;
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 传送画面 ==========
  drawTeleport: function() {
    var D = Game.data;
    var p = Game.player;
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('传送', SCREEN_W / 2, 40);
    
    ctx.fillStyle = COLORS.gold;
    ctx.font = '12px sans-serif';
    ctx.fillText('消耗50灵石', SCREEN_W / 2, 60);
    
    // 传送点列表
    var teleports = [];
    for (var id in D.map.cells) {
      var c = D.map.cells[id];
      if (c.teleport) {
        teleports.push(c);
      }
    }
    
    var y = 85;
    var canTele = p.spiritStones >= 50;
    
    for (var i = 0; i < teleports.length; i++) {
      var t = teleports[i];
      
      ctx.fillStyle = canTele ? COLORS.panel : '#222233';
      this.roundRectPath(15, y, SCREEN_W - 30, 50, 6);
      ctx.fill();
      
      ctx.fillStyle = canTele ? COLORS.text : COLORS.textDim;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(t.name, 25, y + 20);
      
      ctx.fillStyle = canTele ? COLORS.textDim : COLORS.textDim;
      ctx.font = '11px sans-serif';
      var infoStr = t.type === 'building' ? '建筑' : '野外';
      if (t.sect) infoStr += ' · ' + (D.sects[t.sect] ? D.sects[t.sect].name : t.sect);
      ctx.fillText(infoStr, 25, y + 38);
      
      if (canTele) {
        this.touchAreas.push({ x: 15, y: y, w: SCREEN_W - 30, h: 50, action: 'teleport:' + t.id });
      }
      
      y += 58;
    }
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 任务画面 ==========
  drawQuests: function() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('任务', SCREEN_W / 2, 40);
    
    ctx.fillStyle = COLORS.text;
    ctx.font = '13px sans-serif';
    ctx.fillText('暂无任务系统', SCREEN_W / 2, SCREEN_H / 2);
    
    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 修炼画面 ==========
  drawCultivation: function() {
    var D = Game.data;
    var p = Game.player;
    if (!p) { this.setScreen('title'); return; }
    var realm = D.realms[p.realm];
    
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('修炼', SCREEN_W / 2, 40);
    
    // 当前境界
    ctx.fillStyle = COLORS.purple;
    ctx.font = '16px sans-serif';
    ctx.fillText(realm ? realm.name : '未知境界', SCREEN_W / 2, 70);
    
    // 修为进度条
    var y = 100;
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('修为: ' + Utils.formatNum(p.cultivationExp), 20, y);
    y += 20;
    
    var expNeeded = realm ? realm.expNeeded : 0;
    ctx.fillStyle = '#333355';
    ctx.fillRect(20, y, SCREEN_W - 40, 16);
    ctx.fillStyle = COLORS.exp;
    var expW = expNeeded > 0 ? Math.max(0, (p.cultivationExp / expNeeded) * (SCREEN_W - 40)) : 0;
    ctx.fillRect(20, y, expW, 16);
    
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Utils.formatNum(p.cultivationExp) + ' / ' + Utils.formatNum(expNeeded), SCREEN_W / 2, y + 12);
    
    y += 40;
    
    // 突破按钮
    if (Game.checkBreakthrough()) {
      this.drawButton('尝试突破', SCREEN_W / 2, y + 25, 140, 44, 'breakthrough');
      y += 60;
    }

    // 下一境界预告
    if (realm) {
      var nextOrder = realm.order + 1;
      var nextR = null;
      for (var nk in D.realms) {
        if (D.realms[nk].order === nextOrder) { nextR = D.realms[nk]; break; }
      }
      if (nextR) {
        y += 10;
        ctx.fillStyle = COLORS.textDim;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('下一境界: ' + nextR.name + ' (成功率 ' + Math.round((nextR.breakthroughRate || 1) * 100) + '%)', 20, y);
      }
    }
    
    // 修炼信息
    y += 20;
    ctx.fillStyle = COLORS.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('修炼速度: ' + (realm ? realm.cultivateSpeed : 0) + '/秒', 20, y);
    y += 20;
    ctx.fillText('在线自动修炼中...', 20, y);
    
    // 统计
    y += 30;
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '11px sans-serif';
    ctx.fillText('击杀怪物: ' + p.stats.monstersKilled, 20, y);
    y += 16;
    ctx.fillText('采集次数: ' + p.stats.itemsGathered, 20, y);
    y += 16;
    ctx.fillText('炼丹次数: ' + p.stats.pillsCrafted, 20, y);
    y += 16;
    ctx.fillText('炼器次数: ' + p.stats.itemsForged, 20, y);

    // 分配技能点入口
    if (p.skillPoints > 0) {
      y += 16;
      ctx.fillStyle = COLORS.gold;
      ctx.font = '12px sans-serif';
      ctx.fillText('\u2728 可用技能点: ' + p.skillPoints + ' \u2192', 20, y);
      this.touchAreas.push({ x: 20, y: y - 16, w: SCREEN_W - 40, h: 20, action: 'skill_allocate' });
    }

    // 返回
    this.drawButton('返回', SCREEN_W / 2, SCREEN_H - 35, 120, 36, 'back_map');
  },

  // ========== 突破确认 ==========
  drawBreakthroughConfirm: function() {
    var D = Game.data;
    var p = Game.player;
    if (!p) { this.setScreen('title'); return; }
    var realm = D.realms[p.realm];
    if (!realm) { this.setScreen('cultivation'); return; }

    // 找下一境界
    var nextRealm = null;
    for (var nk in D.realms) {
      if (D.realms[nk].order === realm.order + 1) { nextRealm = D.realms[nk]; break; }
    }
    if (!nextRealm) { this.setScreen('cultivation'); return; }

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(20, 60, SCREEN_W - 40, SCREEN_H - 120);

    // 标题
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u26F1 突破确认', SCREEN_W / 2, 90);

    var y = 120;
    var lineH = 22;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';

    // 当前 → 下一
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('当前: ' + realm.name, 40, y); y += lineH;
    ctx.fillStyle = COLORS.textBright;
    ctx.fillText('目标: ' + nextRealm.name, 40, y); y += lineH + 8;

    // 成功率
    var rate = Math.round((nextRealm.breakthroughRate || 1) * 100);
    var rateColor = rate >= 70 ? '#4CAF50' : rate >= 40 ? '#FF9800' : '#F44336';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('成功率:', 40, y);
    ctx.fillStyle = rateColor;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(rate + '%', 110, y);
    ctx.font = '13px sans-serif';
    y += lineH;

    // 所需丹药
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'left';
    if (nextRealm.breakthroughItem) {
      var pillDef = D.items[nextRealm.breakthroughItem];
      var pillName = pillDef ? pillDef.name : nextRealm.breakthroughItem;
      var pillCount = p.inventory.filter(function(it) { return it.id === nextRealm.breakthroughItem; }).reduce(function(s, it) { return s + it.count; }, 0);
      var hasPill = pillCount > 0;
      ctx.fillText('需要:', 40, y);
      ctx.fillStyle = hasPill ? '#4CAF50' : '#F44336';
      ctx.fillText(pillName + ' x' + pillCount + (hasPill ? ' \u2713' : ' (不足)'), 110, y);
    } else {
      ctx.fillStyle = '#4CAF50';
      ctx.fillText('无需丹药', 40, y);
    }
    y += lineH + 8;

    // 属性对比
    var statLabel = { hp: '\u2764 生命', mp: '\u{1F4AB} 法力', atk: '\u2694 攻击', def: '\u{1F6E1} 防御', spirit: '\u2728 灵力' };
    var statKey = ['hp', 'mp', 'atk', 'def', 'spirit'];
    for (var si = 0; si < statKey.length; si++) {
      var k = statKey[si];
      var from = realm[k + 'Base'] || 0;
      var to = nextRealm[k + 'Base'] || 0;
      var diff = to - from;
      var diffStr = diff >= 0 ? '+' + Utils.formatNum(diff) : '' + Utils.formatNum(diff);
      ctx.fillStyle = COLORS.textDim;
      ctx.fillText(statLabel[k] + ':', 40, y);
      ctx.fillStyle = COLORS.textBright;
      ctx.fillText(Utils.formatNum(from) + '  \u2192  ' + Utils.formatNum(to), 110, y);
      ctx.fillStyle = diff > 0 ? '#4CAF50' : COLORS.textDim;
      ctx.font = '11px sans-serif';
      ctx.fillText('(' + diffStr + ')', 290, y);
      ctx.font = '13px sans-serif';
      y += lineH;
    }
    y += 6;

    // 警告文字
    if (rate < 100) {
      ctx.fillStyle = '#FF9800';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('突破失败将损失30%经验', SCREEN_W / 2, y);
      y += lineH + 10;
    }

    // 按钮
    ctx.textAlign = 'center';
    var canTry = !nextRealm.breakthroughItem || p.inventory.filter(function(it) { return it.id === nextRealm.breakthroughItem; }).reduce(function(s, it) { return s + it.count; }, 0) > 0;
    this.drawButton(canTry ? '确认突破' : '丹药不足', SCREEN_W / 2 - 90, SCREEN_H - 55, 160, 44, canTry ? 'breakthrough_confirm' : '');
    this.drawButton('取消', SCREEN_W / 2 + 90, SCREEN_H - 55, 120, 44, 'back_cultivation');
    ctx.textAlign = 'left';
  },

  // ========== 技能点分配 ==========
  drawSkillAllocate: function() {
    var p = Game.player;
    if (!p) return;
    var sp = p.skillPoints || 0;

    // 面板参数
    var panelH = Math.min(360, SCREEN_H - 100);
    var panelW = Math.min(300, SCREEN_W - 40);
    var px = (SCREEN_W - panelW) / 2;
    var py = (SCREEN_H - panelH) / 2;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.fillStyle = COLORS.panel;
    this.roundRectPath(px, py, panelW, panelH, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    this.roundRectPath(px, py, panelW, panelH, 10);
    ctx.stroke();

    // 标题
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u2728 技能点分配', SCREEN_W / 2, py + 28);

    ctx.fillStyle = COLORS.orange;
    ctx.font = '13px sans-serif';
    ctx.fillText('剩余: ' + sp + ' 点', SCREEN_W / 2, py + 50);

    // 六个属性
    var STATS = [
      { key: 'hp',    icon: '\u2764', name: '\u751f\u547d',    color: '#F44336' },
      { key: 'mp',    icon: '\u{1F4AB}', name: '\u6cd5\u529b',  color: '#2196F3' },
      { key: 'atk',   icon: '\u2694', name: '\u653b\u51fb',   color: '#FF9800' },
      { key: 'def',   icon: '\u{1F6E1}', name: '\u9632\u5fa1',   color: '#9E9E9E' },
      { key: 'crit',  icon: '\u2605', name: '\u66f4\u51fb',   color: '#FF5722' },
      { key: 'spd',   icon: '\u26a1', name: '\u901f\u5ea6',   color: '#4CAF50' }
    ];

    var rowH = 34;
    var startY = py + 68;
    var colLeft = px + 14;
    var colMid = px + panelW / 2;
    var colRight = px + panelW - 14;

    for (var i = 0; i < STATS.length; i++) {
      var s = STATS[i];
      var y = startY + i * rowH;
      var base = p[s.key] || 0;
      var bonus = (p.skillBonus && p.skillBonus[s.key]) ? p.skillBonus[s.key] : 0;
      var total = base + bonus;

      // 图标+名称
      ctx.fillStyle = s.color;
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(s.icon + ' ' + s.name, colLeft, y + 14);

      // 数值
      var valStr = bonus > 0 ? (Utils.formatNum(base) + '+\u25b2' + bonus) : Utils.formatNum(total);
      ctx.fillStyle = COLORS.textBright;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(valStr, colMid, y + 14);

      // +1 按钮
      if (sp > 0) {
        this.drawButton('+1', colRight - 58, y, 52, rowH - 4, 'skill_add_' + s.key + '_1');
        if (sp >= 5) {
          this.drawButton('+5', colRight, y, 52, rowH - 4, 'skill_add_' + s.key + '_5');
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.fillRect(colRight, y + 1, 52, rowH - 6);
          ctx.fillStyle = COLORS.textDim;
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+0', colRight + 26, y + 18);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(colRight - 58, y + 1, 110, rowH - 6);
        ctx.fillStyle = COLORS.textDim;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('\u2713', colRight - 26, y + 18);
      }
    }

    // 分割线
    var lineY = startY + STATS.length * rowH + 8;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 10, lineY);
    ctx.lineTo(px + panelW - 10, lineY);
    ctx.stroke();

    // 提示
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u6bcf\u70b9\u52a0 +1 \u5c5e\u6027\u503c\uff0c\u968f\u65f6\u751f\u6548', SCREEN_W / 2, lineY + 16);

    // 返回按钮
    this.drawButton('\u8fd4\u56de', SCREEN_W / 2, py + panelH - 36, 120, 36, 'back_cultivation');
    ctx.textAlign = 'left';
  },

  // ========== 菜单画面 ==========
  drawMenu: function() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    
    // 标题
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('设置', SCREEN_W / 2, 40);
    
    // 按钮
    var y = 100;
    this.drawButton('保存游戏', SCREEN_W / 2, y, 180, 44, 'save_game');
    y += 60;
    this.drawButton('返回标题', SCREEN_W / 2, y, 180, 44, 'back_title');
    y += 60;
    this.drawButton('返回游戏', SCREEN_W / 2, y, 180, 44, 'back_map');
  }
};

Renderer.setPopup = function(msg) {
  popupMsg = msg;
  popupTime = Utils.now();
};

// 显示随机事件弹窗（3秒自动消失）
Renderer.showEvent = function(ev) {
  eventPopup = ev;
  eventPopupTime = Utils.now();
};

Renderer.dismissEvent = function() {
  eventPopup = null;
  eventPopupTime = 0;
};

Renderer.getActiveEvent = function() {
  return eventPopup;
};

// ========== 背包物品操作菜单 ==========
Renderer._invActionMenu = null; // { invIdx, item, inv }

Renderer.showInvActionMenu = function(invIdx, item, inv) {
  this._invActionMenu = { invIdx: invIdx, item: item, inv: inv };
};

Renderer.dismissInvActionMenu = function() {
  this._invActionMenu = null;
};

// 在 render() 末尾绘制操作菜单（覆盖层）
Renderer.drawInvActionMenu = function() {
  var menu = this._invActionMenu;
  if (!menu) return;

  var item = menu.item;
  var inv = menu.inv;
  if (!item) { this._invActionMenu = null; return; }

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  var boxW = SCREEN_W - 60;
  var boxX = 30;
  var btnH = 36;
  var btnGap = 8;
  var numBtns = 1; // 取消始终有
  var canUse = (item.type === 'pill');
  var canEquip = (item.type === 'weapon' || item.type === 'body' || item.type === 'head' || item.type === 'acc' || item.type === 'shoes');
  var canSell = true;
  if (canUse) numBtns++;
  if (canEquip) numBtns++;
  if (canSell) numBtns++;

  var boxH = 20 + numBtns * (btnH + btnGap) + 20 + 30; // +30 for item name
  var boxY = (SCREEN_H - boxH) / 2;

  ctx.fillStyle = '#1a1a2e';
  this.roundRectPath(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 1;
  this.roundRectPath(boxX, boxY, boxW, boxH, 12);
  ctx.stroke();

  // 物品名
  ctx.fillStyle = Utils.rarityColor(item.rarity || 1);
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.name + ' x' + inv.count, SCREEN_W / 2, boxY + 30);
  ctx.textAlign = 'left';

  var by = boxY + 50;
  var bw = boxW - 40;
  var bx = boxX + 20;

  // 使用按钮（丹药）
  if (canUse) {
    ctx.fillStyle = '#2a5a3a';
    this.roundRectPath(bx, by, bw, btnH, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('使用', SCREEN_W / 2, by + btnH / 2 + 5);
    this.touchAreas.push({ x: bx, y: by, w: bw, h: btnH, action: 'inv_item_use:' + menu.invIdx });
    by += btnH + btnGap;
  }

  // 装备按钮
  if (canEquip) {
    ctx.fillStyle = '#2a3a5a';
    this.roundRectPath(bx, by, bw, btnH, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('装备', SCREEN_W / 2, by + btnH / 2 + 5);
    this.touchAreas.push({ x: bx, y: by, w: bw, h: btnH, action: 'inv_item_equip:' + menu.invIdx });
    by += btnH + btnGap;
  }

  // 出售按钮 → 弹出数量选择
  if (canSell) {
    var sellPrice = item.sellPrice || 1;
    ctx.fillStyle = '#5a3a2a';
    this.roundRectPath(bx, by, bw, btnH, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('出售', SCREEN_W / 2, by + btnH / 2 + 5);
    this.touchAreas.push({ x: bx, y: by, w: bw, h: btnH, action: 'inv_item_sell:' + menu.invIdx });
    by += btnH + btnGap;
  }

  // 取消按钮
  ctx.fillStyle = '#444';
  this.roundRectPath(bx, by, bw, btnH, 6);
  ctx.fill();
  ctx.fillStyle = '#ccc';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('取消', SCREEN_W / 2, by + btnH / 2 + 5);
  this.touchAreas.push({ x: bx, y: by, w: bw, h: btnH, action: 'inv_item_cancel' });
};

// ========== 批量出售数量选择弹窗 ==========
// 状态由 main.js 的 action 设置
Renderer._sellQtyMenu = null; // { invIdx, item, inv, qty }

Renderer.openSellQtyMenu = function(invIdx, item, inv) {
  this._sellQtyMenu = { invIdx: invIdx, item: item, inv: inv, qty: 1 };
};

Renderer.dismissSellQtyMenu = function() {
  this._sellQtyMenu = null;
};

Renderer.drawInvSellQtyMenu = function() {
  var m = this._sellQtyMenu;
  if (!m) return;
  var item = m.item, inv = m.inv;
  if (!item) { this._sellQtyMenu = null; return; }

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  var boxW = SCREEN_W - 60;
  var boxX = 30;
  var boxH = 180;
  var boxY = (SCREEN_H - boxH) / 2;

  ctx.fillStyle = '#1a1a2e';
  this.roundRectPath(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = '#FFD700';
  ctx.lineWidth = 2;
  this.roundRectPath(boxX, boxY, boxW, boxH, 12);
  ctx.stroke();

  // 标题
  ctx.fillStyle = '#FFD700';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('出售 ' + item.name, SCREEN_W / 2, boxY + 26);

  // 库存
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '11px sans-serif';
  ctx.fillText('库存: ' + inv.count, SCREEN_W / 2, boxY + 46);

  // 数量行
  var qtyRowY = boxY + 68;
  var ctrlW = 36;
  var ctrlH = 28;
  var numW = 60;
  var numX = SCREEN_W / 2 - numW / 2;
  var minusX = numX - ctrlW - 4;
  var plusX = numX + numW + 4;

  // − 按钮
  ctx.fillStyle = m.qty <= 1 ? '#333' : '#4a3a2a';
  this.roundRectPath(minusX, qtyRowY, ctrlW, ctrlH, 6);
  ctx.fill();
  ctx.fillStyle = m.qty <= 1 ? '#555' : '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('−', minusX + ctrlW / 2, qtyRowY + ctrlH / 2 + 6);
  if (m.qty > 1) this.touchAreas.push({ x: minusX, y: qtyRowY, w: ctrlW, h: ctrlH, action: 'inv_sell_qty:-1' });

  // 数量显示
  ctx.fillStyle = '#1a3a5a';
  this.roundRectPath(numX, qtyRowY, numW, ctrlH, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(m.qty, SCREEN_W / 2, qtyRowY + ctrlH / 2 + 5);

  // + 按钮
  ctx.fillStyle = m.qty >= inv.count ? '#333' : '#3a4a2a';
  this.roundRectPath(plusX, qtyRowY, ctrlW, ctrlH, 6);
  ctx.fill();
  ctx.fillStyle = m.qty >= inv.count ? '#555' : '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+', plusX + ctrlW / 2, qtyRowY + ctrlH / 2 + 6);
  if (m.qty < inv.count) this.touchAreas.push({ x: plusX, y: qtyRowY, w: ctrlW, h: ctrlH, action: 'inv_sell_qty:+1' });

  // 滑块行
  var sliderY = qtyRowY + ctrlH + 10;
  var sliderH = 8;
  var sliderX = boxX + 20;
  var sliderW = boxW - 40;
  // 背景轨道
  ctx.fillStyle = '#333';
  this.roundRectPath(sliderX, sliderY, sliderW, sliderH, 4);
  ctx.fill();
  // 填充部分
  var fillW = inv.count > 1 ? (m.qty - 1) / (inv.count - 1) * sliderW : 0;
  ctx.fillStyle = '#8BC34A';
  ctx.fillRect(sliderX, sliderY, fillW, sliderH);
  // 滑块圆点
  var knobX = sliderX + fillW - 6;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(knobX + 6, sliderY + sliderH / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  // 滑块触摸区域（整个轨道可点击）
  this.touchAreas.push({ x: sliderX, y: sliderY - 8, w: sliderW, h: sliderH + 16, action: 'inv_sell_slider:0' });

  // 全部按钮
  var allBtnW = 60;
  var allBtnX = sliderX + sliderW - allBtnW;
  var allBtnY = sliderY + sliderH + 6;
  ctx.fillStyle = '#2a3a4a';
  this.roundRectPath(allBtnX, allBtnY, allBtnW, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#9ac';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('全部', allBtnX + allBtnW / 2, allBtnY + 14);
  this.touchAreas.push({ x: allBtnX, y: allBtnY, w: allBtnW, h: 20, action: 'inv_sell_qty:max' });

  // 确认出售按钮
  var sellPrice = item.sellPrice || 1;
  var total = sellPrice * m.qty;
  var confirmY = allBtnY + 28;
  var confirmBtnW = boxW - 40;
  var confirmBtnH = 36;
  ctx.fillStyle = '#5a3a2a';
  this.roundRectPath(boxX + 20, confirmY, confirmBtnW, confirmBtnH, 6);
  ctx.fill();
  ctx.fillStyle = '#FFD700';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('确认出售（+' + total + '灵石）', SCREEN_W / 2, confirmY + confirmBtnH / 2 + 5);
  this.touchAreas.push({ x: boxX + 20, y: confirmY, w: confirmBtnW, h: confirmBtnH, action: 'inv_sell_confirm' });

  // 取消
  ctx.fillStyle = '#444';
  this.roundRectPath(boxX + 20, confirmY + confirmBtnH + 6, confirmBtnW, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#aaa';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('取消', SCREEN_W / 2, confirmY + confirmBtnH + 6 + 18);
  this.touchAreas.push({ x: boxX + 20, y: confirmY + confirmBtnH + 6, w: confirmBtnW, h: 28, action: 'inv_sell_cancel' });
};

// 在 render() 末尾调用
Renderer._origRender = Renderer.render;
Renderer.render = function() {
  this._origRender();
  this.drawInvSellQtyMenu();
  this.drawInvActionMenu();
};

// 点击检测：检查触摸区域
// 注意：canvas 内部以 dpr 缩放，touch 事件坐标 (clientX/Y) 是 CSS 像素，需乘以 dpr 转为 canvas 坐标
Renderer.handleTouch = function(x, y) {
  // 如果刚拖拽完，忽略本次点击
  if (this.mapDragged) { this.mapDragged = false; return null; }
  // 将 touch 坐标转为 canvas 内部坐标
  var cx = x * dpr;
  var cy = y * dpr;
  // 优先处理滑块（卖数量弹窗在最上层）
  if (this._sellQtyMenu) {
    var m = this._sellQtyMenu;
    var boxW = SCREEN_W - 60, boxX = 30;
    var sliderX = boxX + 20, sliderW = boxW - 40;
    var sliderY = (SCREEN_H - 180) / 2 + 68 + 28 + 10; // qtyRowY + ctrlH + 10
    var sliderH = 8;
    if (cx >= sliderX && cx <= sliderX + sliderW && cy >= sliderY - 8 && cy <= sliderY + sliderH + 16) {
      return 'inv_sell_slider:' + Math.round(cx);
    }
  }
  for (var i = 0; i < this.touchAreas.length; i++) {
    var a = this.touchAreas[i];
    if (cx >= a.x && cx <= a.x + a.w && cy >= a.y && cy <= a.y + a.h) {
      return a.action;
    }
  }
  return null;
};

// ========== 新手引导 ==========
Renderer.TUTORIAL_STEPS = [
  {
    title: '🎋 欢迎来到山海界',
    lines: [
      '你加入了修真界，正处于「炼气期」。',
      '这里是一个充满机缘与危险的修仙世界。',
      '',
      '📌 目标：通过修炼突破境界，最终飞升成仙！'
    ],
    btn: '下一步'
  },
  {
    title: '🗺 移动与探索',
    lines: [
      '点击地图上的格子，会弹出信息浮层。',
      '点击「前往此处」即可自动寻路到达。',
      '',
      '📌 宗门内部没有危险，野外会遇到妖兽。',
      '右上角「+/-」可缩放地图。「⊙」居中定位。'
    ],
    btn: '下一步'
  },
  {
    title: '⚔ 战斗与采集',
    lines: [
      '野外格子有「妖兽出没」和「灵药」「灵矿」。',
      '点击「快速挑战」自动结算战斗。',
      '',
      '📌 灵药可炼制丹药，灵矿可炼器。',
      '采集完资源会消失，每小时整点刷新。'
    ],
    btn: '下一步'
  },
  {
    title: '🧘 修炼与突破',
    lines: [
      '点右下角「修炼」按钮可获得修炼经验。',
      '积累足够经验后，点击「突破」可晋升境界。',
      '',
      '📌 境界提升会大幅增加属性，解锁新区域。',
      '境界越高，能打败的妖兽越强，奖励越丰厚。'
    ],
    btn: '下一步'
  },
  {
    title: '🏆 任务与成长',
    lines: [
      '右上角的「任务」可查看当前目标。',
      '完成任务可获得经验、灵石和道具奖励。',
      '',
      '📌 炼丹（灵药+炼炉）可炼制恢复丹药。',
      '炼器可制作装备，提升战斗力。'
    ],
    btn: '踏上仙途'
  }
];

// 渲染新手引导（覆盖所有屏幕）
Renderer.drawTutorialGuide = function() {
  if (!this.showTutorial) return;
  var step = this.TUTORIAL_STEPS[this.tutorialStep];
  if (!step) { this.showTutorial = false; return; }

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // 引导卡片（居中，底部留按钮空间）
  var cardW = Math.min(SCREEN_W - 32, 340);
  var cardH = 280;
  var cardX = (SCREEN_W - cardW) / 2;
  var cardY = (SCREEN_H - cardH) / 2 - 20;

  ctx.fillStyle = COLORS.bg2;
  this.roundRectPath(cardX, cardY, cardW, cardH, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  this.roundRectPath(cardX, cardY, cardW, cardH, 12);
  ctx.stroke();

  // 标题
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(step.title, SCREEN_W / 2, cardY + 30);

  // 内容行
  var y = cardY + 60;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  for (var i = 0; i < step.lines.length; i++) {
    if (step.lines[i] === '') { y += 6; continue; }
    ctx.fillText(step.lines[i], cardX + 16, y);
    y += 22;
  }

  // 步骤指示
  var dotY = cardY + cardH - 38;
  for (var i = 0; i < this.TUTORIAL_STEPS.length; i++) {
    var dx = SCREEN_W / 2 + (i - (this.TUTORIAL_STEPS.length - 1) / 2) * 14;
    ctx.beginPath();
    ctx.arc(dx, dotY, i === this.tutorialStep ? 5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = i === this.tutorialStep ? COLORS.gold : COLORS.textDim;
    ctx.fill();
  }

  // 底部按钮
  var btnW = 160, btnH = 40;
  var btnX = (SCREEN_W - btnW) / 2;
  var btnY = cardY + cardH - btnH - 8;
  ctx.fillStyle = COLORS.gold;
  this.roundRectPath(btnX, btnY, btnW, btnH, 8);
  ctx.fill();
  ctx.fillStyle = '#1a1a2e';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(step.btn, SCREEN_W / 2, btnY + 26);
  this.touchAreas.push({ x: btnX, y: btnY, w: btnW, h: btnH, action: 'tutorial_next' });

  ctx.textAlign = 'left';
};

// 渲染任务追踪浮窗（显示在右上角，仅 map/cell_info 屏幕）
// 渲染任务追踪浮窗（显示在右上角，仅 map/cell_info 屏幕）
Renderer.drawQuestTracker = function() {
  if (!Game.player) return;
  if (this.currentScreen !== 'map' && this.currentScreen !== 'cell_info') return;

  var Quest = require('../core/quest');
  var active = Quest.getActive();
  if (active.length === 0) return;

  // 优先显示主线条任务
  var mainQuest = null;
  for (var i = 0; i < active.length; i++) {
    if (active[i].type === 'main') { mainQuest = active[i]; break; }
  }
  if (!mainQuest) mainQuest = active[0];

  var q = mainQuest;
  var target = q.objective.target || q.objective.count || 1;
  var progress = q.progress || 0;
  var progText = q.objective.type === 'reach_realm'
    ? q.progress >= target ? '\u2705 已完成！' : ('\u76ee\u6807: ' + (Game.data.realms[target] ? Game.data.realms[target].name : target))
    : (progress + ' / ' + target);

  // 任务指引文字
  var hintText = '';
  var ot = q.objective.type;
  if (ot === 'visit_cell') hintText = '\u63a2\u7d22\u65b0\u683c\u5b50';
  else if (ot === 'kill_monsters') hintText = '\u6253\u8d25\u5996\u517d';
  else if (ot === 'cultivation_exp') hintText = '\u4fee\u70bc\u63a0\u7ec3\u9ad8\u624d';
  else if (ot === 'reach_realm') hintText = '\u7a81\u7834\u5883\u754c';
  else if (ot === 'gather_items') hintText = '\u91c7\u96c6\u6750\u6599';
  else if (ot === 'craft_items' || ot === 'craft_success') hintText = '\u70bc\u5236\u4ea7\u54c1';
  else if (ot === 'forge_items') hintText = '\u70bc\u5668\u88c5\u5907';

  var tw = Math.min(180, SCREEN_W - 80);
  var th = 88;
  var tx = SCREEN_W - tw - 8;
  var ty = this.MAP_TOP + 8;

  // 背景
  ctx.fillStyle = 'rgba(15,52,96,0.92)';
  this.roundRectPath(tx, ty, tw, th, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1;
  this.roundRectPath(tx, ty, tw, th, 6);
  ctx.stroke();

  // 任务名
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  var name = (q.type === 'main' ? '\u{1F4DC}' : '\u{1F4CB}') + ' ' + q.name;
  ctx.fillText(name, tx + 8, ty + 16);

  // 进度文本
  ctx.fillStyle = COLORS.text;
  ctx.font = '11px sans-serif';
  ctx.fillText(progText, tx + 8, ty + 30);

  // 进度条（如果可量化）
  if (q.objective.type !== 'reach_realm') {
    var pct = Math.min(1, progress / target);
    var barX = tx + 8, barY = ty + 38, barW = tw - 16, barH = 5;
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(barX, barY, barW, barH);
    var fill = pct > 0 ? Math.max(4, barW * pct) : 0;
    if (fill > 0) {
      ctx.fillStyle = COLORS.green;
      ctx.fillRect(barX, barY, fill, barH);
    }
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '9px sans-serif';
    ctx.fillText(Math.floor(pct * 100) + '%', barX + barW + 3, barY + 6);
  }

  // 指引文字
  if (hintText) {
    ctx.fillStyle = 'rgba(255,215,0,0.55)';
    ctx.font = '10px sans-serif';
    ctx.fillText('\u2192 ' + hintText, tx + 8, ty + th - 8);
  }

  // 点击打开任务面板
  this.touchAreas.push({ x: tx, y: ty, w: tw, h: th, action: 'open_quests' });
};

module.exports = Renderer;
