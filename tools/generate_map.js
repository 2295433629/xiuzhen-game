// generate_map.js - 严格网格地图生成器
// 规则：每个格子只连接上下左右紧邻格，每方向最多1个邻居，坐标不重叠
// 目标：320格，6宗门+中央，11群系

var fs = require('fs');

var COLS = 20;  // x: 0~19
var ROWS = 16;  // y: 0~15
var TOTAL = COLS * ROWS; // 320

// 群系定义
var BIOMES = {
  plain: { color: '#81c784', name: '草原' },
  forest: { color: '#388e3c', name: '森林' },
  mountain: { color: '#a1887f', name: '山地' },
  desert: { color: '#ffcc80', name: '沙漠' },
  ice: { color: '#b3e5fc', name: '冰原' },
  metal: { color: '#b0bec5', name: '矿脉' },
  swamp: { color: '#558b2f', name: '沼泽' },
  cave: { color: '#311b92', name: '洞穴' },
  island: { color: '#4fc3f7', name: '岛屿' },
  spring: { color: '#ef9a9a', name: '灵泉' },
  void: { color: '#1a1a2e', name: '虚空' }
};

// 宗门定义（区域中心+颜色+建筑）
var SECTS = [
  { id: 'aoyun', name: '傲云宗', biome: 'mountain', cx: 15, cy: 2, color: '#e0e0e0',
    buildings: ['plaza','forge_room','shop','arena'] },
  { id: 'wanjian', name: '万剑阁', biome: 'metal', cx: 4, cy: 2, color: '#b0bec5',
    buildings: ['plaza','forge_room','shop','task_hall'] },
  { id: 'lingmu', name: '灵木派', biome: 'forest', cx: 4, cy: 12, color: '#388e3c',
    buildings: ['plaza','alchemy_room','shop','task_hall'] },
  { id: 'huolian', name: '火炼山', biome: 'desert', cx: 10, cy: 13, color: '#ff9800',
    buildings: ['plaza','forge_room','alchemy_room','shop'] },
  { id: 'bingji', name: '冰极宫', biome: 'ice', cx: 10, cy: 1, color: '#b3e5fc',
    buildings: ['plaza','alchemy_room','shop','arena'] },
  { id: 'wandu', name: '万毒谷', biome: 'swamp', cx: 15, cy: 12, color: '#558b2f',
    buildings: ['plaza','alchemy_room','shop','arena'] }
];

// 中央广场
var CENTER = { cx: 10, cy: 7 };

// 生成群系地图（基于区域划分+噪声）
function generateBiomeMap() {
  var map = [];
  for (var y = 0; y < ROWS; y++) {
    map[y] = [];
    for (var x = 0; x < COLS; x++) {
      map[y][x] = 'plain'; // default
    }
  }

  // 为每个宗门画区域（3x3到4x4范围）
  for (var s = 0; s < SECTS.length; s++) {
    var sect = SECTS[s];
    var r = 2; // 半径
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var nx = sect.cx + dx;
        var ny = sect.cy + dy;
        if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
          map[ny][nx] = sect.biome;
        }
      }
    }
  }

  // 中央区域
  var cr = 1;
  for (var dy = -cr; dy <= cr; dy++) {
    for (var dx = -cr; dx <= cr; dx++) {
      var nx = CENTER.cx + dx;
      var ny = CENTER.cy + dy;
      if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
        map[ny][nx] = 'plain';
      }
    }
  }

  // 散布特殊群系
  var specials = [
    { x: 7, y: 4, biome: 'spring', r: 1 },
    { x: 13, y: 5, biome: 'cave', r: 1 },
    { x: 2, y: 7, biome: 'forest', r: 2 },
    { x: 17, y: 7, biome: 'mountain', r: 2 },
    { x: 7, y: 10, biome: 'swamp', r: 1 },
    { x: 13, y: 10, biome: 'desert', r: 1 },
    { x: 10, y: 5, biome: 'cave', r: 0 }
  ];
  for (var i = 0; i < specials.length; i++) {
    var sp = specials[i];
    for (var dy = -sp.r; dy <= sp.r; dy++) {
      for (var dx = -sp.r; dx <= sp.r; dx++) {
        var nx = sp.x + dx;
        var ny = sp.y + dy;
        if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
          // Don't overwrite sect centers
          var isSectCenter = false;
          for (var s = 0; s < SECTS.length; s++) {
            if (SECTS[s].cx === nx && SECTS[s].cy === ny) isSectCenter = true;
          }
          if (!isSectCenter) map[ny][nx] = sp.biome;
        }
      }
    }
  }

  return map;
}

// 分配等级（基于距中央的距离）
function getLevel(x, y) {
  var dx = x - CENTER.cx;
  var dy = y - CENTER.cy;
  var dist = Math.sqrt(dx * dx + dy * dy);
  if (dist <= 3) return 1;
  if (dist <= 5) return 2;
  if (dist <= 7) return 3;
  if (dist <= 9) return 5;
  return 8;
}

// 判断是否为宗门建筑格
function getSectAt(x, y) {
  for (var s = 0; s < SECTS.length; s++) {
    var sect = SECTS[s];
    if (x === sect.cx && y === sect.cy) return { sect: sect, building: 'plaza', isMain: true };
    // 建筑在宗门中心周围
    var r = 1;
    if (Math.abs(x - sect.cx) <= r && Math.abs(y - sect.cy) <= r) {
      var dx = x - sect.cx;
      var dy = y - sect.cy;
      // 根据相对位置分配建筑
      if (dx === 0 && dy === -1) return { sect: sect, building: sect.buildings[1] || 'shop', isMain: false };
      if (dx === 1 && dy === 0) return { sect: sect, building: sect.buildings[2] || 'shop', isMain: false };
      if (dx === 0 && dy === 1) return { sect: sect, building: sect.buildings[3] || 'arena', isMain: false };
      if (dx === -1 && dy === 0) return { sect: sect, building: 'shop', isMain: false };
    }
  }
  return null;
}

