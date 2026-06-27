// fix_map_v4.js - 保留原地图拓扑和形状，压缩坐标到紧凑网格
// 策略：
// 1. 保留原地图的连接拓扑（谁和谁连通）
// 2. 用力导向布局把格子排列成紧凑的不规则网格
// 3. 确保每条连接的两个格子物理上紧邻
// 4. 每个方向最多1个邻居
//
// 实现方式：图着色式布局
// - 从中心BFS
// - 每个格子放到网格上，邻居放到紧邻位置
// - 用回溯处理冲突
// - 如果邻居数>4，拆分（创建中间连接点）

var fs = require('fs');
var origMap = JSON.parse(fs.readFileSync('data/map.json', 'utf8'));
var origCells = origMap.cells;

// 构建邻接表（去重、双向确认）
var adjList = {};
for (var id in origCells) {
  adjList[id] = [];
}
for (var id in origCells) {
  var conns = origCells[id].connections || [];
  for (var i = 0; i < conns.length; i++) {
    var nid = conns[i];
    if (!origCells[nid]) continue;
    if (adjList[id].indexOf(nid) < 0) adjList[id].push(nid);
    if (adjList[nid].indexOf(id) < 0) adjList[nid].push(id);
  }
}

// 对于度>4的节点，拆分成链
// 策略：把度>4的节点拆成一条链，每个子节点最多4度
var nodeIdCounter = 1000;
var splitNodes = {}; // original id -> [sub ids]
var allAdjList = {}; // new adjacency list after splitting
var nodeInfo = {}; // id -> original cell info

for (var id in origCells) {
  nodeInfo[id] = origCells[id];
}

for (var id in adjList) {
  var neighbors = adjList[id];
  if (neighbors.length <= 4) {
    allAdjList[id] = neighbors.slice();
    continue;
  }
  
  // 需要拆分：创建链
  // 保留2个邻居给原始节点，其余分配给子节点
  var subIds = [id]; // 第一个就是原始id
  var remaining = neighbors.slice();
  
  // 原始节点保留前2个邻居
  allAdjList[id] = [remaining[0], remaining[1]];
  remaining = remaining.slice(2);
  
  // 每个子节点最多3个连接（1连前一个子节点/原始，2连邻居）
  var prevId = id;
  while (remaining.length > 0) {
    var subId = id + '_sub' + (subIds.length - 1);
    subIds.push(subId);
    
    // 创建子节点信息（继承原节点属性）
    nodeInfo[subId] = {
      id: subId,
      name: origCells[id].name + (subIds.length > 1 ? '·' + (subIds.length - 1) : ''),
      type: origCells[id].type,
      biome: origCells[id].biome || 'plain',
      level: origCells[id].level || 1,
      building: origCells[id].building || '',
      sect: origCells[id].sect || '',
      teleport: false,
      boss: origCells[id].boss || false,
      secret: origCells[id].secret || false
    };
    
    allAdjList[subId] = [prevId]; // 连前一个
    allAdjList[prevId].push(subId); // 双向
    
    // 分配2个邻居
    var take = Math.min(2, remaining.length);
    for (var t = 0; t < take; t++) {
      allAdjList[subId].push(remaining[t]);
      // 反向也要连到subId而不是id
      var idx = allAdjList[remaining[t]] ? allAdjList[remaining[t]].indexOf(id) : -1;
      if (idx >= 0) {
        allAdjList[remaining[t]][idx] = subId;
      } else {
        if (!allAdjList[remaining[t]]) allAdjList[remaining[t]] = [];
        allAdjList[remaining[t]].push(subId);
      }
      remaining = remaining.slice(1);
      take = Math.min(2, remaining.length); // re-evaluate
    }
    
    prevId = subId;
  }
  
  splitNodes[id] = subIds;
}

// 验证所有节点度数<=4
var maxDegree = 0;
for (var id in allAdjList) {
  if (allAdjList[id].length > maxDegree) maxDegree = allAdjList[id].length;
  if (allAdjList[id].length > 4) {
    console.log('WARNING: ' + id + ' has degree ' + allAdjList[id].length);
  }
}
console.log('Max degree after split:', maxDegree);

