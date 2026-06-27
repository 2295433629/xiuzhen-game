// 修复地图数据：给野外格分配 spawnTable
// 规则：biome + level → "biome_lvN"
require('../test/wx_polyfill');
var fs = require('fs');
var path = require('path');

var Game = require('../core/game.js');
var D = Game.data;
var cells = D.map.cells;

// 检查可用的 spawnTables
var stKeys = Object.keys(D.spawnTables);
console.log('可用 spawnTables:', stKeys.length);

// 统计
var fixed = 0, skipped = 0, noMatch = 0;
var noMatches = [];

// 给每个野外格分配 spawnTable
Object.values(cells).forEach(function(c) {
  if (c.type !== 'wild') return;
  if (c.spawnTable) { skipped++; return; } // 已有
  
  var biome = c.biome;
  var level = c.level || 1;
  
  // 尝试匹配 "biome_lvN"
  var key = biome + '_lv' + level;
  if (D.spawnTables[key]) {
    c.spawnTable = key;
    fixed++;
  } else {
    // 尝试降级/升级 level
    var found = false;
    for (var lv = level; lv >= 1; lv--) {
      var k = biome + '_lv' + lv;
      if (D.spawnTables[k]) {
        c.spawnTable = k;
        fixed++;
        found = true;
        break;
      }
    }
    if (!found) {
      // 尝试升 level
      for (var lv2 = level + 1; lv2 <= 8; lv2++) {
        var k2 = biome + '_lv' + lv2;
        if (D.spawnTables[k2]) {
          c.spawnTable = k2;
          fixed++;
          found = true;
          break;
        }
      }
    }
    if (!found) {
      // fallback: 用 plain_lv1
      c.spawnTable = 'plain_lv1';
      noMatch++;
      noMatches.push(c.id + ' biome=' + biome + ' lv=' + level);
    }
  }
});

console.log('已修复:', fixed);
console.log('已有跳过:', skipped);
console.log('无匹配(fallback plain_lv1):', noMatch);
if (noMatches.length > 0) {
  console.log('无匹配列表:');
  noMatches.forEach(function(x) { console.log('  ' + x); });
}

// 写回 data/map.js
var mapObj = { cells: cells };
var jsContent = '// Auto-generated map data with spawnTable assignments\nvar mapData = ' + JSON.stringify(mapObj, null, 2) + ';\nmodule.exports = mapData;\n';
var outPath = path.join(__dirname, '..', 'data', 'map.js');
fs.writeFileSync(outPath, jsContent, 'utf8');
console.log('已写入:', outPath);

// 验证
var verify = 0;
Object.values(cells).forEach(function(c) {
  if (c.type === 'wild' && !c.spawnTable) verify++;
});
console.log('验证 - 无 spawnTable 的野外格:', verify);
