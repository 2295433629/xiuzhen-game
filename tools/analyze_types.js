var data = require('../data/map.js');
var cells = data.cells;
// Find sect-related cells
var sectCells = [], gateCells = [], typeCounts = {};
for (var id in cells) {
  var c = cells[id];
  var t = c.type || 'none';
  typeCounts[t] = (typeCounts[t] || 0) + 1;
  if (c.sect) sectCells.push({id:id, c:c});
  if (c.isGate) gateCells.push({id:id, c:c});
}
console.log('Cell types:');
for (var t in typeCounts) console.log('  ' + t + ': ' + typeCounts[t]);
console.log('\nSect cells (first 5):');
sectCells.slice(0,5).forEach(function(x){ console.log('  ' + x.id + ':', JSON.stringify(x.c)); });
console.log('\nGate cells (first 5):');
gateCells.slice(0,5).forEach(function(x){ console.log('  ' + x.id + ':', JSON.stringify(x.c)); });
// Find cells by sect name
var aoyunCells = [];
for (var id in cells) {
  var c = cells[id];
  if (c.sect === 'aoyun' || (c.name && c.name.indexOf('傲云') >= 0)) {
    aoyunCells.push(id);
  }
}
console.log('\nAoyun sect cells: ' + aoyunCells.length);
if (aoyunCells.length > 0) console.log('  sample:', aoyunCells.slice(0,3));
