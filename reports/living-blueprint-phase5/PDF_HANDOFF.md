# Living Blueprint · Phase 5 静态工程项目集 PDF 交接与证据说明

> 对应交付物：`简小淼_工程项目集_LivingBlueprint_V1.0.pdf`（A4 竖版 · 5 页 · 4.53 MB）

---

## 1. 版本基线与复用材料

本轮以 **Phase 3.5 视觉语言** 与 **Phase 4 工程审查边界** 为共同基线，在独立源码目录 `pdf-portfolio/` 中为纸面阅读重新排布，未修改任何现有网页代码或业务仓库。

| 基线项 | 分支 / 提交 / 来源 | 用途 |
| --- | --- | --- |
| 视觉基线（Gemini Phase 3.5） | `experiment/engineering-portfolio-gemini` @ `28a69c7` | 暖白纸面、深墨绿实验舞台、编辑式大标题与五幕视觉节奏 |
| 工程与文案边界基线（Codex Phase 4） | `integration/living-blueprint-phase4` @ `f358ac7`（只读） | `PHASE4_REVIEW.md`、`public/blueprint/manifest.json`、`src/blueprint/publicFiles.ts` 接口形态与技术边界 |
| 真实业务与高分辨率原始截图（Phase 1） | `engineering-portfolio-phase-1` 原始截图与业务状态 JSON（只读） | 直接裁切高分辨率印刷级截图，未二次缩放网页版图 |
| 版式参考（Phase 2） | `PDF_LAYOUT_STUDY.png`（只读） | 仅参考五页内容骨架，独立完成平面视觉与矢量图解设计 |
| 证据与源码核对（只读） | `RESUME_V2.1.md`、`FULLSTACK_EVIDENCE_ADDENDUM.md`、`TicketServiceImpl.java`、`portal/src/media/day.jpg` | 核对个人定位、实验分母、真实并发领取 SQL 与 Codeville 实景图 |

**材料可访问性说明**：`PROJECT_TECH_AUDIT.md`、`RESUME_EVIDENCE.md` 及《小淼软件产品矩阵介绍.pdf》在当前工作空间中未直接位于独立路径下，相关已核实工程边界均已从 `PHASE4_REVIEW.md`、`RESUME_V2.1.md`、`FULLSTACK_EVIDENCE_ADDENDUM.md` 与 `TicketServiceImpl.java` 交叉核验并严格遵守；本轮未臆造任何未验证事实。

---

## 2. 图片与业务数据来源

全部 21 份印刷素材均收录于 `pdf-portfolio/assets/`（清单见 `pdf-portfolio/assets/print-manifest.json`），严格区分来源类型：

| 类型 | 印刷文件 | 原始来源 | 使用页 |
| --- | --- | --- | --- |
| 本地隔离实拍 | `p-nx-app.jpg`、`p-nx-hash-resp.jpg`、`p-nx-async-res.jpg`、`p-nx-png-ev.jpg` | Phase 1 `nx-live-*`（小淼测试应用 · `jobId: 33d8c166-2aa2-475a-8b96-7dbf1461f22d`） | P1、P2 |
| 本地隔离实拍 | `p-nc-hero.jpg`、`p-nc-widget.jpg`、`p-nc-agent.jpg` | Phase 1 `nc-live-*`（同会话 `seq: 1` / `seq: 2` 访客与坐席 B） | P1、P3 |
| 本地隔离实拍 | `p-fo-v0.jpg`、`p-fo-v3.jpg`、`p-fo-v6.jpg` | Phase 1 `fo-live-*`（工单 `OPS-20261209-0002` 七阶段抽屉切片） | P4 |
| 历史终端实拍 | `p-nx-electron.jpg`、`p-nx-android.jpg` | Phase 1 `nx-electron-window.png`、`nx-android-quota.png`（历史独立验收批次） | P2 |
| 历史 ECS 正式验收 | `p-fo-hero.jpg`、`p-fo-queue.jpg`、`p-ecs-nc.jpg`、`p-ecs-nx.jpg` | Phase 1 2026-11-27 ECS 验收截图（含 `OPS-20261127-0002`） | P1、P4、P5 |
| Portal 3D 实景 | `p-codeville.jpg` | `portal/src/media/day.jpg`（Blender GLB + Three.js 场景实景） | P5 |
| 真实产品标识 | `mark-nexus.png`、`mark-newcrisp.png`、`mark-flowops.png` | Phase 1 脱敏产品标识 | P1–P4 |

