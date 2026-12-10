# Living Blueprint · Phase 5.1 最终修订交接与发布说明（V1.1）

> 正式发布候选 PDF：`小淼_工程项目集_LivingBlueprint_V1.1.pdf`（A4 竖版 · 5 页 · **4.24 MB**）  
> 历史基线保留：`reports/living-blueprint-phase5/简小淼_工程项目集_LivingBlueprint_V1.0.pdf`（完整保留，未覆盖）

---

## 1. 版本基线与隔离边界

| 项目 | 分支 / 提交 | 说明 |
| --- | --- | --- |
| Phase 5 初始基线（V1.0） | `experiment/engineering-portfolio-gemini` @ `77e0e3e` | 保留 V1.0 PDF 与 Phase 5 评审包以便回退 |
| Phase 3.5 视觉基线 | `experiment/engineering-portfolio-gemini` @ `28a69c7` | 暖白纸面、深墨绿舞台、五页视觉语言 |
| Codex Phase 4 工程基线 | `integration/living-blueprint-phase4` @ `f358ac7`（只读） | 未修改该分支及任何正式网站/业务项目代码 |

本轮仅修改 `pdf-portfolio/` 源码并输出至 `reports/living-blueprint-phase51/` 与 `reports/living-blueprint-phase51-review.zip`；未修改 `src/blueprint/`、Portal 主工作树、三个业务仓库，未合并 `main`、未推送远端、未部署。

---

## 2. 个人品牌命名规则

按本人最终确认统一品牌体系：

- **中文展示品牌**：`小淼`（用于五页页眉、P1 顶部标识、PDF 文件名 `小淼_工程项目集_LivingBlueprint_V1.1.pdf` 与 PDF 文档标题元数据 `小淼 · 工程项目集 · Living Blueprint — Engineering Portfolio`）。
- **英文项目名称**：`Living Blueprint — Engineering Portfolio`；中文作品名：`工程项目集`；核心主题：`让软件运行，让系统相连。`
- **正式姓名保留位置**：真实姓名 `简小淼` 仅保留于 P1 正式个人身份栏（`简小淼 · 河北工程大学 · 软件工程本科 · Java 后端 / 全栈开发实习`），不再作为大字号主视觉或页眉品牌。

---

## 3. 已授权公开的联系方式与安全检查边界

本人已授权在统一版工程项目集 PDF 中公开以下联系信息（不再拆分公开版与定向投递版），均已写入 `pdf-portfolio/data.mjs` 的 `contactConfig` 并于 **P1 个人定位下方** 与 **P5 结尾求职材料区** 提供真实可选择、可复制、可点击链接：

- 手机号：`18230238115`（`tel:18230238115`）
- 邮箱：`fushikan19910211@163.com`（`mailto:fushikan19910211@163.com`）
- 个人网站：`https://myxiaomiao.com/`
- GitHub：`https://github.com/jianxiaomiao`

**安全检查精确允许清单**：`build-pdf.mjs` 仅将上述授权手机号、邮箱与两份飞书简历 URL 列入显式白名单，继续严格扫描全文与链接注释中的 `localhost`、`127.0.0.1`、`/Users/`、`file://`、JWT（`eyJhbGci`）、Webhook Secret（`whsec_`）、`Bearer `、`jdbc:mysql`、`REDIS_PASSWORD`、`JWT_SECRET`、`Set-Cookie` 及身份证等未授权信息；最终实测 `sensitiveHits: []`（0 命中）。

---

## 4. 两份飞书简历接入与匿名外部访问核验

P1 目录导航区与 P5 结尾求职材料区均提供真实可点击入口（不直接暴露冗长原始 URL，不表述为直接 PDF 下载）：

