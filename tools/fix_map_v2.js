// fix_map_v2.js - 保留原地图形状，压缩坐标使格子紧邻
// 策略：用图布局算法，让每个格子只在上下左右有紧邻格子
// 保留原地图的拓扑结构（谁和谁连通），但重排坐标使连通的格子物理相邻
//
// 算法：BFS布局
// 1. 从中央广场开始BFS
// 2. 每个格子的邻居尝试放到四个方向
// 3. 如果方向被占则找最近的空位

var fs = require('fs');
var origMap = JSON.parse(fs.readFileSync('data/map.json', 'utf8'));
var origCells = origMap.cells;

// 收集原格子
var cellData = {};
for (var id in origCells) {
  var c = origCells[id];
  cellData[id] = {
    id: id,
    name: c.name,
    type: c.type,
    biome: c.biome || 'plain',
    level: c.level || 1,
    building: c.building || '',
    sect: c.sect || '',
    teleport: c.teleport || false,
    boss: c.boss || false,
    secret: c.secret || false,
    spawnTable: c.spawnTable || '',
    origConnections: (c.connections || []).slice() // 原连接
  };
}

// 构建邻接表（只保留双方都存在的连接）
var adj = {};
for (var id in cellData) {
  adj[id] = [];
  var conns = cellData[id].origConnections;
  for (var i = 0; i < conns.length; i++) {
    if (cellData[conns[i]]) {
      adj[id].push(conns[i]);
    }
  }
  // 去重
  var seen = {};
  var unique = [];
  for (var i = 0; i < adj[id].length; i++) {
    if (!seen[adj[id][i]]) {
      seen[adj[id][i]] = true;
      unique.push(adj[id][i]);
    }
  }
  adj[id] = unique;
}

// BFS布局
var placed = {}; // id -> {x, y}
var grid = {};   // "x,y" -> id
var DIRS = [
  { dx: 0, dy: -1, name: 'up' },
  { dx: 1, dy: 0, name: 'right' },
  { dx: 0, dy: 1, name: 'down' },
  { dx: -1, dy: 0, name: 'left' }
];

function placeCell(id, x, y) {
  placed[id] = { x: x, y: y };
  grid[x + ',' + y] = id;
}

function isFree(x, y) {
  return !grid[x + ',' + y];
}

// 从中央广场开始
var startId = 'central_plaza';
placeCell(startId, 50, 50);

var queue = [startId];
var visited = {};
visited[startId] = true;

while (queue.length > 0) {
  var curr = queue.shift();
  if (!placed[curr]) continue; // 跳过未放置的
  var neighbors = adj[curr];
  var currPos = placed[curr];
  
  // 为邻居分配方向：优先给已经放置的邻居匹配方向
  var dirAssigned = {}; // direction index -> neighbor id
  var unplacedNeighbors = [];
  
  for (var i = 0; i < neighbors.length; i++) {
    var nid = neighbors[i];
    if (placed[nid]) {
      // 已放置，不需要再分配位置
      // 但如果不紧邻，也不强求（布局后基于物理邻接重建连接）
      if (!visited[nid]) { visited[nid] = true; queue.push(nid); }
      continue;
    }
    unplacedNeighbors.push(nid);
  }
  
  // 为未放置的邻居找方向
  for (var i = 0; i < unplacedNeighbors.length; i++) {
    var nid = unplacedNeighbors[i];
    var placed_ok = false;
    
    // 尝试4个方向
    for (var d = 0; d < 4; d++) {
      var nx = currPos.x + DIRS[d].dx;
      var ny = currPos.y + DIRS[d].dy;
      if (isFree(nx, ny)) {
        placeCell(nid, nx, ny);
        placed_ok = true;
        break;
      }
    }
    
    if (!placed_ok) {
      // 所有紧邻位置被占，在4个方向搜索最近空位
      var bestDist = 999;
      var bestX, bestY;
      for (var r = 1; r <= 3; r++) {
        for (var d = 0; d < 4; d++) {
          var nx = currPos.x + DIRS[d].dx * r;
          var ny = currPos.y + DIRS[d].dy * r;
          if (isFree(nx, ny) && isFree(nx, ny)) {
            if (r < bestDist) { bestDist = r; bestX = nx; bestY = ny; }
          }
        }
        if (bestDist < 999) break;
      }
      // 也在对角方向找
      if (bestDist >= 999) {
        for (var r = 1; r <= 5; r++) {
          for (var dx = -1; dx <= 1; dx++) {
            for (var dy = -1; dy <= 1; dy++) {
              if (dx === 0 && dy === 0) continue;
              var nx = currPos.x + dx * r;
              var ny = currPos.y + dy * r;
              if (isFree(nx, ny)) {
                if (r < bestDist) { bestDist = r; bestX = nx; bestY = ny; }
              }
            }
          }
          if (bestDist < 999) break;
        }
      }
      if (bestDist < 999) {
        placeCell(nid, bestX, bestY);
      } else {
        // 兜底：放在右下方
        var fy = 0;
        for (var id2 in placed) { if (placed[id2].y > fy) fy = placed[id2].y; }
        placeCell(nid, currPos.x + 1, fy + 1);
      }
    }
    
    if (!visited[nid]) {
      visited[nid] = true;
      queue.push(nid);
    }
  }
}

