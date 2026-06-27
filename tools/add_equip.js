// Add new equipment items to items.js
var fs = require('fs');
var path = require('path');
var file = 'D:/workspace/mini-games/xiuzhen-game/data/items.js';
var content = fs.readFileSync(file, 'utf8');

// New equipment items to add (comma-separated, no trailing comma needed)
var newItems = ',' +
// HEAD (头饰)
'"reed_cap":{"id":"reed_cap","name":"草帽","type":"head","rarity":1,"icon":"🎩","stack":1,"sellPrice":50,"stats":{"def":2,"hp":10},"desc":"编织草帽，略显简陋"},"iron_helm":{"id":"iron_helm","name":"铁盔","type":"head","rarity":2,"icon":"🪖","stack":1,"sellPrice":300,"stats":{"def":8,"hp":30},"desc":"铁制头盔，可挡刀剑"},"dragon_helm":{"id":"dragon_helm","name":"龙头盔","type":"head","rarity":3,"icon":"🐉","stack":1,"sellPrice":2000,"stats":{"def":15,"hp":80,"mp":30},"desc":"龙骨所制，威风凛凛"},"immortal_crown":{"id":"immortal_crown","name":"仙冠","type":"head","rarity":4,"icon":"👑","stack":1,"sellPrice":12000,"stats":{"def":25,"hp":200,"mp":100,"crit":5},"desc":"仙人遗冠，蕴含仙气"},' +
// ACC (饰品)
'"jade_pendant":{"id":"jade_pendant","name":"玉佩","type":"acc","rarity":2,"icon":"📿","stack":1,"sellPrice":250,"stats":{"hp":60,"mp":20},"desc":"玉质佩饰，贴身佩戴"},"dragon_ring":{"id":"dragon_ring","name":"龙戒","type":"acc","rarity":3,"icon":"💍","stack":1,"sellPrice":2500,"stats":{"atk":20,"hp":80,"crit":8},"desc":"龙鳞所化，攻击非凡"},"void_charm":{"id":"void_charm","name":"虚空符","type":"acc","rarity":4,"icon":"🔮","stack":1,"sellPrice":10000,"stats":{"atk":30,"hp":150,"mp":80,"allDmg":5},"desc":"虚空符文，增强一切伤害"},' +
// SHOES (鞋子)
'"straw_sandals":{"id":"straw_sandals","name":"草鞋","type":"shoes","rarity":1,"icon":"🥿","stack":1,"sellPrice":40,"stats":{"def":2,"spd":3},"desc":"草编鞋子，轻便灵活"},"iron_boots":{"id":"iron_boots","name":"铁靴","type":"shoes","rarity":2,"icon":"🥾","stack":1,"sellPrice":350,"stats":{"def":8,"spd":8},"desc":"铁制战靴，踏地有声"},"spirit_wing_boots":{"id":"spirit_wing_boots","name":"灵翼靴","type":"shoes","rarity":3,"icon":"👟","stack":1,"sellPrice":2200,"stats":{"def":12,"spd":15},"desc":"附有灵翼，轻身如羽"},"immortal_cloud_boots":{"id":"immortal_cloud_boots","name":"踏云靴","type":"shoes","rarity":4,"icon":"☁️","stack":1,"sellPrice":11000,"stats":{"def":20,"spd":25,"crit":3},"desc":"踏云而行，来去如风"}' +
'';

// Find the final '}' that closes the items object (before the final ';') 
// File ends with: "spirit_hat":{...}};  
// The last char is ';' so last brace is at length-2
var lastBrace = content.lastIndexOf('}');
var secondLast = content.charAt(content.length - 2);
var lastChar = content.charAt(content.length - 1);
console.log('last brace at pos ' + lastBrace + ', last char: "' + lastChar + '"');

// Insert new items before the final '}' that closes the items object
var newContent = content.substring(0, lastBrace) + newItems + content.substring(lastBrace);
fs.writeFileSync(file, newContent, 'utf8');
console.log('SUCCESS: Added ' + (newItems.match(/"id"/g) || []).length + ' new items');

