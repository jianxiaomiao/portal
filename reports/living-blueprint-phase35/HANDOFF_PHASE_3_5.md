# Living Blueprint · Phase 3.5 精简交接说明

## 1. 分支与运行方式

- **独立工作树**：`/Users/xiaomiao/portal-engineering-portfolio-gemini`
- **独立分支**：`experiment/engineering-portfolio-gemini`（已保留 Phase 3 回退检查点 `4114b78`）
- **独立实验入口**：`/living-blueprint/`
- **启动预览**：
  ```bash
  cd /Users/xiaomiao/portal-engineering-portfolio-gemini
  npm run preview
  # 访问 http://127.0.0.1:4175/living-blueprint/
  ```
  或开发模式：`npm run dev` → `http://127.0.0.1:5175/living-blueprint/`

## 2. 本轮实际修改组件

- `src/blueprint/styles/blueprint.css` — 重塑全站 6 档差异化背景节奏（首屏低对比网格 → 渐弱纸面 → 局部深色实验台 → 极淡客服纸面 → 净纸工单页 → 高潮蓝图网格 → 无网格编辑尾幕）及连续阅读中轴过渡带。
- `src/blueprint/data.ts` — 补全 FlowOps `OPS-20261209-0002` 七阶段真实数据（`v0..v6`、`OPEN..CLOSED`、操作按钮、时间线及单点工程机制说明），精炼 Nexus API 每步单句核心结论与移动端精简文案。
- `src/blueprint/LivingBlueprintPage.vue` — 优化跨明暗接缝的折线阅读中轴；移动端顶栏将「简历」提升为主按钮优先级。
- `src/blueprint/components/ActHeroToNexus.vue` — 强化「简小淼 · 个人工程项目集」与求职定位；拆分主入口（查看后端/全栈双简历切换面板，无失效下载链）、次入口（工程证据/GitHub/在线演示）；替换首屏 FlowOps 为无深色遮盖块的真实工单中心截图；修复 Nexus 多端展开中 Electron 零遮挡与 Android 顶部完整呈现；新增 390px 专属紧凑首屏（首屏内直接展示三产品真实界面缩略图）。
- `src/blueprint/components/ActNexusApi.vue` — 补全请求/响应双向箭头、修复长路径断行与长 `jobId` 缩略显示，每步聚焦单条核心业务结论；新增 390px 紧凑静态步骤流。
- `src/blueprint/components/ActNewCrisp.vue` — 重新分配桌面权重（访客 ~26% / 中央轻量通道 ~20% / 坐席 ~50%），移除厚重仪表盘边框，采用独立 ACK 短分叉，并在第 8 幕降低线路透明度呈现完整静态会话；新增 390px 上下紧凑对照与聚焦会话裁切。
- `src/blueprint/components/ActFlowOps.vue` — **新增核心动画**：将静态三态页完整升级为 7 阶段连续 Sticky 生命周期动画（`One Ticket, Seven States`），像素级对齐 7 张真实抽屉截图，随 `progress ∈ [0, 1]` 同步推进/无损回退状态、`version 0→6`、处理人、可执行操作与流转历史；移动端采用七态总览 + 三代表态切换。
- `src/blueprint/components/ActTopology.vue` — 降低节点底图干扰、提高产品标题与 ECS 历史证据卡片亮度对比；采用「业务节点优先、接口路径次级」双层标签；新增 `[工程机制演示]` Outbox 同 `eventId` 幂等重放节拍；新增 390px 纵向分叉拓扑（Nexus 置顶 → 绿/蓝双支向下 + 蓝虚线回执向上）。
- `src/blueprint/components/ActProof.vue` — 升级为编辑刊物式工程尾幕：大数字配 SVG 对比条、NewCrisp/FlowOps 机制链路图、Portal/Codeville 性能与三维入口、明确区分双方向简历定位（公开 PDF 待接入，无虚假链）与 PDF 项目集预留位。

## 3. Phase 3 → Phase 3.5 核心视觉与体验提升

1. **首屏招聘辨识度**：明确区分开发者个人项目集定位、双简历主入口与无遮盖块的 FlowOps 真实界面。
2. **FlowOps 补全**：从静态三卡片升级为 7 阶段连续状态机演进（正向 `v0→v6`、反向 `v6→v2→v0` 无损还原）。
3. **NewCrisp 去仪表盘化**：弱化中间总线容器，真实双端对话面积大幅提升，终态定格干净可读。
4. **拓扑业务清晰度**：节点标题与 ECS 证据对比度显著提升，业务步骤一眼可读，并明确标示 `NewCrisp ✕ FlowOps 无直接数据流` 与可展开的重放机制演示。
5. **移动端实质减重**：390 × 844 页面高度由 **13,941 px** 降至 **7,860 px**（**−6,081 px / −43.6%**），零横向溢出，首屏即呈现三产品真实缩略图与主简历入口。

## 4. 轻量验收摘要

- `vue-tsc --noEmit && node scripts/build.mjs`：通过（0 错误），产出 `/living-blueprint/` 静态 HTML。
- 桌面 1440 × 900：56 张图片全部加载，`console.error` / `pageerror` 为 `0`，`overflowX: 0`。
- 反向与快跳验证：FlowOps `v0 → v3 → v6 → v2 → v0`、Topology `04/04 → 01/04`、快跳回顶部 `heroOpacity: 1` 均准确恢复。
- 移动端 390 × 844：`overflowX: 0`，总高度 `7,860 px`（原 `13,941 px`）。
- `prefers-reduced-motion: reduce`：5 处 Sticky 轨道自动降级为静态直读流，全部核心数据与拓扑关系无损可读。

## 5. 仍存在的问题 / 后续待办

- 两份简历 PDF 与 A4 静态 PDF 项目集目前以真实组件结构与「待接入 / 预留」标注呈现，待正式脱敏公开版本就绪后绑定真实文件路径。
- 当前仍保持完全隔离在 `experiment/engineering-portfolio-gemini` 分支，尚未整合回主入口或生成最终 PDF 导出样式。
