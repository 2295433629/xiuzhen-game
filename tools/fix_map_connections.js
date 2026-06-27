// fix_map_connections.js - 保留原地图形状，修复连线规则
// 策略：
// 1. 加载原 map.json 的格子
// 2. 修复坐标重叠（微调重叠格子的位置）
// 3. 对于不相邻的连接，在路径上插入路径格子
// 4. 最终所有连接都是紧邻格（dx=1,dy=0 或 dx=0,dy=1）
// 5. 每个方向最多连1个邻居

var fs = require('fs');
var origMap = JSON.parse(fs.readFileSync('data/map.json', 'utf8'));
var origCells = origMap.cells;

// Step 1: 收集所有格子，修复重叠
var cellList = [];
var posOccupied = {}; // "x,y" -> cellId

for (var id in origCells) {
  var c = origCells[id];
  // 深拷贝
  cellList.push({
    id: c.id || id,
    name: c.name,
    type: c.type,
    biome: c.biome || '',
    pos: { x: c.pos.x, y: c.pos.y },
    connections: (c.connections || []).slice(),
    level: c.level || 1,
    building: c.building || '',
    sect: c.sect || '',
    teleport: c.teleport || false,
    boss: c.boss || false,
    secret: c.secret || false,
    spawnTable: c.spawnTable || ''
  });
}

// 修复重叠：重叠的格子微调到最近的空位
for (var i = 0; i < cellList.length; i++) {
  var c = cellList[i];
  var key = c.pos.x + ',' + c.pos.y;
  if (posOccupied[key]) {
    // 找最近空位
    var found = false;
    for (var r = 1; r <= 5 && !found; r++) {
      for (var dx = -r; dx <= r && !found; dx++) {
        for (var dy = -r; dy <= r && !found; dy++) {
          if (Math.abs(dx) + Math.abs(dy) > r) continue; // 曼哈顿距离
          var nk = (c.pos.x + dx) + ',' + (c.pos.y + dy);
          if (!posOccupied[nk]) {
            c.pos.x += dx;
            c.pos.y += dy;
            found = true;
          }
        }
      }
    }
  }
  posOccupied[c.pos.x + ',' + c.pos.y] = c.id;
}

// 重建 cells map
var cells = {};
for (var i = 0; i < cellList.length; i++) {
  cells[cellList[i].id] = cellList[i];
}

// Step 2: 修复连接 - 对于不相邻的连接，插入路径格子
var pathCounter = 0;
var newCells = []; // 新插入的路径格子

function addPathCell(x, y, fromId, toId) {
  var key = x + ',' + y;
  // 如果该位置已有格子，直接连
  if (posOccupied[key]) {
    return posOccupied[key];
  }
  // 创建路径格子
  var id = 'path_' + pathCounter++;
  var pathCell = {
    id: id,
    name: '小径',
    type: 'wild',
    biome: 'plain',
    pos: { x: x, y: y },
    connections: [],
    level: 1,
    building: '',
    sect: '',
    teleport: false,
    boss: false,
    secret: false,
    spawnTable: ''
  };
  cells[id] = pathCell;
  posOccupied[key] = id;
  newCells.push(pathCell);
  return id;
}

// 遍历所有格子，修复非紧邻连接
var allCellIds = Object.keys(cells);
var connectionsToFix = [];

for (var i = 0; i < allCellIds.length; i++) {
  var cid = allCellIds[i];
  var c = cells[cid];
  var newConns = [];
  
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = cells[nid];
    if (!nc) continue; // 目标不存在，跳过
    
    var dx = nc.pos.x - c.pos.x;
    var dy = nc.pos.y - c.pos.y;
    var adx = Math.abs(dx);
    var ady = Math.abs(dy);
    
    if ((adx === 1 && ady === 0) || (adx === 0 && ady === 1)) {
      // 已经紧邻，保留
      newConns.push(nid);
    } else {
      // 非紧邻连接 - 需要插入路径格子
      // 用水平优先的路径：先走X再走Y
      var path = [];
      var cx = c.pos.x, cy = c.pos.y;
      var stepX = dx > 0 ? 1 : (dx < 0 ? -1 : 0);
      var stepY = dy > 0 ? 1 : (dy < 0 ? -1 : 0);
      
      // 先走X
      var tx = c.pos.x;
      while (tx !== nc.pos.x) {
        tx += stepX;
        if (tx === nc.pos.x && cy === nc.pos.y) break; // 到达目标
        var pk = tx + ',' + cy;
        if (!posOccupied[pk]) {
          path.push({ x: tx, y: cy });
        }
      }
      // 再走Y
      var ty = cy;
      while (ty !== nc.pos.y) {
        ty += stepY;
        var pk = nc.pos.x + ',' + ty;
        if (ty === nc.pos.y) break; // 到达目标行
        if (!posOccupied[pk]) {
          path.push({ x: nc.pos.x, y: ty });
        }
      }
      
      // 创建路径格子并连接
      var prevId = cid;
      for (var p = 0; p < path.length; p++) {
        var pid = addPathCell(path[p].x, path[p].y, prevId, nid);
        // 双向连接
        cells[prevId].connections.push(pid);
        cells[pid].connections.push(prevId);
        prevId = pid;
      }
      // 最后连到目标
      if (prevId !== cid) {
        cells[prevId].connections.push(nid);
        newConns.push(prevId); // 连到最后一个路径格而不是直接连目标
        // 但目标也需要连回来
        // 暂时标记，后面统一处理
        if (cells[nid].connections.indexOf(prevId) < 0) {
          cells[nid].connections.push(prevId);
        }
      }
    }
  }
  
  // 替换连接列表（去掉非紧邻的，换成紧邻的路径）
  // 但注意 newConns 里可能已经有通过路径格间接连接的了
  // 重新计算：只保留紧邻连接
  c.connections = newConns;
}

