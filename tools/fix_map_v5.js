// fix_map_v5.js - 最简方案：保留原坐标，重建连接
// 1. 保留原地图320格子的坐标（修复32个重叠）
// 2. 只连接物理紧邻的格子（上下左右距离1）
// 3. 对于原连接中非紧邻的，保留"可达性"但通过物理路径间接实现
//    - 不插入路径格，而是用传送点（teleport）概念
//    - 或者：在格子信息中添加"远距可达"标记，但不画线
// 4. 实际做法：只保留紧邻连接，但渲染时用虚线表示传送/远距连接
//
// 最终决定：简单粗暴，只连紧邻的，不连远的。地图会自然形成不规则形状。

var fs = require('fs');
var origMap = JSON.parse(fs.readFileSync('data/map.json', 'utf8'));
var origCells = origMap.cells;

var cells = {};
var posOccupied = {};

// 加载并修复重叠
var sorted = [];
for (var id in origCells) sorted.push({ id: id, c: origCells[id] });

for (var i = 0; i < sorted.length; i++) {
  var id = sorted[i].id;
  var c = sorted[i].c;
  var x = c.pos.x, y = c.pos.y;
  
  var key = x + ',' + y;
  if (posOccupied[key]) {
    // 微调到最近空位
    var found = false;
    for (var r = 1; r <= 15 && !found; r++) {
      for (var dx = -r; dx <= r && !found; dx++) {
        for (var dy = -r; dy <= r && !found; dy++) {
          if (Math.abs(dx) + Math.abs(dy) > r) continue;
          var nk = (x+dx) + ',' + (y+dy);
          if (!posOccupied[nk]) { x += dx; y += dy; found = true; }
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
    connections: [],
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
  var dirs = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}];
  for (var d = 0; d < dirs.length; d++) {
    var nk = (x + dirs[d].dx) + ',' + (y + dirs[d].dy);
    var nid = posOccupied[nk];
    if (nid) {
      c.connections.push(nid);
    }
  }
}

// 检查连通性
function bfs(startId) {
  var vis = {};
  var q = [startId];
  vis[startId] = true;
  while (q.length > 0) {
    var curr = q.shift();
    var c = cells[curr];
    if (!c) continue;
    for (var i = 0; i < c.connections.length; i++) {
      var nid = c.connections[i];
      if (!vis[nid]) { vis[nid] = true; q.push(nid); }
    }
  }
  return vis;
}

var startId = 'central_plaza';
var vis1 = bfs(startId);
var total = Object.keys(cells).length;
var reachable1 = Object.keys(vis1).length;
console.log('Phase 1 - Total:', total, 'Reachable:', reachable1, 'Isolated:', total - reachable1);

// 连接孤立区域：对每个不可达格子，找最近的可达格，添加传送标记
// 并在格子间建立"传送"连接（在connections中但标记为teleport）
// 但这违反了"只连紧邻"的规则...
//
// 更好的方案：对于距离2的不可达格子对，在中间插入一个路径格
// 对于距离>2的，多插几个

var unreachable = [];
for (var id in cells) {
  if (!vis1[id]) unreachable.push(id);
}

var pathCounter = 0;
var maxIter = 500; // 安全限制
var iter = 0;

while (unreachable.length > 0 && iter < maxIter) {
  iter++;
  var bestPair = null;
  var bestDist = 999;
  
  // 找最近的可达-不可达对
  for (var u = 0; u < unreachable.length; u++) {
    var uid = unreachable[u];
    var uc = cells[uid];
    for (var vid in vis1) {
      var vc = cells[vid];
      var dx = Math.abs(uc.pos.x - vc.pos.x);
      var dy = Math.abs(uc.pos.y - vc.pos.y);
      var dist = dx + dy;
      if (dist < bestDist) {
        bestDist = dist;
        bestPair = { from: vid, to: uid, dx: dx, dy: dy };
      }
    }
  }
  
  if (!bestPair) break;
  
  // 在两者之间插入路径格
  var from = cells[bestPair.from];
  var to = cells[bestPair.to];
  var fx = from.pos.x, fy = from.pos.y;
  var tx = to.pos.x, ty = to.pos.y;
  
  // 沿路径插入
  var prevId = bestPair.from;
  var cx = fx, cy = fy;
  
  // 先走X方向
  while (cx !== tx) {
    cx += (tx > cx) ? 1 : -1;
    if (cx === tx && cy === ty) {
      // 到达目标，直接连
      break;
    }
    var pk = cx + ',' + cy;
    if (posOccupied[pk]) {
      var eid = posOccupied[pk];
      // 连接
      if (cells[prevId].connections.indexOf(eid) < 0) cells[prevId].connections.push(eid);
      if (cells[eid].connections.indexOf(prevId) < 0) cells[eid].connections.push(prevId);
      prevId = eid;
    } else {
      // 创建路径格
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
  }
  // 再走Y方向
  while (cy !== ty) {
    cy += (ty > cy) ? 1 : -1;
    if (cx === tx && cy === ty) break;
    var pk = cx + ',' + cy;
    if (posOccupied[pk]) {
      var eid = posOccupied[pk];
      if (cells[prevId].connections.indexOf(eid) < 0) cells[prevId].connections.push(eid);
      if (cells[eid].connections.indexOf(prevId) < 0) cells[eid].connections.push(prevId);
      prevId = eid;
    } else {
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
  }
  
  // 连到目标
  if (cells[prevId].connections.indexOf(bestPair.to) < 0) cells[prevId].connections.push(bestPair.to);
  cells[bestPair.to].connections.push(prevId);
  
  // 重新BFS
  vis1 = bfs(startId);
  unreachable = [];
  for (var id in cells) {
    if (!vis1[id]) unreachable.push(id);
  }
  if (iter % 20 === 0) console.log('  iter', iter, 'unreachable:', unreachable.length, 'total:', Object.keys(cells).length);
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
    if (dirMap[dir]) violations.push('DUP: ' + id + ' ' + dir + ': ' + dirMap[dir] + '+' + nid);
    dirMap[dir] = nid;
  }
}

var finalVis = bfs(startId);
var finalTotal = Object.keys(cells).length;
var xs = [], ys = [];
for (var id in cells) { xs.push(cells[id].pos.x); ys.push(cells[id].pos.y); }

console.log('\n=== Final ===');
console.log('Total cells:', finalTotal);
console.log('Reachable:', Object.keys(finalVis).length);
console.log('Violations:', violations.length);
if (violations.length > 0) violations.slice(0, 15).forEach(function(v) { console.log('  ' + v); });
console.log('X range:', Math.min.apply(null,xs), '-', Math.max.apply(null,xs));
console.log('Y range:', Math.min.apply(null,ys), '-', Math.max.apply(null,ys));

var wildC = 0, buildC = 0, pathC = 0;
for (var id in cells) {
  if (id.indexOf('path_') === 0) pathC++;
  else if (cells[id].type === 'wild') wildC++;
  else buildC++;
}
console.log('Wild:', wildC, 'Path:', pathC, 'Building:', buildC);

// 保存
var mapData = {
  meta: { name: '修真大陆', totalCells: finalTotal, version: 3 },
  cells: cells
};
var output = 'module.exports = ' + JSON.stringify(mapData) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');
