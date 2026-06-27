var d = require('../data/items.js');
var ids = ['reed_cap','iron_helm','dragon_helm','immortal_crown','jade_pendant','dragon_ring','void_charm','straw_sandals','iron_boots','spirit_wing_boots','immortal_cloud_boots'];
ids.forEach(function(id) {
  if (d[id]) {
    var s = d[id].stats || {};
    var stats = Object.keys(s).map(function(k){ return k+'+'+s[k]; }).join(',');
    console.log('OK ' + id + ': ' + d[id].name + ' [' + d[id].type + '] r' + d[id].rarity + ' ' + stats);
  } else {
    console.log('MISSING: ' + id);
  }
});
console.log('Total items: ' + Object.keys(d).length);
