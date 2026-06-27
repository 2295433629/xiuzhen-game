var data = require('../data/map.js');
var cells = data.cells;

// Sample some wild cells to see their structure
var wildIds = [];
for (var id in cells) {
  if (cells[id].type === 'wild') { wildIds.push(id); }
}
console.log('Sample wild cell IDs:', wildIds.slice(0, 10));
console.log('Total wild:', wildIds.length);

// Check neighbors for first wild cell
var first = wildIds[0];
console.log('\nFirst wild cell:', first, JSON.stringify(cells[first]));
var parts = first.split('_');
var x = parseInt(parts[1]), y = parseInt(parts[2]);
console.log('pos: x=' + x + ', y=' + y);

// Try neighbor lookups
var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
dirs.forEach(function(d){
  var nid = 'c_'+(x+d[0])+'_'+(y+d[1]);
  console.log('  neighbor ' + nid + ':', cells[nid] ? (cells[nid].type + ', level=' + cells[nid].level) : 'NOT FOUND');
});