// Step 3: 清理 - 每个格子只保留紧邻连接，去掉所有非紧邻连接
// 同时检查每方向只有一个连接
for (var id in cells) {
  var c = cells[id];
  var filtered = [];
  var dirMap = {};
  
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = cells[nid];
    if (!nc) continue;
    
    var dx = Math.abs(c.pos.x - nc.pos.x);
    var dy = Math.abs(c.pos.y - nc.pos.y);
    
    if ((dx === 1 && dy === 0) || (dx === 0 && dy === 1)) {
      // 确定方向
      var dir;
      if (nc.pos.x > c.pos.x) dir = 'R';
      else if (nc.pos.x < c.pos.x) dir = 'L';
      else if (nc.pos.y > c.pos.y) dir = 'D';
      else dir = 'U';
      
      if (!dirMap[dir]) {
        dirMap[dir] = nid;
        filtered.push(nid);
      }
      // 同方向第二个连接被丢弃（去重）
    }
  }
  c.connections = filtered;
}

// Step 4: 确保双向连接一致性
for (var id in cells) {
  var c = cells[id];
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = cells[nid];
    if (!nc) continue;
    if (nc.connections.indexOf(id) < 0) {
      nc.connections.push(id);
    }
  }
}

// Step 5: 连通性检查 - BFS从中央广场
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
      if (!visited[nid]) {
        visited[nid] = true;
        queue.push(nid);
      }
    }
  }
  return Object.keys(visited).length;
}

var startCell = 'central_plaza';
if (!cells[startCell]) {
  // 找中央附近的格子
  for (var id in cells) {
    if (cells[id].pos.x === 50 && cells[id].pos.y === 50) { startCell = id; break; }
  }
}
var reachable = bfs(startCell);
var totalCells = Object.keys(cells).length;
console.log('Total cells:', totalCells);
console.log('Reachable from start:', reachable);
console.log('New path cells added:', newCells.length);
console.log('Unreachable:', totalCells - reachable);

// Step 6: 验证
var violations = [];
for (var id in cells) {
  var c = cells[id];
  var dirs = {};
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = cells[nid];
    if (!nc) { violations.push(id + '->' + nid + ' missing'); continue; }
    var dx = Math.abs(c.pos.x - nc.pos.x);
    var dy = Math.abs(c.pos.y - nc.pos.y);
    if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) {
      violations.push(id + '(' + c.pos.x + ',' + c.pos.y + ')->' + nid + '(' + nc.pos.x + ',' + nc.pos.y + ')');
    }
    var dir;
    if (nc.pos.x > c.pos.x) dir = 'R';
    else if (nc.pos.x < c.pos.x) dir = 'L';
    else if (nc.pos.y > c.pos.y) dir = 'D';
    else dir = 'U';
    if (dirs[dir]) violations.push(id + ' dup ' + dir);
    dirs[dir] = nid;
  }
}
console.log('Violations:', violations.length);
if (violations.length > 0) violations.slice(0, 10).forEach(function(v) { console.log('  ' + v); });

// 统计
var wildCount = 0, buildCount = 0, pathCount = 0;
for (var id in cells) {
  if (cells[id].type === 'wild') {
    if (cells[id].name === '小径') pathCount++;
    else wildCount++;
  }
  else buildCount++;
}
console.log('Wild:', wildCount, 'Path:', pathCount, 'Building:', buildCount);

// 输出
var mapData = {
  meta: { name: '修真大陆', totalCells: totalCells, version: 3 },
  cells: cells
};

var output = 'module.exports = ' + JSON.stringify(mapData) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');

// 也输出坐标范围
var xs = [], ys = [];
for (var id in cells) { xs.push(cells[id].pos.x); ys.push(cells[id].pos.y); }
console.log('X range:', Math.min.apply(null, xs), '-', Math.max.apply(null, xs));
console.log('Y range:', Math.min.apply(null, ys), '-', Math.max.apply(null, ys));
