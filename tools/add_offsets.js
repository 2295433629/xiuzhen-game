var fs = require('fs');
var s = fs.readFileSync('core/renderer.js', 'utf8');
// Add offsets back: map starts at x=24, y=10
var MAP_OX = 24, MAP_OY = 10;
s = s.replace(/\(c\.pos\.x\) \* cs/g, '(c.pos.x - ' + MAP_OX + ') * cs');
s = s.replace(/\(c\.pos\.y\) \* cs/g, '(c.pos.y - ' + MAP_OY + ') * cs');
s = s.replace(/\(cell\.pos\.x\) \* cs/g, '(cell.pos.x - ' + MAP_OX + ') * cs');
s = s.replace(/\(cell\.pos\.y\) \* cs/g, '(cell.pos.y - ' + MAP_OY + ') * cs');
s = s.replace(/\(nc\.pos\.x\) \* cs/g, '(nc.pos.x - ' + MAP_OX + ') * cs');
s = s.replace(/\(nc\.pos\.y\) \* cs/g, '(nc.pos.y - ' + MAP_OY + ') * cs');
s = s.replace(/\(wx\) \* cs/g, '(wx - ' + MAP_OX + ') * cs');
s = s.replace(/\(wy\) \* cs/g, '(wy - ' + MAP_OY + ') * cs');
s = s.replace(/\(worldCX\) \* newCs/g, '(worldCX - ' + MAP_OX + ') * newCs');
s = s.replace(/\(worldCY\) \* newCs/g, '(worldCY - ' + MAP_OY + ') * newCs');
// screenToWorld
s = s.replace(/sx \+ this\.mapScrollX\) \/ cs/g, 'sx + this.mapScrollX) / cs + ' + MAP_OX);
s = s.replace(/\(sy - 56\) \+ this\.mapScrollY\) \/ cs/g, '(sy - 56) + this.mapScrollY) / cs + ' + MAP_OY);
// centerOnPlayer
s = s.replace(/\(cell\.pos\.x - 24\) \* cs \+ cs \/ 2 - SCREEN_W \/ 2/g, '(cell.pos.x - ' + MAP_OX + ') * cs + cs / 2 - SCREEN_W / 2');
s = s.replace(/\(cell\.pos\.y - 10\) \* cs \+ cs \/ 2 - MAP_AREA_H \/ 2/g, '(cell.pos.y - ' + MAP_OY + ') * cs + cs / 2 - MAP_AREA_H / 2');
fs.writeFileSync('core/renderer.js', s, 'utf8');
console.log('Done - added coordinate offsets');
