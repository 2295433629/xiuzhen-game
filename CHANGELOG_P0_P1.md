# 修仙游戏 P0 修复 + P1 功能 (2026-06-25)

## P0 Bug 修复

### 1. `quest.js` - `complete()` 防御性修复
- **问题**：任务定义中找不到 taskId 时静默失败，activeTasks 持续堆积
- **修复**：找不到任务时仍执行清理（从 active 移除、加入 completed）
- **同时**：新增 `complete()` 返回值（成功返回 task 对象，失败返回 null）

### 2. `quest.js` - `checkRealm()` 增强
- **问题**：境界突破后只完成当前境界任务，不自动接取下一条
- **修复**：完成后调用 `autoAcceptNext()` 自动接取最新主线任务

### 3. `quest.js` - `dailyReset()` 日期防重置
- **问题**：每次进入游戏都会重置每日任务，导致玩家无法完成
- **修复**：用 `lastDailyReset === today` 防止同一天多次重置

### 4. `main.js` - 修炼经验任务追踪（核心！）
- **问题**：`main_002` 要求 100 修炼经验，但 `cultivate()` 从未触发 `Quest.updateProgress`
- **修复**：在主循环 cultivation tick 中，用 `_lastCultExp` 差值追踪，每次增长都更新任务进度
- **同步**：`cultivate_once` 手动修炼也立即追踪

### 5. `main.js` - 存档加载时每日重置
- **修复**：`continue` 和 `select_sect` 时调用 `Quest.dailyReset()`
- **效果**：每日任务仅在首次登录当天时重置

---

## P1 功能实现

### 6. 新手引导系统
- **入口**：新建角色时自动弹出，读档未完成时继续
- **内容**：5 步引导（欢迎→移动→战斗采集→修炼突破→任务提示）
- **交互**：下一步按钮 + 步骤指示点，可关闭后不再出现
- **存储**：`Game.player.tutorialDone = true` 标记完成

### 7. 任务追踪浮窗
- **位置**：右上角 MAP_TOP+8，地图和地块详情界面显示
- **内容**：当前主线条任务名称 + 进度文字 + 进度条（可量化时）
- **交互**：点击打开任务面板
- **优先级**：主线条任务 > 其他任务

---

## 测试结果
- 86/86 全部通过
- renderer.js 语法正确
- 改动文件：core/quest.js, main.js, core/renderer.js