| 显示名称 | 飞书真实链接 | 无登录独立浏览器匿名核验结果（2026-12-10） |
| --- | --- | --- |
| `Java 后端简历 ↗` | `https://my.feishu.cn/wiki/ZcO0wWSndiK68YkgGfJc4uznnth?from=from_copylink` | **HTTP 200**，无需登录即可打开，页面标题为 `简小淼_Java后端开发实习_V2.1.pdf - 飞书云文档`，匿名可见正文预览与下载入口 |
| `Java 全栈简历 ↗` | `https://my.feishu.cn/wiki/KtqKw3TtFi77uukNtqMc3svZnlo?from=from_copylink` | **HTTP 200**，无需登录即可打开，页面标题为 `简小淼_Java全栈开发实习_V1.0.pdf - 飞书云文档`，匿名可见预览与下载入口 |

---

## 5. V1.0 → V1.1 实际字号、可读性与技术准确性修订

### 5.1 实际 PDF 字号优化（PDFKit `PDFPage.attributedString` 实测）

排查发现 V1.0 SVG 图解因带固定 CSS 像素高度属性导致整图缩小约 28%，使图内文字跌至 `5.6–6.3 pt`。V1.1 将五页所有 SVG 校准为 **1:1 实寸宽（`width: 100%; height: auto`）** 并全面提升正文、技术说明、SQL 与图注字号：

| 指标（PDFKit 实际测量） | V1.1 实测结果 | 说明 |
| --- | --- | --- |
| 小于 `7 pt` 字符数（`charsUnder7Pt`） | **0（全部五页均为 0）** | 彻底消除 4–6 pt 极小文字与图解微字 |
| 最低实际字号（`minPt`） | **7.1–7.5 pt** | 仅见于极少量次级窗口角标/长英文枚举 |
| P10 / 中位 / P90 实际字号 | **7.8 pt / 8.4 pt / 9.5 pt**（正文 9.5–10.0 pt） | `>= 8.0 pt` 字符占比 **85.5%**（P1 90.1%、P2 93.0%） |
| 分页与溢出 | 5 页 `595.0 × 841.9 pt`，`overflowX = 0`、`overflowY = 0` | 无文字截断、无窗口栏溢出、无分页错位 |
| 最终文件体积 | **4.24 MB**（`4,447,936 bytes`） | 低于 5 MB 目标且保持高分辨率产品截图 |

### 5.2 逐页内容与技术准确性修正

- **P1 生态总览**：品牌统一为「小淼」，保留「简小淼」于正式个人身份栏，紧凑整合手机号、邮箱与两份飞书简历入口，保持三套不对称产品窗口主视觉占比，修复 NewCrisp 窗口栏标题截断。
- **P2 Nexus**：API 流程采用 Phase 1 真实记录路径（`POST /v1/utils/hash`、`POST /v1/web/screenshot-jobs`），并在舞台标题显式标明步骤 3–4 使用公共前缀 `/v1/web/screenshot-jobs` 简写；放大实验口径说明与指标对比条，继续保留 `部分截图` 边界及三组隔离实测数据。
- **P3 NewCrisp**：放大双端通信线路与 Shadow DOM / iframe 技术剖面，将「ACK 与推送并行」修正为 **「发送 ACK 与对端推送语义独立，不保证固定先后顺序」**；继续保留 ACK ≠ 已读、单会话递增 `seq`、Shadow DOM 非完整安全沙箱、丢 ACK 专项缺少独立通过报告等事实边界。
- **P4 FlowOps**：重新紧裁 `p-fo-v0.jpg`（`692×410`）、`p-fo-v3.jpg`（`692×605`）、`p-fo-v6.jpg`（`692×828`），去除抽屉顶部标题区与底部无效留白，放大状态、负责人、version 与流转历史；将「完整不可篡改 7 态流转审计链」修正为 **「完整记录本次七阶段工单流转历史」**；保留真实 `TicketServiceImpl` 条件更新 SQL。
- **P5 系统协作与交付**：将「双支独立发起 · 互不阻塞」修正为 **「两条独立业务集成分支 · 无强制串行依赖」**；SVG 拓扑图扩展至全幅实寸，保留 `NewCrisp ✕ FlowOps 无直接链路`、独立上游复核、FlowOps 导入即返回回执（坐席领取非回执前置条件）、Codeville 真实画面及 `13.81 → 7.59 MB` / `13.69 → 8.52 s` 数据口径；底部完整收录两份飞书简历、手机号、邮箱、个人网站、GitHub、三套在线演示与三套源码仓库。

