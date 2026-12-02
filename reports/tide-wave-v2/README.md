# 潮汐来信 V2 · 浪根、撞礁与回流

基线为 `0f0a859`。独立工作树与分支为 `codex/tide-wave-v2`。本地[预览海滩](http://127.0.0.1:4287/#garden)。

## 连续实录与对比

[同步对比影片 · 上 V1 / 下 V2](wave-comparison.mp4) 跟随水线裁切，同屏呈现两次实际滚动。每段先由 15% 推进至 68%，在搁浅位置稍停，再倒放回 15%。桌面两份源录屏均为 1440 × 900、12.52 秒，各解码 313 帧。用于检查动作的录屏与下方性能测量分别运行。

| 原始视口 | V1 实录 | V2 实录 | 四个相同潮位的截图 |
| --- | --- | --- | --- |
| 桌面 1440 × 900 | [V1 桌面](v1-1440.webm) | [V2 桌面](v2-1440.webm) | [28%、39.9%、46.3%、54.5%](compare-1440.jpg) |
| 移动 390 × 844 | [V1 移动](v1-390.webm) | [V2 移动](v2-390.webm) | [28%、39.9%、46.3%、54.5%](compare-390.jpg) |

V2 录制期间，桌面读取到 448 次不同的潮位采样，移动视口 418 次。两份录屏前进段均未出现潮位倒退，回程分别抵达 15.05% 和 14.95%。31%–52% 的相邻画面可见浪峰落入水线后，贴礁回水仍在铺开。[连续录屏取帧](motion-detail.jpg)

## 可见变化

| 进度 | 波形与水流 |
| --- | --- |
| 15%–35% | 保留素材的卷尖和迎光面。浪根由垂直渐变压低不透明度，尾部横向渐隐，接入宽约 1.75 个浪峰的弯曲水面。水面下部取同一个浅海入口色。 |
| 35%–48% | 浪峰横向最多收窄 8%，纵向最高约 101%。峰顶从 37.5% 起旋落到固定裁切线之后，较低的水面向右摊宽。前后两道泡沫在接触点先后展开，主水滴旁带少量细滴。 |
| 48%–68% | 峰顶先沉没，低涌持续到 58%，贴岩白沫约到 63.5%，回流细线约到 67.5%。水体撤出后露出断续湿沙线，瓶身仍按原潮线坐标显露，68% 时开放读信。 |

## 实际改动

- [TidalLetter.vue](../../src/components/coast/TidalLetter.vue) 负责浪根遮罩、局部水色与反光纹理、两侧泡沫、回流和湿沙。
- [tide.ts](../../src/components/coast/tide.ts) 在同一个滚动进度与撞击坐标上，分别驱动浪峰下沉、低涌铺开、岩侧绕流和退水。[swell-mask.svg](../../src/components/coast/swell-mask.svg) 提供静态水体轮廓。
- [录屏与截图脚本](../../tests/portal/tide-wave-capture.mjs) 复跑连续滚动和定点截图。[基准脚本](../../tests/portal/tide-performance.mjs) 增加 `TIDE_PHASE=breaker`，限定本次 15%–68% 采样区间。
- 产品改动集中在海滩组件目录。主页、浅海展馆、全局滚动、Three.js、明信片、瓶子和信件交互均沿用基线实现。

## 浏览器验收

1440 × 900、375 × 812、768 × 1024 的 Chrome 以及 390 × 844 的 WebKit 均通过正反向定位、跨区快滚、刷新位置恢复、减少动态效果、信件点击、Enter、Escape 和焦点归还。四组均可见五张明信片，横向溢出与海滩至展馆的间隙均为 0 px。375 px 另以触摸事件完成 30% → 57.77% → 30.02% 的往返。区域卸载后被跟踪的观察器数为零。[检查记录](checks.json) · [WebKit 实际画面](webkit-390-impact.jpg)

Chrome 的三组验收无控制台错误。WebKit 初载与刷新各出现一次基线已有的小镇 `WebGL: context lost.`，降级后可正常读信。移动结果来自桌面浏览器的触屏与视口模拟，iPhone 实机惯性滚动和长时间发热仍待实测。

## 性能数据

2026 年 12 月 2 日，同机生产构建分别提供 V1 与 V2。每组先预热一轮，再记录三轮连续正反向滚动，共 360 个 rAF 间隔。下表的平均值反映浏览器回调节奏，特别是自动化 WebKit 的数值不能直接换算成手机屏幕的实际刷新率。

| 视口 | 平均 rAF 频率 V1 → V2（Hz） | P95 V1 → V2（ms） | 超 25 ms 的间隔数 | 超 50 ms 的间隔数 |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1440 × 900 · DPR 1 | 58.86 → 59.84 | 16.7 → 16.8 | 2 → 1 | 2 → 0 |
| Chrome 375 × 812 · DPR 1 | 57.45 → 59.51 | 16.8 → 16.8 | 5 → 1 | 5 → 1 |
| WebKit 390 × 844 · DPR 3 | 88.34 → 76.58 | 16.0 → 19.0 | 6 → 3 | 6 → 3 |

3 倍像素密度 WebKit 的 P95 比基线高 3 ms。两轮额外对照中，强制提升 CSS 合成层分别令 P95 从 19 升到 22 ms、从 21 降到 18 ms，效果方向不一致，交付版本沿用普通合成。

[Chrome 原始帧间隔](performance.json) · [WebKit 原始帧间隔](webkit-performance.json)。生产构建通过 Vue 类型检查、Vite 客户端及 SSR 构建。已有 Three.js 分块的体积提示仍在。

## 复验

分别提供由 `0f0a859` 构建的基线（4288）和 V2 生产构建（4287），在实验工作树运行以下命令。录屏与性能测试依次运行。

```sh
npm run build
TIDE_VERSION=v1 PORTAL_TEST_URL=http://127.0.0.1:4288/ node tests/portal/tide-wave-capture.mjs
PORTAL_TEST_URL=http://127.0.0.1:4287/ node tests/portal/tide-wave-capture.mjs
PORTAL_TEST_URL=http://127.0.0.1:4287/ node tests/portal/tide-letter.mjs
export PORTAL_TEST_URL=http://127.0.0.1:4287/ PORTAL_BASELINE_URL=http://127.0.0.1:4288/
export TIDE_EVIDENCE=reports/tide-wave-v2 TIDE_PHASE=breaker
node tests/portal/tide-performance.mjs
TIDE_ENGINE=webkit node tests/portal/tide-performance.mjs
```
