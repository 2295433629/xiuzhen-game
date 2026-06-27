// Test initial equipment
var Game = require('../core/game.js');
Game.newGame('aoyun', '测试');
var p = Game.player;

console.log('=== 初始状态 ===');
console.log('装备栏:', JSON.stringify(p.equipment));
console.log('背包:', p.inventory.map(function(inv){return inv.id+'(q'+inv.quality+')x'+inv.count;}).join(', '));
console.log('当前HP:', p.hp, '/', p.maxHp);
console.log('当前DEF:', p.def);
console.log('');

// 布衣是否在背包？
var clothInInv = p.inventory.some(function(inv){return inv.id === 'cloth_robe';});
console.log('布衣在背包中?', clothInInv);

// 布衣是否已装备？
var clothEquipped = p.equipment.body === 'cloth_robe';
console.log('布衣已装备?', clothEquipped);
console.log('装备品质:', p.equipment.body_quality);
