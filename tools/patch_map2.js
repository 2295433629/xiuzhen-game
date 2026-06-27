var fs = require('fs');
var c = fs.readFileSync('core/renderer.js', 'utf8');

// Replace the entire map section: from mapZoom to zoomMap closing
var s = c.indexOf('  mapZoom: 1,');
var e = c.indexOf('  zoomMap: function(delta)');
if (s < 0 || e < 0) { console.log('markers not found', s, e); process.exit(1); }
// Find end of zoomMap function (next method or closing })
var afterZoom = c.indexOf('\n  ', e + 10);
if (afterZoom < 0) { console.log('end marker not found'); process.exit(1); }

var before = c.substring(0, s);
var after = c.substring(afterZoom);

var sec = `  mapZoom: 1,            // 缩放级别索引（0/1/2）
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
    var minSX = SCREEN_W - this.mapPxW(), minSY = 56 - this.mapPxH();
    this.mapScrollX = Math.min(0, Math.max(minSX, this.mapScrollX));
    this.mapScrollY = Math.min(0, Math.max(minSY, this.mapScrollY));
  },

  centerOnPlayer: function() {
    var cell = Game.getCurrentCell();
    if (!cell) return;
    var MAP_TOP = 56, INFO_H = 80;
    var MAP_BOTTOM = SCREEN_H - 50 - INFO_H;
    var MAP_AREA_H = MAP_BOTTOM - MAP_TOP;
    var cs = this.cellPx();
    var pp = this.worldToScreen(cell.pos.x, cell.pos.y);
    var targetSX = SCREEN_W / 2 - (pp.x + cs / 2);
    var targetSY = (MAP_TOP + MAP_AREA_H / 2) - (pp.y + cs / 2);
    var minSX = SCREEN_W - this.mapPxW(), minSY = MAP_TOP - this.mapPxH();
    this.mapScrollX = Math.min(0, Math.max(minSX, targetSX));
    this.mapScrollY = Math.min(0, Math.max(minSY, targetSY));
  },

  worldToScreen: function(wx, wy) {
    var cs = this.cellPx();
    return { x: (wx - 24) * cs - this.mapScrollX, y: (wy - 10) * cs - this.mapScrollY };
  },

  screenToWorld: function(sx, sy) {
    var cs = this.cellPx();
    return { x: Math.floor((sx + this.mapScrollX) / cs) + 24, y: Math.floor((sy + this.mapScrollY) / cs) + 10 };
  },

  getCellColor: function(cell) {
    if (cell.type === 'building') return '#1a237e';
    var b = cell.biome || '';
    if (b === 'plain') return '#81c784'; if (b === 'forest') return '#388e3c';
    if (b === 'mountain') return '#a1887f'; if (b === 'desert') return '#ffcc80';
    if (b === 'ice') return '#b3e5fc'; if (b === 'metal') return '#b0bec5';
    if (b === 'swamp') return '#558b2f'; if (b === 'cave') return '#311b92';
    if (b === 'island') return '#4fc3f7'; if (b === 'void') return '#1a1a2e';
    if (b === 'spring') return '#ef9a9a'; if (b === 'dragon') return '#c62828';
    return '#4a4a4a';
  },

  drawMap: function() {
    var D = Game.data;
    var cell = Game.getCurrentCell();
    if (!cell) return;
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
      var sy = (c.pos.y - 10) * cs - this.mapScrollY;
      if (sx + cs < 0 || sx > SCREEN_W) continue;
      if (sy + cs < MAP_TOP || sy > MAP_BOTTOM) continue;
      ctx.fillStyle = this.getCellColor(c);
      ctx.fillRect(sx, sy, cs - gap, cs - gap);
      if (showChar) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = Math.max(8, cs / 2.5) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.name.charAt(0), sx + (cs - gap) / 2, sy + (cs - gap) / 2 + 4);
      }
    }

    if (showLines) {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
      for (var id in cells) {
        var c = cells[id];
        var sx2 = (c.pos.x - 24) * cs - this.mapScrollX + cs / 2;
        var sy2 = (c.pos.y - 10) * cs - this.mapScrollY + cs / 2;
        if (sx2 < -cs || sx2 > SCREEN_W + cs || sy2 < MAP_TOP - cs || sy2 > MAP_BOTTOM + cs) continue;
        for (var ki = 0; ki < c.connections.length; ki++) {
          var nc = cells[c.connections[ki]];
          if (!nc) continue;
          if (c.pos.x < nc.pos.x || (c.pos.x === nc.pos.x && c.pos.y < nc.pos.y)) {
            ctx.beginPath();
            ctx.moveTo(sx2, sy2);
            ctx.lineTo((nc.pos.x - 24) * cs - this.mapScrollX + cs / 2, (nc.pos.y - 10) * cs - this.mapScrollY + cs / 2);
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
      ctx.strokeRect((nc.pos.x - 24) * cs - this.mapScrollX, (nc.pos.y - 10) * cs - this.mapScrollY, cs, cs);
    }

    var px = (cell.pos.x - 24) * cs - this.mapScrollX;
    var py = (cell.pos.y - 10) * cs - this.mapScrollY;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = borderW + 1;
    ctx.strokeRect(px, py, cs, cs);

    if (this.animFrame % 40 < 20) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.arc(px + cs / 2, py + cs / 2, Math.max(2, cs / 4), 0, Math.PI * 2); ctx.fill();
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
      var sy = (c.pos.y - 10) * cs - this.mapScrollY;
      if (sx + cs < 0 || sx > SCREEN_W) continue;
      if (sy + cs < MAP_TOP || sy > MAP_BOTTOM) continue;
      this.touchAreas.push({ x: sx, y: sy, w: cs, h: cs, action: 'tap_cell:' + id });
    }

    var infoY = MAP_BOTTOM;
    ctx.fillStyle = 'rgba(13,17,23,0.95)'; ctx.fillRect(0, infoY, SCREEN_W, INFO_H);
    ctx.strokeStyle = '#333355'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, infoY); ctx.lineTo(SCREEN_W, infoY); ctx.stroke();
    this.drawCellInfoBar(cell, infoY, INFO_H, D, connSet);

    // 缩放按钮：◎ − 倍率 +
    var zmY = MAP_TOP + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    this.roundRectPath(SCREEN_W - 118, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('\\u25ce', SCREEN_W - 106, zmY + 15);
    this.touchAreas.push({ x: SCREEN_W - 118, y: zmY, w: 24, h: 20, action: 'zoom_center' });

    this.roundRectPath(SCREEN_W - 90, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('-', SCREEN_W - 78, zmY + 15);
    this.touchAreas.push({ x: SCREEN_W - 90, y: zmY, w: 24, h: 20, action: 'zoom_map:out' });

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.roundRectPath(SCREEN_W - 64, zmY, 36, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.textDim; ctx.font = '10px sans-serif';
    ctx.fillText(zv + 'x', SCREEN_W - 46, zmY + 14);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    this.roundRectPath(SCREEN_W - 26, zmY, 24, 20, 4); ctx.fill();
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('+', SCREEN_W - 14, zmY + 15);
    this.touchAreas.push({ x: SCREEN_W - 26, y: zmY, w: 24, h: 20, action: 'zoom_map:in' });

    this.drawBottomBar();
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
      this.roundRectPath(SCREEN_W - 70, y + 56, 60, 22, 4); ctx.fill();
      ctx.fillStyle = COLORS.textBright; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('进入', SCREEN_W - 40, y + 71);
      this.touchAreas.push({ x: SCREEN_W - 70, y: y + 56, w: 60, h: 22, action: 'open_cell_info' });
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
      this.mapDrag = { startX: touches[0].x, startY: touches[0].y, startScrollX: this.mapScrollX, startScrollY: this.mapScrollY };
      this.touchStartPos = { x: touches[0].x, y: touches[0].y };
      this.mapDragged = false;
    } else {
      this.mapDrag = null; this.touchStartPos = null; this.mapDragged = false;
    }
    this.needsRedraw = true;
  },

  // 触摸移动：单指拖拽，无缩放
  onMapTouchMove: function(touches) {
    if (touches.length === 1 && this.mapDrag) {
      var dx = touches[0].x - this.mapDrag.startX;
      var dy = touches[0].y - this.mapDrag.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) this.mapDragged = true;
      this.mapScrollX = this.mapDrag.startScrollX + dx;
      this.mapScrollY = this.mapDrag.startScrollY + dy;
      this.clampScroll();
      this.touchStartPos = null;
    }
    this.needsRedraw = true;
  },

  // 触摸结束
  onMapTouchEnd: function() {
    this.mapDrag = null;
    this.mapDragged = false;
    this.needsRedraw = true;
  },

  // 固定级别缩放（+/- 按钮）
  zoomMap: function(delta) {
    var oldLevel = this.mapZoom;
    this.mapZoom = Math.max(0, Math.min(this.ZOOM_LEVELS.length - 1, this.mapZoom + delta));
    if (this.mapZoom === oldLevel) return;
    var oldCs = this.MAP_BASE * this.ZOOM_LEVELS[oldLevel];
    var newCs = this.cellPx();
    var cx = SCREEN_W / 2;
    var cy = (SCREEN_H - 56 - 50 - 80) / 2;
    this.mapScrollX = cx - (cx + this.mapScrollX) * (newCs / oldCs);
    this.mapScrollY = cy - (cy + this.mapScrollY) * (newCs / oldCs);
    this.clampScroll();
    this.needsRedraw = true;
  },
`;

fs.writeFileSync('core/renderer.js', before + sec + after);
console.log('OK', (before + sec + after).length, 'bytes');