// 处理没被BFS访问到的孤立格子
for (var id in cellData) {
  if (!placed[id]) {
    // 放到(0, y)之类的边缘位置
    var y = Object.keys(placed).length;
    placeCell(id, 0, y);
  }
}

// 生成新连接：基于物理邻接
var newCells = {};
for (var id in cellData) {
  var d = cellData[id];
  var pos = placed[id];
  var connections = [];
  
  // 检查4个方向是否有格子
  for (var dir = 0; dir < 4; dir++) {
    var nx = pos.x + DIRS[dir].dx;
    var ny = pos.y + DIRS[dir].dy;
    var neighbor = grid[nx + ',' + ny];
    if (neighbor) {
      connections.push(neighbor);
    }
  }
  
  newCells[id] = {
    id: id,
    name: d.name,
    type: d.type,
    biome: d.biome,
    pos: { x: pos.x, y: pos.y },
    connections: connections,
    level: d.level,
    building: d.building,
    sect: d.sect,
    teleport: d.teleport,
    boss: d.boss,
    secret: d.secret
  };
}

// 验证
var violations = [];
var posSet = {};
for (var id in newCells) {
  var c = newCells[id];
  var key = c.pos.x + ',' + c.pos.y;
  if (posSet[key]) violations.push('OVERLAP: ' + id + ' and ' + posSet[key] + ' at ' + key);
  posSet[key] = id;
  
  var dirMap = {};
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = newCells[nid];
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
    if (dirMap[dir]) violations.push('DUP: ' + id + ' dir ' + dir + ': ' + dirMap[dir] + '+' + nid);
    dirMap[dir] = nid;
  }
}

// 连通性检查
function bfs(startId) {
  var vis = {};
  var q = [startId];
  vis[startId] = true;
  while (q.length > 0) {
    var curr = q.shift();
    var c = newCells[curr];
    if (!c) continue;
    for (var i = 0; i < c.connections.length; i++) {
      var nid = c.connections[i];
      if (!vis[nid]) { vis[nid] = true; q.push(nid); }
    }
  }
  return Object.keys(vis).length;
}

var total = Object.keys(newCells).length;
var reachable = bfs(startId);

console.log('Total cells:', total);
console.log('Reachable from start:', reachable);
console.log('Violations:', violations.length);
if (violations.length > 0) violations.slice(0, 15).forEach(function(v) { console.log('  ' + v); });

// 坐标范围
var xs = [], ys = [];
for (var id in newCells) { xs.push(newCells[id].pos.x); ys.push(newCells[id].pos.y); }
console.log('X range:', Math.min.apply(null, xs), '-', Math.max.apply(null, xs));
console.log('Y range:', Math.min.apply(null, ys), '-', Math.max.apply(null, ys));

// 统计
var wildC = 0, buildC = 0;
for (var id in newCells) { if (newCells[id].type === 'wild') wildC++; else buildC++; }
console.log('Wild:', wildC, 'Building:', buildC);

// 保存
var mapData = {
  meta: { name: '修真大陆', totalCells: total, version: 3 },
  cells: newCells
};
var output = 'module.exports = ' + JSON.stringify(mapData) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');
