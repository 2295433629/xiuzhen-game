# 修复采集进度不刷新bug (2026-06-24 15:08)

## Bug描述
用户反馈：自动采集时候，进度不刷新，一直处于采集中，这不对。

## 根因分析
**位置**：`core/gathering.js` 第77-78行 `tick` 方法

**问题代码**：
```javascript
tick: function() {
  // ...
  var now = Utils.now();
  var elapsedSec = Math.floor((now - this.startTime) / 1000); // 秒数
  // ...
}
```

**根因**：
- `Utils.now()` 返回的是**秒**（`Math.floor(Date.now() / 1000)`）
- `this.startTime` 存储的也是**秒**（`Utils.now()`）
- 但 `tick()` 中 `(now - startTime) / 1000` 把秒当成毫秒处理
- 导致 `elapsedSec` 永远是 0（或接近0）
- 每秒掉落逻辑永不触发
- 耐久永远不减少
- 采集永远不完成

**示例**：
```
startTime = 1700000000 (秒)
now = 1700000001 (1秒后)
(now - startTime) = 1 (秒)
(elapsedSec) = Math.floor(1 / 1000) = 0  ← 错误！
```

## 修复方案
移除错误的 `/ 1000`：

```javascript
tick: function() {
  // ...
  var now = Utils.now();
  var elapsedSec = now - this.startTime; // 秒数（Utils.now返回秒）
  // ...
}
```

## 修复后的行为
- 每秒触发一次掉落
- 耐久每秒减1
- 进度条正确刷新
- 耐久为0时采集完成

## 测试结果
- 86/86 单元测试通过
- 采集进度测试通过（10耐久，9秒完成，4次掉落）

## 修改文件
- `core/gathering.js`（修复 `tick` 方法的时间计算）
