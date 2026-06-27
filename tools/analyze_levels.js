var data = require('../data/map.js');
var cells = data.cells;
var byLevel = {};
for (var id in cells) {
  var lv = cells[id].level || 0;
  if (!byLevel[lv]) byLevel[lv] = [];
  byLevel[lv].push(id);
}
var sorted = Object.keys(byLevel).sort(function(a,b){return a-b});
var totalCells = Object.keys(cells).length;
console.log('Total cells: ' + totalCells);
sorted.forEach(function(lv){
  var arr = byLevel[lv];
  var total = arr.length;
  var same = 0, total2 = 0;
  arr.forEach(function(id){
    var parts = id.split('_');
    var x = parseInt(parts[1]), y = parseInt(parts[2]);
    var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    dirs.forEach(function(d){
      var nid = 'c_'+(x+d[0])+'_'+(y+d[1]);
      if (cells[nid] && (cells[nid].level||0) === parseInt(lv)) same++;
      total2++;
    });
  });
  console.log('Level ' + lv + ': count=' + total + ' (' + (total/totalCells*100).toFixed(1) + '%), same_neighbor=' + same + '/' + total2 + ' (' + (same/total2*100).toFixed(1) + '%)');
});
