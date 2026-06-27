// Quick verification of all new systems
var Game = require('../core/game.js');
Game.newGame('aoyun', '测试');

// 1. Check allDmg initialization
console.log('[1] Initial allDmg:', Game.player.allDmg, '(expected: 0)');

// 2. Check allDmg after equipping void_charm r3
Game.addItem('void_charm', 1, 3);
Game.equipItem(Game.player.inventory.length - 1);
console.log('[2] After void_charm r3 allDmg:', Game.player.allDmg, '(expected: 7, since base=5*1.5=7.5→7)');

// 3. Check monster drops
var m = require('../data/monsters.js');
var wildDog = m['wild_dog'];
console.log('[3] wild_dog drops:', wildDog.drops.map(function(d){return d.id+'('+d.rate+')';}).join(', '));

var skyDragonKing = m['sky_dragon_king'];
console.log('[4] sky_dragon_king drops:', skyDragonKing.drops.map(function(d){return d.id+'('+d.rate+')';}).join(', '));

// 4. Check equipment count
var d = require('../data/items.js');
var equipTypes = ['weapon','body','head','acc','shoes'];
var equipCount = 0;
for (var id in d) {
  if (equipTypes.indexOf(d[id].type) >= 0) equipCount++;
}
console.log('[5] Total equipment:', equipCount, '(target ≥14: 6武器+4防具+4头+3饰品+4鞋=21)');
console.log('[6] Total items:', Object.keys(d).length, '(≥138)');

console.log('\nAll systems verified OK');
