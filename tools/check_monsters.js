var m = require('../data/monsters.js');
var d = require('../data/items.js');
var count = 0;
for (var id in m) {
  var mon = m[id];
  var drops = mon.drops || [];
  if (drops.length === 0) continue;
  count++;
  var dropStr = drops.map(function(dr) {
    var item = d[dr.id];
    var type = item ? item.type : 'unknown';
    return dr.id + '(x' + dr.count[0] + '-' + dr.count[1] + ',r=' + dr.rate + ')[' + type + ']';
  }).join(', ');
  console.log('[' + id + '] ' + mon.name + ' lv' + mon.minLevel + '-' + mon.maxLevel + ': ' + dropStr);
}
console.log('\nTotal monsters with drops: ' + count);
console.log('Total monsters: ' + Object.keys(m).length);
