var data = require('../data/map.js');
var cells = data.cells;
var sects = {};
for (var id in cells) {
  var c = cells[id];
  if (c.type === 'sect_gate') {
    var parts = id.split('_');
    sects[c.sect] = {x: parseInt(parts[1]), y: parseInt(parts[2]), name: c.name};
  }
}
console.log('Sects:');
for (var s in sects) {
  console.log('  ' + s + ': (' + sects[s].x + ',' + sects[s].y + ') ' + sects[s].name);
}
// Compute avg distance of each level from nearest sect
var byLevel = {};
for (var id in cells) {
  var lv = cells[id].level || 0;
  if (!byLevel[lv]) byLevel[lv] = [];
  var c = cells[id];
  var parts = id.split('_');
  var x = parseInt(parts[1]), y = parseInt(parts[2]);
  var minDist = Infinity;
  for (var s in sects) {
    var d = Math.abs(x - sects[s].x) + Math.abs(y - sects[s].y);
    if (d < minDist) minDist = d;
  }
  byLevel[lv].push(minDist);
}
var sorted = Object.keys(byLevel).sort(function(a,b){return a-b});
console.log('\nAvg min-dist-to-sect by level:');
sorted.forEach(function(lv){
  var arr = byLevel[lv];
  var sum = arr.reduce(function(a,b){return a+b;},0);
  console.log('  Level ' + lv + ': avgDist=' + (sum/arr.length).toFixed(1) + ', count=' + arr.length);
});
