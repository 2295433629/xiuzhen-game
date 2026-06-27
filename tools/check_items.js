var d = require('../data/items.js');
var byR = {};
for (var i in d) {
  var r = d[i].rarity || 1;
  if (!byR[r]) byR[r] = [];
  byR[r].push({ id: i, name: d[i].name, type: d[i].type, stats: d[i].stats, sell: d[i].sellPrice });
}
for (var r in byR) {
  console.log('rarity ' + r + ' (' + byR[r].length + '):');
  byR[r].forEach(function(x) {
    var hasStats = x.stats ? 'Y' : 'N';
    console.log('  ' + x.id + ': ' + x.name + ' [' + x.type + '] stats:' + hasStats + ' sell:' + x.sell);
  });
}

// Check existing head/acc/shoes items
console.log('\n=== Existing head/acc/shoes ===');
for (var i in d) {
  var t = d[i].type;
  if (t === 'head' || t === 'acc' || t === 'shoes') {
    console.log('  ' + i + ': ' + d[i].name + ' stats:' + JSON.stringify(d[i].stats));
  }
}

// Stats by weapon rarity
console.log('\n=== Weapon stats by rarity ===');
for (var i in d) {
  if (d[i].type === 'weapon') {
    console.log('  ' + i + ' (rarity:' + d[i].rarity + '): atk=' + (d[i].stats && d[i].stats.atk) + ' crit=' + (d[i].stats && d[i].stats.crit));
  }
}
console.log('\n=== Body stats by rarity ===');
for (var i in d) {
  if (d[i].type === 'body') {
    console.log('  ' + i + ' (rarity:' + d[i].rarity + '): def=' + (d[i].stats && d[i].stats.def) + ' hp=' + (d[i].stats && d[i].stats.hp));
  }
}

// Check qualityMultiplier
var gm = require('../data/game.js');
console.log('\n=== Quality Multiplier ===');
if (gm.QUALITY_MULT) {
  for (var q = 0; q <= 5; q++) {
    console.log('  q' + q + ' -> x' + gm.QUALITY_MULT[q]);
  }
}