// 命名
var nameCounter = {};
function getName(x, y, biome, sectInfo) {
  if (sectInfo) {
    var prefix = sectInfo.sect.name;
    if (sectInfo.isMain) return prefix + '广场';
    var buildingNames = {
      'plaza': '广场', 'forge_room': '炼器房', 'alchemy_room': '炼丹房',
      'shop': '杂货铺', 'arena': '演武场', 'task_hall': '任务堂',
      'gate': '山门', 'teleport_hub': '传送阵'
    };
    return prefix + (buildingNames[sectInfo.building] || '建筑');
  }
  // 中央广场
  if (x === CENTER.cx && y === CENTER.cy) return '中央广场';

  var biomeNames = {
    plain: '草原', forest: '密林', mountain: '山岳', desert: '沙漠',
    ice: '冰原', metal: '矿脉', swamp: '沼泽', cave: '洞穴',
    island: '孤岛', spring: '灵泉', void: '虚空'
  };
  var base = biomeNames[biome] || '荒野';
  var key = biome + '_' + x + '_' + y;
  if (!nameCounter[biome]) nameCounter[biome] = 0;
  nameCounter[biome]++;
  return base + nameCounter[biome];
}

// 主生成
function generate() {
  var biomeMap = generateBiomeMap();
  var cells = {};

  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      var id = 'c_' + x + '_' + y;
      var biome = biomeMap[y][x];
      var sectInfo = getSectAt(x, y);
      var isCenter = (x === CENTER.cx && y === CENTER.cy);

      // 确定类型
      var type, building, sect, teleport;
      if (sectInfo) {
        type = 'building';
        building = sectInfo.building;
        sect = sectInfo.sect.id;
        teleport = (building === 'plaza');
      } else if (isCenter) {
        type = 'building';
        building = 'teleport_hub';
        teleport = true;
        sect = '';
      } else {
        type = 'wild';
        building = '';
        sect = '';
        teleport = false;
      }

      var name = getName(x, y, biome, sectInfo);

      // 计算连接：只连上下左右紧邻格
      var connections = [];
      // 上
      if (y > 0) connections.push('c_' + x + '_' + (y - 1));
      // 下
      if (y < ROWS - 1) connections.push('c_' + x + '_' + (y + 1));
      // 左
      if (x > 0) connections.push('c_' + (x - 1) + '_' + y);
      // 右
      if (x < COLS - 1) connections.push('c_' + (x + 1) + '_' + y);

      cells[id] = {
        id: id,
        name: name,
        type: type,
        biome: biome,
        pos: { x: x, y: y },
        connections: connections,
        level: type === 'wild' ? getLevel(x, y) : 0,
        building: building,
        sect: sect,
        teleport: teleport,
        boss: false,
        secret: false
      };

      // 边角放BOSS
      if (type === 'wild') {
        var dx = x - CENTER.cx;
        var dy = y - CENTER.cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= 9 && x % 3 === 0 && y % 3 === 0) {
          cells[id].boss = true;
        }
        if (dist >= 7 && ((x + y) % 7 === 0)) {
          cells[id].secret = true;
        }
      }
    }
  }

  // 验证
  var violations = [];
  var posSet = {};
  for (var id in cells) {
    var c = cells[id];
    var key = c.pos.x + ',' + c.pos.y;
    if (posSet[key]) violations.push('POS_OVERLAP: ' + id + ' and ' + posSet[key]);
    posSet[key] = id;

    var dirs = {};
    for (var i = 0; i < c.connections.length; i++) {
      var nid = c.connections[i];
      var nc = cells[nid];
      if (!nc) { violations.push('MISSING: ' + id + '->' + nid); continue; }
      var ddx = Math.abs(c.pos.x - nc.pos.x);
      var ddy = Math.abs(c.pos.y - nc.pos.y);
      if (!((ddx === 1 && ddy === 0) || (ddx === 0 && ddy === 1))) {
        violations.push('NON_ADJACENT: ' + id + '->' + nid);
      }
      var dir = '';
      if (nc.pos.x > c.pos.x) dir = 'R';
      else if (nc.pos.x < c.pos.x) dir = 'L';
      else if (nc.pos.y > c.pos.y) dir = 'D';
      else dir = 'U';
      if (dirs[dir]) violations.push('DUP_DIR: ' + id + ' dir ' + dir);
      dirs[dir] = nid;
    }
  }

  console.log('Total cells:', Object.keys(cells).length);
  console.log('Violations:', violations.length);
  if (violations.length > 0) violations.slice(0, 10).forEach(function(v) { console.log('  ' + v); });

  // 统计
  var wildCount = 0, buildCount = 0, teleportCount = 0;
  for (var id in cells) {
    if (cells[id].type === 'wild') wildCount++;
    else buildCount++;
    if (cells[id].teleport) teleportCount++;
  }
  console.log('Wild:', wildCount, 'Building:', buildCount, 'Teleports:', teleportCount);

  return {
    meta: { name: '修真大陆', totalCells: Object.keys(cells).length, version: 2 },
    cells: cells
  };
}

var mapData = generate();

// 输出为JS模块
var output = 'module.exports = ' + JSON.stringify(mapData, null, 0) + ';\n';
fs.writeFileSync('data/map.js', output, 'utf8');
console.log('Written to data/map.js (' + Math.round(output.length / 1024) + 'KB)');

// 也更新渲染器的MAP_COLS/MAP_ROWS
console.log('COLS=' + COLS + ' ROWS=' + ROWS);
console.log('Done!');
