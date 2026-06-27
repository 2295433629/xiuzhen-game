# 修复资源选择bug (2026-06-24 14:52)

## Bug描述
用户反馈：
1. 点击资源无反应，没有标识点击选中
2. 采集资源一直提示"资源已消失"

## 根因分析

### Bug 1：点击无反应
**位置**：`main.js` 第 516-521 行 `select_resource` case

**问题代码**：
```javascript
case 'select_resource':
  // arg格式: "herb:item_id" 或 "ore:item_id"
  var parts2 = arg.split(':');
  Renderer.selectedResource = { type: parts2[0], id: parts2[1] };
```

**根因**：
- `renderer.js` 生成的 action 是 `select_resource:herb:stone_root`
- `handleAction` 分割后：`cmd='select_resource'`, `arg='herb'`, `arg2='stone_root'`
- 但 `select_resource` 处理中用 `arg.split(':')` 得到 `['herb']`
- `parts2[1]` 是 `undefined`，导致 `selectedResource.id = undefined`
- 后续匹配 `sel.id === herbs[hi].id` 永远失败

**修复**：
```javascript
case 'select_resource':
  // action格式: select_resource:herb:item_id
  Renderer.selectedResource = { type: arg, id: arg2 };
```

### Bug 2：资源已消失
已在之前的修复中解决（添加 `_cellContent` 缓存机制）。

但 Bug 1 导致 `selectedResource.id = undefined`，即使缓存正确，也找不到资源，提示"资源已消失"。

## 修复后的行为
1. 点击资源 → `selectedResource` 正确设置为 `{type: 'herb', id: 'spirit_grass'}`
2. 渲染时高亮显示选中的资源（绿色边框）
3. 点击"采集该资源" → 缓存内容匹配 → 采集成功

## 测试结果
- 86/86 单元测试通过
- 完整交互流程测试通过（选择资源 → 采集成功）

## 修改文件
- `main.js`（修复 `select_resource` case，使用 `arg` 和 `arg2`）