> 注：P2 的 `p-nx-png-ev.jpg`（`103.5 KB · 1280×720`）在 PDF 正文中已明确标注为**部分截图结果证据**（外链超时资源略过），不包装为全页无异常截图；P4 并发领取条件更新 SQL 直接取材自 `flowops` 的 `TicketServiceImpl.java`。

---

## 3. 性能与实验数据适用条件（口径边界）

PDF 中所有量化数据均与实验条件同屏出现，避免歧义或夸大：

1. **Nexus SQL 单次扫描量：`80,001 → 10,001 行/SQL`（P2）**
   - 仅指按日与按 API 两条分组汇总 SQL **各自单次**扫描行数，不是整库扫描量。
   - 条件：MySQL 8.4.10 隔离环境，1 App / 8 Key / 每 Key 10,000 条记录，查询单 Key 近 30 天（`COUNT` 另计）。
2. **Nexus 本机同场 Redis 停机故障降级：`46.51% → 3.85%`（P2）**
   - 同机同 JAR（先 V16 后 V17），各两段有效 10 秒窗口共 1,920 个汇总请求（503 数由 893 降至 74），两版回源并发许可均为 4。
   - 仅表述本机故障降级对照，非线上生产 SLA。
3. **Nexus 32 并发同键冷请求合并：`10 组 → 1 组 SQL`（P2）**
   - `CompletableFuture` 同键请求合并 + `Semaphore` 单实例并发回源限流，三轮冷启动每轮汇总查询均由 10 组收敛为 1 组（含 COUNT、按日、按 API）。
4. **NewCrisp 丢 ACK 与安全边界（P3）**
   - 历史正式 WSS 验收覆盖双向收发与断线补拉；丢 ACK 重试具备后端/前端实现与自动化测试用例，但缺少独立故障专项成功报告，已在 P3 明确说明。
   - 明确区分 Shadow DOM 样式隔离与跨源 iframe 职责，不宣称完整双向来源校验或绝对安全沙箱。
5. **FlowOps 状态路径与并发边界（P4）**
   - `OPEN (v0) → CLOSED (v6)` 为本次测试工单 `OPS-20261209-0002` 的实际路径，不代表所有工单均须经过全部状态；前端菜单/按钮仅属展示层，授权由后端独立执行。
6. **跨系统协作与 RabbitMQ 边界（P5）**
   - 严格表达 `Nexus → NewCrisp` 与 `Nexus ⇄ FlowOps` 两条并行分支，明确标示 `NewCrisp ✕ FlowOps 无直接数据流`。
   - 客服分支源会话退出后的失效依赖独立上游会话复核时点，非立即失效，非通用标准 OIDC SSO。
   - 工单分支坐席领取属导入后独立业务处理阶段，不是返回导入回执的前置条件；RabbitMQ Return 与死信重放属本地主线增强，独立于历史 ECS 发布版本；不宣称 Exactly Once 或绝对不丢失。
7. **Portal / Codeville：`13.81 → 7.59 MB` 与 `13.69 → 8.52 s`（P5）**
   - GLB 体积为 Meshopt 压缩前后对比；`13.69 → 8.52 s` 为历史特定构建在本机模拟 `10 Mbit/s` 网络下点击启用至场景可拾取的中位时间，不代表整站首屏或当前线上所有设备表现。

---

## 4. 公开链接核查与待发布项

经 PDFKit 真实注释扫描，PDF 共包含 **9 个唯一可点击公网 HTTPS 链接**，**0 条** `localhost` / `file://` / 本地路径：

- 个人主页：`https://myxiaomiao.com/`
- GitHub 主页：`https://github.com/jianxiaomiao`
- Nexus 在线演示：`https://nexus.myxiaomiao.com/`
- Nexus 源码：`https://github.com/jianxiaomiao/Nexus`
- NewCrisp 在线演示：`https://chat.myxiaomiao.com/`
- NewCrisp 源码：`https://github.com/jianxiaomiao/newCrisp`
- FlowOps 在线演示：`https://flowops.myxiaomiao.com/`
- FlowOps 源码：`https://github.com/jianxiaomiao/flowOps`
- Codeville 3D 预览：`https://jianxiaomiao.github.io/portal/`

**待发布项**：Living Blueprint 网页公网入口尚未上线，在 P5 入口栏中明确标注为 `Living Blueprint: 待发布`（纯文本，未生成假链接）。

---

## 5. 尚需本人确认的信息（公开前）