// BFS布局
var placed = {}; // id -> {x, y}
var grid = {};   // "x,y" -> id
var DIRS = [
  { dx: 0, dy: -1 }, // up
  { dx: 1, dy: 0 },  // right
  { dx: 0, dy: 1 },  // down
  { dx: -1, dy: 0 }  // left
];

function place(id, x, y) {
  placed[id] = { x: x, y: y };
  grid[x + ',' + y] = id;
}

function isFree(x, y) {
  return !grid[x + ',' + y];
}

// 从 central_plaza 开始
var startId = 'central_plaza';
place(startId, 25, 32);

var queue = [startId];
var visited = {};
visited[startId] = true;

while (queue.length > 0) {
  var curr = queue.shift();
  var currPos = placed[curr];
  var neighbors = allAdjList[curr] || [];
  
  // 对邻居排序：已放置的优先（可能需要方向匹配）
  var unplaced = [];
  for (var i = 0; i < neighbors.length; i++) {
    if (!visited[neighbors[i]]) {
      unplaced.push(neighbors[i]);
    }
  }
  
  // 为每个未放置邻居找方向
  for (var i = 0; i < unplaced.length; i++) {
    var nid = unplaced[i];
    var placed_ok = false;
    
    // 优先选已有邻居也相邻的方向
    // 简单起见：按方向顺序放
    for (var d = 0; d < 4; d++) {
      var nx = currPos.x + DIRS[d].dx;
      var ny = currPos.y + DIRS[d].dy;
      if (isFree(nx, ny)) {
        place(nid, nx, ny);
        placed_ok = true;
        break;
      }
    }
    
    if (!placed_ok) {
      // 扩展搜索
      for (var r = 2; r <= 5 && !placed_ok; r++) {
        for (var d = 0; d < 4; d++) {
          var nx = currPos.x + DIRS[d].dx * r;
          var ny = currPos.y + DIRS[d].dy * r;
          // 检查路径上是否有空位可连续放置
          if (isFree(nx, ny)) {
            // 先填充中间的路径格
            var prevId2 = curr;
            for (var step = 1; step < r; step++) {
              var mx = currPos.x + DIRS[d].dx * step;
              var my = currPos.y + DIRS[d].dy * step;
              if (isFree(mx, my)) {
                // 创建连接桥
                var midId = '_bridge_' + nodeIdCounter++;
                nodeInfo[midId] = {
                  id: midId, name: '小径', type: 'wild', biome: 'plain',
                  level: 1, building: '', sect: '', teleport: false, boss: false, secret: false
                };
                place(midId, mx, my);
                allAdjList[midId] = [prevId2];
                allAdjList[prevId2].push(midId);
                prevId2 = midId;
              } else {
                // 位置被占，连过去
                var existingId = grid[mx + ',' + my];
                if (allAdjList[prevId2].indexOf(existingId) < 0) allAdjList[prevId2].push(existingId);
                if (allAdjList[existingId].indexOf(prevId2) < 0) allAdjList[existingId].push(prevId2);
                prevId2 = existingId;
              }
            }
            // 放目标节点
            place(nid, nx, ny);
            allAdjList[nid].push(prevId2);
            allAdjList[prevId2].push(nid);
            placed_ok = true;
            break;
          }
        }
      }
    }
    
    if (!visited[nid]) {
      visited[nid] = true;
      queue.push(nid);
    }
  }
}

// 处理未访问的节点
for (var id in allAdjList) {
  if (!placed[id]) {
    var maxY = 0;
    for (var pid in placed) { if (placed[pid].y > maxY) maxY = placed[pid].y; }
    place(id, 0, maxY + 1);
  }
}

