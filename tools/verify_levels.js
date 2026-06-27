var data = require('../data/map.js');
var cells = data.cells;

// Build position index
var posIndex = {};
for (var id in cells) {
  var c = cells[id];
  var key = c.pos.x + ',' + c.pos.y;
  posIndex[key] = id;
}

// Check levels
var wildIds = Object.keys(cells).filter(function(id){ return cells[id].type === 'wild'; });
var levelStats = {};
wildIds.forEach(function(id){
  var c = cells[id];
  var lv = c.level || 1;
  if (!levelStats[lv]) levelStats[lv] = {count:0, same:0, total:0};
  levelStats[lv].count++;
  var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  dirs.forEach(function(d){
    var nx = c.pos.x + d[0], ny = c.pos.y + d[1];
    var key = nx + ',' + ny;
    if (posIndex[key]) {
      var nlv = cells[posIndex[key]].level || 0;
      if (nlv === lv) levelStats[lv].same++;
      levelStats[lv].total++;
    }
  });
});

console.log('Level distribution + clustering (after distance-band reassignment):');
Object.keys(levelStats).sort(function(a,b){return a-b}).forEach(function(lv){
  var s = levelStats[lv];
  console.log('  Lv' + lv + ': count=' + s.count + ', same_neighbor=' + s.same + '/' + s.total + ' (' + (s.total > 0 ? (s.same/s.total*100).toFixed(1) : 0) + '%)');
});
