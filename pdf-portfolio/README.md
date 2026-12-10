# Living Blueprint · 静态工程项目集 PDF 生成工作室（V1.1）

本目录为 `小淼_工程项目集_LivingBlueprint_V1.1.pdf`（A4 竖版 · 5 页 · 矢量图解 + 可复制中文）的完整可编辑源码，独立于 Living Blueprint 网页源码（`src/blueprint/`）。

## 目录结构

- `data.mjs`：品牌名称（`小淼`）、正式个人定位（`简小淼`）、已授权公开联系方式（`contactConfig`）、两份飞书简历与公网链接配置。
- `styles.css`：A4 竖版（`210mm × 297mm`）印刷级版式样式系统，零盒阴影光晕、严格分栏与可读字号校准。
- `template.mjs`：五页内容结构与 1:1 实寸校准的内联 SVG 矢量技术图解。
- `assets/`：21 份直采自 Phase 1 原始截图、Codeville 实景与产品标识的高分辨率印刷素材（清单见 `assets/print-manifest.json`）。
- `build-pdf.mjs`：通过 Playwright Chromium 渲染矢量 PDF，调用 macOS PDFKit 核验页数、尺寸、真实字号分布、链接注释与敏感信息，并由实际 PDF 渲染五页 PNG 预览图、`PDF_OVERVIEW.png` 与 `mobile-pdf-preview.png`。

## 重新生成 PDF

在仓库根目录执行：

```bash
node pdf-portfolio/build-pdf.mjs
```

生成结果输出至 `reports/living-blueprint-phase51/`（不会覆盖 `reports/living-blueprint-phase5/` 中的 V1.0 历史基线）。
