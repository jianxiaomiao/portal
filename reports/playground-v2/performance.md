# 桌面性能与回归

2026-12-02 在本机独立的 Vite 生产预览中采样。Chrome 158.0.8127.89，GPU 为 ANGLE Metal / NVIDIA GeForce RTX 4070 Laptop GPU。三种尺寸均使用设备像素比 1。性能窗口关闭录屏，导出的 WebM 为单独录制的 25 FPS 视频。

## 108 次完整过渡

每种视口完成 36 次选择，包括顺次前进和跨七项跳选。每步等待新卡实际进入操作状态，核对整个循环顺序。FPS 使用观察窗口内 RAF 回调数除以对应时间计算，帧间隔含浏览器调度等待。Long Tasks API 收集持续至少 50 ms 的主线程任务。

| 视口 | 间隔样本 | 平均 FPS | 平均帧间隔 | P95 | 最长帧间隔 | 长任务 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280 × 800 | 1697 | 59.44 | 16.82 ms | 16.80 ms | 83.4 ms | 0 |
| 1440 × 900 | 1685 | 58.58 | 17.07 ms | 16.80 ms | 116.7 ms | 0 |
| 1920 × 1080 | 1688 | 59.13 | 16.91 ms | 16.80 ms | 83.4 ms | 0 |

## 活动卡操作

1440 × 900，每项各采一次操作窗口。电台包含打开音频设备、调谐与关闭。活字脚本读取两次 Canvas 像素编码以校验磁力反馈，计入测试开销。小票脚本包含核对夜邮进度及返回打印台。数值受具体操作和本机负载影响。

| 实验 | 平均 FPS | 平均帧间隔 | P95 | 最长帧间隔 | 长任务耗时 |
| --- | ---: | ---: | ---: | ---: | --- |
| 04 | 57.93 | 17.26 ms | 16.80 ms | 100.0 ms | 0 |
| 05 | 45.99 | 21.75 ms | 16.70 ms | 549.9 ms | 569 ms |
| 06 | 60.00 | 16.67 ms | 16.70 ms | 16.8 ms | 0 |
| 07 | 60.00 | 16.67 ms | 16.80 ms | 16.8 ms | 0 |
| 08 | 58.46 | 17.11 ms | 16.80 ms | 66.7 ms | 0 |
| 09 | 60.00 | 16.67 ms | 16.70 ms | 16.8 ms | 0 |
| 10 | 53.93 | 18.54 ms | 16.80 ms | 116.7 ms | 105 ms、118 ms |
| 11 | 60.00 | 16.67 ms | 16.80 ms | 16.8 ms | 0 |

电台操作窗口出现 569 ms 长任务，最慢帧间隔 549.9 ms。正式合并前建议单独剖析首次启声。在 10 号的像素校验窗口另记录到 105 ms 与 118 ms 两次长任务。

## 离开章节后的资源

先访问全部 11 张卡预热，再滚回开发手记。每批切换后在相同章节位置触发 GC，记录整页的 JS 堆、DOM 计数及整个 Chrome GPU 进程的驻留内存。GPU RSS 包括驱动和缓存，测量没有分辨每张纹理占用的显存。

| 采样点 | JS 堆 MiB | DOM 节点 | 事件监听器 | GPU RSS MiB |
| --- | ---: | ---: | ---: | ---: |
| 预热并离开 | 10.97 | 2189 | 299 | 261.83 |
| 1280 宽，36 次后 | 11.38 | 2195 | 299 | 268.89 |
| 1440 宽，72 次后 | 11.50 | 2201 | 299 | 281.28 |
| 1920 宽，108 次后 | 11.55 | 2207 | 299 | 286.23 |
| 卸载整个应用 | 8.80 | 2092 | 224 | 276.75 |

跨视口采样期间，JS 堆比预热高约 0.58 MiB，DOM 节点增加 18 个。GPU RSS 随尺寸提高而增长，卸载后仍高于预热值。这组数据可用于后续对照，长期显存趋势仍需更长时间的同尺寸采样。

固定 1440 × 900，另做 24 次 WebGL 进入／离开。每 6 次采样一次，所有点均为 1,924 个 DOM 节点、249 个监听器；已退出镜头画布的弱引用存活数与仍有效的 GL 上下文数均为 0。真实 Chrome 后台标签试验也验证了电台 AudioContext 关闭、返回后保持静音，以及后台和滚离后的实验 RAF 增量为 0。 [固定尺寸回收记录](release.json) · [标签与离屏记录](activity.json)

## 回归与复测

- 原有霜镇夜邮、Jitter 和昼夜光影各 20 轮，夜邮抽到全套 18 个版次。 [原实验记录](originals.json)
- 八项新增实验各 20 轮。拉绳含短拉无触发，小票含未达撕取距离、真实进度，拍立得含静置完成，融合实验每轮分别操作四个机关。 [B](phase-B.json) · [C](phase-C.json) · [D](phase-D.json) · [E](phase-E.json)
- 109 次快速输入验证最终目标；108 次已完成的空间过渡单独采样。长距离跳选逐帧检查有内容且最多五张。过渡中点击旧邮面没有留下误盖的邮戳。 [帧间隔与内存原始结果](performance.json)
- 11 张卡 × 三种桌面视口均检查实际排名和内容边界。减少动效模式下卡片外壳动画计数为 0；强制禁用镜片 WebGL 后，Canvas 2D 路径可拖动，输入后像素发生变化。 [布局结果](layout.json) · [降级探针](../../tests/playground/fallback.mjs)
- 原有终章桌面回归通过，覆盖五阶段、石门键盘交互、返回云端、页脚、实验交互与观察器卸载。原断言增加等待按需挂载组件的空值处理。 [原回归脚本](../../tests/portal/abyss.mjs)
- `npm run build` 通过 `vue-tsc --noEmit`、Vite 客户端／SSR 构建与 11 个静态路由生成。Three.js 分包为 551.15 kB，Vite 输出既有的 500 kB 分包提示。

在 Worktree 根目录运行以下命令可复测。性能报告此次使用 `npm run preview -- --port 4197 --strictPort` 提供的生产构建，其余脚本默认连接 4196。

```sh
npm run dev -- --port 4196 --strictPort
# 在另一个终端运行
node tests/playground/deck.mjs
node tests/playground/layout.mjs
node tests/playground/originals.mjs
for phase in B C D E; do node tests/playground/phase.mjs "$phase"; done
node tests/playground/fallback.mjs
node tests/playground/activity.mjs
PORTAL_TEST_URL=http://127.0.0.1:4196/ ABYSS_WIDTH=1440 node tests/portal/abyss.mjs
npm run build
# 启动本地生产预览后运行
PORTAL_TEST_URL=http://127.0.0.1:4197/ node tests/playground/performance.mjs
PORTAL_TEST_URL=http://127.0.0.1:4197/ node tests/playground/release.mjs
```
