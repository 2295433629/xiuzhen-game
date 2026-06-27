// fix_map_v3.js - 保留原地图形状，基于物理邻接重建连接
// 策略：
// 1. 保留原地图格子的坐标（微调重叠）
// 2. 把坐标对齐到整数网格
// 3. 连接规则：只有物理上紧邻（dx=1,dy=0 或 dx=0,dy=1）的格子才相连
// 4. 确保连通性：如果BFS发现有孤立区域，添加路径格连接

var fs = require('fs');
var origMap = JSON.parse(fs.readFileSync('data/map.json', 'utf8'));
var origCells = origMap.cells;

// 收集格子，修复重叠
var cells = {};
var posOccupied = {};

// 先按原坐标排序
var sorted = [];
for (var id in origCells) {
  sorted.push({ id: id, cell: origCells[id] });
}
// 不排序，按原序

for (var i = 0; i < sorted.length; i++) {
  var id = sorted[i].id;
  var c = sorted[i].cell;
  
  var x = c.pos.x;
  var y = c.pos.y;
  
  // 修复重叠
  var key = x + ',' + y;
  if (posOccupied[key]) {
    // 找最近空位
    var found = false;
    for (var r = 1; r <= 10 && !found; r++) {
      for (var dx = -r; dx <= r && !found; dx++) {
        for (var dy = -r; dy <= r && !found; dy++) {
          if (Math.abs(dx) + Math.abs(dy) !== r) continue;
          var nk = (x + dx) + ',' + (y + dy);
          if (!posOccupied[nk]) {
            x += dx;
            y += dy;
            found = true;
          }
        }
      }
    }
  }
  
  cells[id] = {
    id: id,
    name: c.name,
    type: c.type,
    biome: c.biome || 'plain',
    pos: { x: x, y: y },
    connections: [], // 稍后重建
    level: c.level || 1,
    building: c.building || '',
    sect: c.sect || '',
    teleport: c.teleport || false,
    boss: c.boss || false,
    secret: c.secret || false
  };
  posOccupied[x + ',' + y] = id;
}

// 基于物理邻接建立连接
for (var id in cells) {
  var c = cells[id];
  var x = c.pos.x, y = c.pos.y;
  var dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 }
  ];
  for (var d = 0; d < dirs.length; d++) {
    var nk = (x + dirs[d].dx) + ',' + (y + dirs[d].dy);
    var nid = posOccupied[nk];
    if (nid && c.connections.indexOf(nid) < 0) {
      c.connections.push(nid);
    }
  }
}

// BFS检查连通性
function bfs(startId) {
  var visited = {};
  var queue = [startId];
  visited[startId] = true;
  while (queue.length > 0) {
    var curr = queue.shift();
    var c = cells[curr];
    if (!c) continue;
    for (var i = 0; i < c.connections.length; i++) {
      var nid = c.connections[i];
      if (!visited[nid]) { visited[nid] = true; queue.push(nid); }
    }
  }
  return visited;
}

var startId = 'central_plaza';
var visited1 = bfs(startId);
var totalCells = Object.keys(cells).length;
console.log('Phase 1 - Total:', totalCells, 'Reachable:', Object.keys(visited1).length);

// 找到不可达的格子，添加路径格连接它们
var unreachable = [];
for (var id in cells) {
  if (!visited1[id]) unreachable.push(id);
}

