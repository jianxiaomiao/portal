# Living Blueprint · Phase 5 静态 A4 工程项目集 PDF 生成工程

本目录独立于 Living Blueprint 网页源码（`src/blueprint/`），用于可复现、可维护地生成五页 A4 竖版静态工程项目集 PDF。

## 目录结构

- `data.mjs`：文案、公开链接与可选私人联系方式配置槽位（公开版默认不填手机号/邮箱）。
- `styles.css`：A4 竖版（210 × 297 mm）独立打印排版系统与色板。
- `template.mjs`：五页版式与内联矢量 SVG 图解模板。
- `assets/`：源自 Phase 1 原图的高分辨率打印裁切图与产品标识。
- `build-pdf.mjs`：使用 Playwright Chromium 输出保留可选文字、矢量图解与真实超链接的 PDF，并调用 macOS PDFKit（`swift`）对实际生成的 PDF 执行逐页栅格预览与文本/链接/脱敏核验。

## 重新生成方式

```bash
cd /Users/xiaomiao/portal-engineering-portfolio-gemini
node pdf-portfolio/build-pdf.mjs
```

输出目录：`reports/living-blueprint-phase5/`
- 正式候选 PDF：`简小淼_工程项目集_LivingBlueprint_V1.0.pdf`
- 五页渲染预览：`01-Overview.png` .. `05-Connected-Systems.png`
- 五页总览图：`PDF_OVERVIEW.png`
- 核验记录：`pdf-verification.json`
