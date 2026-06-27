var d = require('../data/items.js');

// Find ALL categories used
var cats = {};
for (var id in d) {
  var c = d[id].category || 'null';
  if (!cats[c]) cats[c] = [];
  cats[c].push(id);
}
console.log('All categories:');
for (var c in cats) console.log('  ' + c + ': ' + cats[c].length + ' items');
console.log('');

// Equipment by type field
console.log('=== Equipment by type ===');
var equip = {};
for (var id in d) {
  var t = d[id].type;
  if (t === 'weapon' || t === 'body' || t === 'accessory') {
    equip[id] = d[id];
  }
}
var byType = {};
for (var id in equip) {
  var t = equip[id].type;
  if (!byType[t]) byType[t] = [];
  byType[t].push(id);
}
for (var t in byType) {
  console.log('\n[' + t + '] (' + byType[t].length + '):');
  byType[t].sort().forEach(function(id) {
    var e = equip[id];
    var stats = [];
    var s = e.stats || {};
    if (s.atk) stats.push('atk+' + s.atk);
    if (s.def) stats.push('def+' + s.def);
    if (s.hp) stats.push('hp+' + s.hp);
    if (s.mp) stats.push('mp+' + s.mp);
    if (s.crit) stats.push('crit+' + s.crit);
    if (s.spd) stats.push('spd+' + s.spd);
    if (s.atkPct) stats.push('atk%+' + s.atkPct);
    console.log('  ' + id + ': ' + e.name + ' | ' + stats.join(', ') + ' | rarity:' + e.rarity);
  });
}

// Check start items
console.log('\n=== Start Items ===');
var start = ['wood_sword','cloth_robe','spirit_grass','heal_herb'];
start.forEach(function(id) {
  if (d[id]) console.log('  ' + id + ': ' + JSON.stringify(d[id]));
  else console.log('  MISSING: ' + id);
});

// Check recipes (crafting + alchemy merged)
var rd = require('../data/recipes.js');
console.log('\n=== Recipes (' + Object.keys(rd).length + ') ===');
for (var id in rd) {
  var r = rd[id];
  console.log('  [' + r.type + '] ' + r.name + ': ' + (r.ingredients||[]).map(function(i){ return i.id+'x'+i.count; }).join('+') + ' -> ' + r.output.id + 'x' + r.output.count);
}

// Check player start from game.js
var gm = require('../data/game.js');
if (gm && gm.PLAYER_START) {
  console.log('\n=== Player Start ===');
  console.log('  equipped:', JSON.stringify(gm.PLAYER_START.equipped));
  console.log('  inventory:', JSON.stringify(gm.PLAYER_START.items));
}