// 对每个不可达格子，找最近的可达格子，用路径格连接
var pathCounter = 0;
while (unreachable.length > 0) {
  var connected = false;
  for (var u = unreachable.length - 1; u >= 0; u--) {
    var uid = unreachable[u];
    var uc = cells[uid];
    
    // 找最近的可达格子
    var bestDist = 999;
    var bestId = null;
    var bestDir = null;
    
    for (var vid in visited1) {
      var vc = cells[vid];
      var dx = uc.pos.x - vc.pos.x;
      var dy = uc.pos.y - vc.pos.y;
      var dist = Math.abs(dx) + Math.abs(dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = vid;
        bestDir = { dx: dx, dy: dy };
      }
    }
    
    if (bestDist <= 1) {
      // 紧邻但没连接？应该已连接了
      continue;
    }
    
    // 沿最短路径插入路径格
    if (bestDist > 1 && bestId) {
      var vc = cells[bestId];
      var cx = vc.pos.x, cy = vc.pos.y;
      var stepX = bestDir.dx > 0 ? 1 : (bestDir.dx < 0 ? -1 : 0);
      var stepY = bestDir.dy > 0 ? 1 : (bestDir.dy < 0 ? -1 : 0);
      
      var prevId = bestId;
      // 先走X
      while (cx !== uc.pos.x && stepX !== 0) {
        cx += stepX;
        if (cx === uc.pos.x && cy === uc.pos.y) break;
        var pk = cx + ',' + cy;
        if (posOccupied[pk]) {
          // 该位置已有格子，直接连
          var existingId = posOccupied[pk];
          if (cells[prevId].connections.indexOf(existingId) < 0) cells[prevId].connections.push(existingId);
          if (cells[existingId].connections.indexOf(prevId) < 0) cells[existingId].connections.push(prevId);
          prevId = existingId;
          visited1[existingId] = true; // 标记为可达
          continue;
        }
        var pid = 'path_' + pathCounter++;
        cells[pid] = {
          id: pid, name: '小径', type: 'wild', biome: 'plain',
          pos: { x: cx, y: cy }, connections: [prevId],
          level: 1, building: '', sect: '', teleport: false, boss: false, secret: false
        };
        cells[prevId].connections.push(pid);
        posOccupied[pk] = pid;
        prevId = pid;
      }
      // 再走Y
      while (cy !== uc.pos.y && stepY !== 0) {
        cy += stepY;
        if (cx === uc.pos.x && cy === uc.pos.y) break;
        var pk = cx + ',' + cy;
        if (posOccupied[pk]) {
          var existingId = posOccupied[pk];
          if (cells[prevId].connections.indexOf(existingId) < 0) cells[prevId].connections.push(existingId);
          if (cells[existingId].connections.indexOf(prevId) < 0) cells[existingId].connections.push(prevId);
          prevId = existingId;
          visited1[existingId] = true;
          continue;
        }
        var pid = 'path_' + pathCounter++;
        cells[pid] = {
          id: pid, name: '小径', type: 'wild', biome: 'plain',
          pos: { x: cx, y: cy }, connections: [prevId],
          level: 1, building: '', sect: '', teleport: false, boss: false, secret: false
        };
        cells[prevId].connections.push(pid);
        posOccupied[pk] = pid;
        prevId = pid;
      }
      
      // 连接到目标格子
      if (cells[prevId].connections.indexOf(uid) < 0) cells[prevId].connections.push(uid);
      cells[uid].connections.push(prevId);
      
      // 重新BFS
      visited1 = bfs(startId);
      unreachable = [];
      for (var id2 in cells) {
        if (!visited1[id2]) unreachable.push(id2);
      }
      console.log('Connected', uid, '- remaining unreachable:', unreachable.length, 'total cells:', Object.keys(cells).length);
      connected = true;
      break; // 重新开始
    }
  }
  if (!connected) break;
}

// 最终验证
var violations = [];
for (var id in cells) {
  var c = cells[id];
  var dirMap = {};
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = cells[nid];
    if (!nc) { violations.push('MISSING: ' + id + '->' + nid); continue; }
    var dx = Math.abs(c.pos.x - nc.pos.x);
    var dy = Math.abs(c.pos.y - nc.pos.y);
    if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) {
      violations.push('NON_ADJ: ' + id + '(' + c.pos.x + ',' + c.pos.y + ')->' + nid + '(' + nc.pos.x + ',' + nc.pos.y + ')');
    }
    var dir;
    if (nc.pos.x > c.pos.x) dir = 'R';
    else if (nc.pos.x < c.pos.x) dir = 'L';
    else if (nc.pos.y > c.pos.y) dir = 'D';
    else dir = 'U';
    if (dirMap[dir]) violations.push('DUP: ' + id + ' dir ' + dir);
    dirMap[dir] = nid;
  }
}

var finalVisited = bfs(startId);
var total = Object.keys(cells).length;

console.log('\n=== Final ===');
console.log('Total cells:', total);
console.log('Reachable:', Object.keys(finalVisited).length);
console.log('Violations:', violations.length);
if (violations.length > 0) violations.slice(0, 15).forEach(function(v) { console.log('  ' + v); });

var xs = [], ys = [];
for (var id in cells) { xs.push(cells[id].pos.x); ys.push(cells[id].pos.y); }
console.log('X range:', Math.min.apply(null, xs), '-', Math.max.apply(null, xs));
console.log('Y range:', Math.min.apply(null, ys), '-', Math.max.apply(null, ys));
console.log('Grid size:', (Math.max.apply(null, xs) - Math.min.apply(null, xs) + 1), 'x', (Math.max.apply(null, ys) - Math.min.apply(null, ys) + 1));

var wildC = 0, buildC = 0, pathC = 0;
for (var id in cells) {
  if (cells[id].name === '小径') pathC++;
  else if (cells[id].type === 'wild') wildC++;
  else buildC++;
}
console.log('Wild:', wildC, 'Path:', pathC, 'Building:', buildC);

// 保存
var mapData = {
  meta: { name: '修真大陆', totalCells: total, version: 3 },
  cells: cells
};
var output = 'module.exports = ' + JSON.stringify(mapData) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');
