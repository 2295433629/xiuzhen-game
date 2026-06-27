# 修复"资源已消失"bug (2026-06-24 14:30)

## Bug描述
用户反馈：进入地块后点击植物 → 采集资源 → 提示"资源已消失"

## 根因分析
1. `Spawner.generate()` 每次调用都会生成新的随机内容（怪物、草药、矿石）
2. `drawCellInfo()` 每次渲染都调用 `generate()`，导致资源ID不断变化
3. 用户点击资源时保存的ID，下一次渲染时已不存在（被新的随机资源替换）

## 修复方案
在 `Renderer` 中添加地块内容缓存机制：

### 1. 添加缓存字段（renderer.js 第28-30行）
```javascript
var Renderer = {
  // ...
  selectedResource: null, // {type:'herb'/'ore', id:'xxx'}
  _cellContent: null,     // 当前地块内容缓存
  _lastCellId: null,      // 缓存对应的地块ID
  // ...
};
```

### 2. 修改内容生成逻辑（renderer.js 第978-993行）
```javascript
if (cell.type === 'wild') {
  // 优先使用缓存的内容，避免重新生成导致资源ID变化
  var content = null;
  if (this._cellContent && this._lastCellId === cell.id) {
    content = this._cellContent;
  } else {
    content = Spawner.getCached ? Spawner.getCached(cell.id) : null;
    if (!content) content = Spawner.generate(cell.id);
    this._lastCellId = cell.id;
    this._cellContent = content;
  }
  // ...
}
```

### 3. 切换地块时清除缓存（main.js 第290-297行）
```javascript
case 'move_to_cell':
  // 采集中移动需要先中断
  if (Gathering.active) {
    Gathering.interrupt();
    Gathering.cancel();
  }
  // 清除地块内容缓存，让新地块重新生成
  Renderer._cellContent = null;
  Renderer._lastCellId = null;
  // ...
```

## 修复后的行为
- 进入地块时生成内容并缓存
- 同一地块内所有渲染复用缓存（资源ID稳定）
- 切换地块时清除缓存，生成新内容

## 测试结果
86/86 测试全部通过

## 修改文件
- `core/renderer.js`（添加缓存字段 + 修改内容生成逻辑）
- `main.js`（move_to_cell 中清除缓存）
