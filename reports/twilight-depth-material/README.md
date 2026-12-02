# 大陆架边缘 · 时间线深度适配

基线为 `b0a667f`，分支为 `codex/ocean-integrated-v1`。四条技术时间线随原大陆架水体连续变暗，Codeville 一条保持蓝紫色差异。工作树使用 [4195 本地预览](http://127.0.0.1:4195/#process)。

[五档修改前后对照](comparison.jpg) · [完整连续下潜与返回录屏](chapter/descent-return.webm) · [悬停实拍](after/hover.png) · [键盘焦点实拍](after/focus.png)

## 五个深度的实际颜色

1440 × 900、DPR 1、桌面 Chrome。色值取自按钮不含文字、边线和圆点的内部像素。普通条目沿建议入口与出口色做连续 sRGB 插值，中间三档为插值实测色。白灰文字在两组材质上均为 `#EFF5F6`。

| 下潜 | 普通背景 | Codeville 背景 | 普通文字对比度 | Codeville 文字对比度 | 全尺寸截图 |
|---:|---|---|---:|---:|---|
| 0% | `#426E80` | `#546283` | 5.05:1 | 5.52:1 | [修改前](before/depth-0.png) · [修改后](after/depth-0.png) |
| 25% | `#3B6276` | `#4C5877` | 5.97:1 | 6.42:1 | [修改前](before/depth-25.png) · [修改后](after/depth-25.png) |
| 50% | `#35576C` | `#444E6B` | 6.98:1 | 7.48:1 | [修改前](before/depth-50.png) · [修改后](after/depth-50.png) |
| 75% | `#2F4B62` | `#3D455F` | 8.27:1 | 8.61:1 | [修改前](before/depth-75.png) · [修改后](after/depth-75.png) |
| 100% | `#283F58` | `#353A53` | 9.81:1 | 10.13:1 | [修改前](before/depth-100.png) · [修改后](after/depth-100.png) |

## 场景、交互与可读性

大陆架在原有 observePassage 回调中计算一次深度，并写入按钮组的局部变量。水体、两侧岩壁、巨鲸、沉船和水母继续使用同一进度。减少动态效果时，材质与场景共用原有 82% 静态姿态。滚动没有增加监听器、rAF、测量调用或滤镜。每条按钮保留入口材质，再用同色系深水材质按深度覆盖。标签文字独立于两层材质。两层各自带有不同的圆点、边框和顶沿反光，从而一起变暗。CSS 在可见章节提示浏览器合成透明度，仅用内阴影绘制边缘。

五个深度逐一用鼠标和 Tab 操作四条按钮，检查当前按钮及三个相邻按钮的文字。普通状态最低为 5.05:1，悬停及键盘焦点状态最低为 4.76:1。焦点显示外轮廓和箭头，当前按钮表面轻微提亮。各深度的普通态按钮坐标、宽高和文字与基线逐项相同。[状态和对比度原值](after/interaction.json) · [截图像素核对](pixel-checks.json)

反向逐点回到原色，跨档快跳恢复目标色。37.5% 的实测颜色落在相邻两档之间，停止滚动后及刷新恢复后颜色一致。减少动态效果模式中滚动保持静态材质。[停滚、刷新及静态颜色记录](after/restoration.json)

单次连续录屏长 00:00:18.04，分辨率为 1152 × 720，内容覆盖完整下潜与反向返回，已从 WebM 解码取帧。既有大陆架回归通过六个剧情姿态、巨鲸反向位置、日光衰减、水母离场暂停、刷新定位和四条键盘跳转。Enter 依次打开 WebTsglxt、ReadFree、Nexus 和 Codeville。生产构建通过 Vue 类型检查、客户端打包及 11 个静态入口预渲染，保留既有 Three.js 分块提示。[大陆架回归数据](chapter/desktop.json) · [构建日志](build.txt)

## 性能

Chrome 158.0.8127.89，1440 × 900、DPR 1。使用同一 Chrome 实例和同一 URL，通过本地请求拦截提供两个实际生产包。依次运行 A/B/B/A/B/A/A/B，A 为 `b0a667f`，B 为修改后。每次使用新页面，预热 120 帧，随后用 300 个 rAF 间隔走完一个下潜往返。在该窗口前后读取 CDP LayoutCount，录屏另行执行。原始 JSON 含逐帧间隔、宿主负载、主线程任务与样式计算时间。

| 生产包 | rAF 间隔数 | 平均 rAF 频率 | P95 | 最长间隔 | >25 ms | >50 ms | 新增 Layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 基线 | 1200 | 58.92 Hz | 16.7 ms | 116.7 ms | 12 | 3 | 0 |
| 深度材质 | 1200 | 59.95 Hz | 16.7 ms | 33.3 ms | 1 | 0 | 0 |

早期逐帧改写色值的尝试在交错对照中使 P95 从 33.3 ms 升至 66.8 ms。最终版本采用两层材质的透明度合成，再与原版交错复测，P95 均为 16.7 ms。CDP 记录的样式计算时间从每帧约 0.27 ms 增至 0.74 ms，测量窗口内没有额外 Layout 或明显帧耗回退。[早期方案的独立对照](direct-color-trial.json)

此处频率为自动化浏览器 rAF 回调频率。每轮宿主负载存在波动，物理显示器呈现率未测。[交错对照原始数据](paired-performance.json)

## 复验

在集成工作树运行生产构建和 4195 预览。材质断言使用已保存的 b0a667f 五档基准。性能脚本接受该提交独立生产构建的 dist 目录作为参数。

```sh
npm run build
npm run preview -- --port 4195 --strictPort
```

```sh
node tests/portal/twilight-material.mjs after
node tests/portal/twilight-material-performance.mjs /path/to/b0a667f/dist
PORTAL_TEST_URL=http://127.0.0.1:4195/ TWILIGHT_PROFILE=desktop node tests/portal/twilight.mjs
```