1. **私人联系方式**：公开版默认**不收录**手机号与个人邮箱；如需生成带联系方式的定向投递版，可在 `pdf-portfolio/data.mjs` 的 `contactConfig`（`phone` / `email`）填入后重新生成，避免误传入公开仓库。
2. **两份求职简历 PDF**：Java 后端简历 V2.1 与 Java 全栈简历 V1.0 的公开脱敏版本尚未接入网站静态资源。
3. **个人贡献表述**：正文已避免使用未经确认的「全部独立完成」等绝对化措辞，如有需要可进一步微调 P1 副标题。
4. **Living Blueprint 公网发布地址**：待正式上线后，可更新 `pdf-portfolio/data.mjs` 中的 `livingBlueprintUrl` 并重出 V1.1。

---

## 6. 后续接入 Codex Phase 4 `src/blueprint/publicFiles.ts` 指引

> 本轮遵守隔离约束，**未修改** Codex Phase 4 工作树或将未评审 PDF 提前放入站点。

待本 PDF 通过视觉评审并确认公开发布后，Codex 可按以下步骤接入 Phase 4 分支：

1. 将审核通过的 PDF 复制至站点静态资产目录（例如 `src/blueprint/assets/简小淼_工程项目集_LivingBlueprint_V1.0.pdf` 或使用英文文件名 `public/downloads/living-blueprint-portfolio-v1.pdf` 并配合 Vite `import.meta.env.BASE_URL`）。
2. 若放在 `src/blueprint/assets/` 由 Vite 打包处理（推荐，自动兼容 `/` 与 `/portal/` 双路径部署），在 `src/blueprint/publicFiles.ts` 中更新：

```ts
import portfolioPdfUrl from './assets/living-blueprint-portfolio-v1.pdf?url'

export const publicBlueprintFiles: Record<PublicBlueprintFileKey, string | null> = {
  backendResume: null,
  fullstackResume: null,
  portfolio: portfolioPdfUrl,
}
```

3. 执行 `npm run build` 与双 `base`（`/` 和 `/portal/`）校验，确认点击「工程项目集 PDF」可正常下载且文件名清晰。

---

## 7. PDF 文件体积与轻量验收结果

数据源自自动化验证报告 `pdf-verification.json`（Playwright Chromium 渲染 + macOS PDFKit 实际 PDF 读取检查）：

| 检查项 | 实测结果 | 状态 |
| --- | --- | --- |
| 文件名 | `简小淼_工程项目集_LivingBlueprint_V1.0.pdf` | 通过 |
| 文件体积 | **4.53 MB**（`4,750,819 bytes`，目标 ~5 MB） | 通过 |
| 页数与尺寸 | **5 页**，每页均为 `595.0 × 841.9 pt`（标准 A4 竖版 `210 × 297 mm`） | 通过 |
| DOM 分页与溢出 | 5 页全部 `scrollHeight === clientHeight === 1123`，`overflowX = 0`、`overflowY = 0` | 通过 |
| 真实可选/可搜中文 | 每页提取真实字符 `1,192–2,026` 字；13 项核心关键词全命中 | 通过 |
| 矢量图解与截图清晰度 | 架构拓扑、API 流程、WSS 通道、Shadow DOM 剖面全 SVG 矢量；产品图直采自 Phase 1 原图 | 通过 |
| 敏感信息与元数据审查 | `sensitiveHits: []`（0 命中：无手机号/邮箱/JWT/密钥/本地路径）；标题元数据干净 | 通过 |
| 390px 手机 PDF 阅读预览 | `mobile-pdf-preview.png` 目视确认标题、产品界面、双支拓扑与数字均清晰可读 | 通过 |

---

## 8. 如何编辑与重新生成 PDF

完整可编辑源码位于 `pdf-portfolio/`：

- `pdf-portfolio/data.mjs`：项目文案、公开链接、联系方式占位配置、FlowOps 七阶段状态。
- `pdf-portfolio/styles.css`：A4 竖版印刷样式系统（零阴影光晕、严格分栏与页边距）。
- `pdf-portfolio/template.mjs`：五页版式 HTML 与内联 SVG 矢量图解。
- `pdf-portfolio/assets/`：21 份高分辨率印刷截图、实景图与产品标识。
- `pdf-portfolio/build-pdf.mjs`：Playwright 渲染 PDF + PDFKit 核查 + 实际 PDF 转 PNG 预览与总览拼图。

重新生成命令（在仓库根目录执行）：

```bash
node pdf-portfolio/build-pdf.mjs
```

运行后会自动更新 `reports/living-blueprint-phase5/` 下的正式候选 PDF、五张实际渲染页面预览图（`01-Overview.png`–`05-Connected-Systems.png`）、`PDF_OVERVIEW.png`、`mobile-pdf-preview.png` 及 `pdf-verification.json`。