// 构建最终格子数据（基于物理邻接）
var finalCells = {};
for (var id in placed) {
  var info = nodeInfo[id];
  if (!info) continue;
  
  var pos = placed[id];
  var connections = [];
  
  // 只连接物理紧邻的格子
  for (var d = 0; d < 4; d++) {
    var nk = (pos.x + DIRS[d].dx) + ',' + (pos.y + DIRS[d].dy);
    var nid = grid[nk];
    if (nid && nodeInfo[nid]) {
      connections.push(nid);
    }
  }
  
  finalCells[id] = {
    id: id,
    name: info.name,
    type: info.type,
    biome: info.biome || 'plain',
    pos: { x: pos.x, y: pos.y },
    connections: connections,
    level: info.level || 1,
    building: info.building || '',
    sect: info.sect || '',
    teleport: info.teleport || false,
    boss: info.boss || false,
    secret: info.secret || false
  };
}

// 验证
var violations = [];
for (var id in finalCells) {
  var c = finalCells[id];
  var dirMap = {};
  for (var j = 0; j < c.connections.length; j++) {
    var nid = c.connections[j];
    var nc = finalCells[nid];
    if (!nc) { violations.push('MISSING: ' + id + '->' + nid); continue; }
    var dx = Math.abs(c.pos.x - nc.pos.x);
    var dy = Math.abs(c.pos.y - nc.pos.y);
    if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) {
      violations.push('NON_ADJ: ' + id + '->' + nid);
    }
    var dir;
    if (nc.pos.x > c.pos.x) dir = 'R';
    else if (nc.pos.x < c.pos.x) dir = 'L';
    else if (nc.pos.y > c.pos.y) dir = 'D';
    else dir = 'U';
    if (dirMap[dir]) violations.push('DUP: ' + id + ' ' + dir);
    dirMap[dir] = nid;
  }
}

// BFS连通性
function bfs2(startId) {
  var vis = {};
  var q = [startId];
  vis[startId] = true;
  while (q.length > 0) {
    var curr = q.shift();
    var c = finalCells[curr];
    if (!c) continue;
    for (var i = 0; i < c.connections.length; i++) {
      if (!vis[c.connections[i]]) { vis[c.connections[i]] = true; q.push(c.connections[i]); }
    }
  }
  return Object.keys(vis).length;
}

var total = Object.keys(finalCells).length;
var reachable = bfs2(startId);
var xs = [], ys = [];
for (var id in finalCells) { xs.push(finalCells[id].pos.x); ys.push(finalCells[id].pos.y); }

console.log('Total cells:', total);
console.log('Reachable:', reachable);
console.log('Violations:', violations.length);
if (violations.length > 0) violations.slice(0, 10).forEach(function(v) { console.log('  ' + v); });
console.log('X range:', Math.min.apply(null, xs), '-', Math.max.apply(null, xs));
console.log('Y range:', Math.min.apply(null, ys), '-', Math.max.apply(null, ys));
console.log('Grid:', (Math.max.apply(null,xs)-Math.min.apply(null,xs)+1), 'x', (Math.max.apply(null,ys)-Math.min.apply(null,ys)+1));

var wildC = 0, buildC = 0, pathC = 0;
for (var id in finalCells) {
  if (finalCells[id].name === '小径' || finalCells[id].id.indexOf('_bridge_') >= 0 || finalCells[id].id.indexOf('_sub') >= 0) pathC++;
  else if (finalCells[id].type === 'wild') wildC++;
  else buildC++;
}
console.log('Wild:', wildC, 'Path/Bridge/Sub:', pathC, 'Building:', buildC);

// 更新renderer常量
console.log('MAP_COLS:', Math.max.apply(null,xs)-Math.min.apply(null,xs)+1);
console.log('MAP_ROWS:', Math.max.apply(null,ys)-Math.min.apply(null,ys)+1);
console.log('Offset: x=' + Math.min.apply(null,xs) + ', y=' + Math.min.apply(null,ys));

// 保存
var mapData = {
  meta: { name: '修真大陆', totalCells: total, version: 3 },
  cells: finalCells
};
var output = 'module.exports = ' + JSON.stringify(mapData) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');
