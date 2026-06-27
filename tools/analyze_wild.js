var data = require('../data/map.js');
var cells = data.cells;

// Find all sect gates and get their positions
var sectGates = {};
for (var id in cells) {
  var c = cells[id];
  if (c.building === 'sect_gate') {
    sectGates[c.sect] = {x: c.pos.x, y: c.pos.y, name: c.name};
  }
}
console.log('Sect gates:');
for (var s in sectGates) {
  console.log('  ' + s + ': (' + sectGates[s].x + ',' + sectGates[s].y + ')');
}

// Compute distance from each wild cell to nearest sect
var wildCells = [];
var maxDist = 0;
for (var id in cells) {
  var c = cells[id];
  if (c.type === 'wild') {
    var minDist = Infinity;
    for (var s in sectGates) {
      var d = Math.abs(c.pos.x - sectGates[s].x) + Math.abs(c.pos.y - sectGates[s].y);
      if (d < minDist) minDist = d;
    }
    c._dist = minDist;
    wildCells.push({id: id, level: c.level || 1, dist: minDist});
    if (minDist > maxDist) maxDist = minDist;
  }
}

console.log('\nWild cells: ' + wildCells.length);
console.log('Max dist from any sect: ' + maxDist);

// Group wild cells by level, show avg dist
var byLevel = {};
wildCells.forEach(function(wc){
  var lv = wc.level;
  if (!byLevel[lv]) byLevel[lv] = {count:0, distSum:0, dists:[]};
  byLevel[lv].count++;
  byLevel[lv].distSum += wc.dist;
  byLevel[lv].dists.push(wc.dist);
});
console.log('\nLevel -> avg distance from nearest sect, (min/max dist):');
Object.keys(byLevel).sort(function(a,b){return a-b}).forEach(function(lv){
  var d = byLevel[lv];
  var avg = (d.distSum/d.count).toFixed(1);
  var min = Math.min.apply(null, d.dists);
  var max = Math.max.apply(null, d.dists);
  console.log('  Lv' + lv + ': avgDist=' + avg + ' (min=' + min + ', max=' + max + '), count=' + d.count);
});

// Show distribution of current levels
console.log('\nLevel distribution:');
Object.keys(byLevel).sort(function(a,b){return a-b}).forEach(function(lv){
  console.log('  Lv' + lv + ': ' + byLevel[lv].count + ' cells');
});