---

## 6. 正式网站入口规划与 Codex Phase 6 接入指引

### 6.1 根域新首页与原版 Portal 保留策略

按本人确认的上线规划，下一阶段由 Codex 执行以下网站发布整合：

1. **新版默认首页（`https://myxiaomiao.com/`）**：切换为 **Living Blueprint 工程项目集**（当前尚未正式部署，PDF 中已将 `https://myxiaomiao.com/` 标为「个人网站」，并将新版首页标注为「待发布」，未提前宣称上线）。
2. **原版 Portal 完整保留**：保留现有 Codeville 三维小镇、海洋视差、不可见之境、交互绘本及其他创意交互实验，由 Codex 确定独立访问路径（尚未确定路径，本 PDF 未生成猜测地址），并在新版网站右上角增加「创意作品」入口跳转。
3. **GitHub Pages 与三个业务产品**：继续保留 `https://jianxiaomiao.github.io/portal/` 以及 `nexus.myxiaomiao.com`、`chat.myxiaomiao.com`、`flowops.myxiaomiao.com` 独立域名。

### 6.2 Codex Phase 6 接入 `src/blueprint/publicFiles.ts` 方式

1. 将审核通过的 `小淼_工程项目集_LivingBlueprint_V1.1.pdf` 复制至站点资产目录（建议静态路径 `public/downloads/小淼_工程项目集_LivingBlueprint_V1.1.pdf` 或 Vite 资源导入 `src/blueprint/assets/xiaomiao-engineering-portfolio-v1.1.pdf?url` 以同时兼容 `/` 与 `/portal/` 双 `base` 部署）。
2. 在 `src/blueprint/publicFiles.ts` 中接入两份飞书简历链接与本 PDF 下载地址：

```ts
import portfolioPdfUrl from './assets/xiaomiao-engineering-portfolio-v1.1.pdf?url'

export const publicBlueprintFiles: Record<PublicBlueprintFileKey, string | null> = {
  backendResume: 'https://my.feishu.cn/wiki/ZcO0wWSndiK68YkgGfJc4uznnth?from=from_copylink',
  fullstackResume: 'https://my.feishu.cn/wiki/KtqKw3TtFi77uukNtqMc3svZnlo?from=from_copylink',
  portfolio: portfolioPdfUrl,
}
```

3. 同步更新网页首屏与尾幕按钮文案：两份简历跳转飞书在线阅读（新标签页打开，不标注为直接 PDF 下载），工程项目集按钮触发本 PDF 下载（推荐 `download="小淼_工程项目集_LivingBlueprint_V1.1.pdf"`），并在右上角加入「创意作品」原版 Portal 入口。

---

## 7. 公开链接清单与重新生成方式

最终 PDF 经 PDFKit 注释核查共含 **13 个唯一可点击链接**（11 个 HTTPS 公网链接 + `tel:` + `mailto:`），全部真实有效、零本地路径：
- `tel:18230238115` · `mailto:fushikan19910211@163.com`
- `https://my.feishu.cn/wiki/ZcO0wWSndiK68YkgGfJc4uznnth?from=from_copylink`
- `https://my.feishu.cn/wiki/KtqKw3TtFi77uukNtqMc3svZnlo?from=from_copylink`
- `https://myxiaomiao.com/` · `https://github.com/jianxiaomiao` · `https://jianxiaomiao.github.io/portal/`
- `https://nexus.myxiaomiao.com/` · `https://github.com/jianxiaomiao/Nexus`
- `https://chat.myxiaomiao.com/` · `https://github.com/jianxiaomiao/newCrisp`
- `https://flowops.myxiaomiao.com/` · `https://github.com/jianxiaomiao/flowOps`

重新生成命令（位于 `/Users/xiaomiao/portal-engineering-portfolio-gemini`）：
```bash
node pdf-portfolio/build-pdf.mjs
```
