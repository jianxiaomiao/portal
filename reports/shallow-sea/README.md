# Chapter 03 · The Coral Garden ／ 珊瑚花园

基线 `0f0a859`，分支 `codex/shallow-sea`，独立 worktree 位于 `/Users/xiaomiao/portal-shallow-sea`。 [本机展馆预览](http://127.0.0.1:49190/#apps)

[桌面完整浅海](garden-desktop.jpg) · [390 px 完整浅海](garden-390.jpg) · [海滩与浅海交界](beach-entry.jpg) · [43.32 秒连续录屏](garden-in-motion.webm)

录屏从海滩下沿进入浅海，停留期间执行 Nexus 请求和 FlowOps 工单派发，随后回到 Nexus。录制为 1180 × 1000、25 fps 的 WebM。完整截图使用加高的浏览器视口，一次捕获整个章节。交互和性能验收使用下列常规视口。

## 场景与接入

入口取海滩末端的 `--coast-water`，侧光在浅海内部渐入，向下转至蓝绿色。两侧珊瑚的尺寸、朝向和落点各异，底部浅色与下一段现有底色衔接。最终交界截图中，横向四个采样点在接缝上下三行的 RGB 均为 (149, 200, 204)。

共享的 `observePassage` 计算入水深度，控制局部水色、两侧珊瑚和水母外壳的纵向位移。CSS 时间动画作用在内层。近景鱼群周期为 19、23 秒，后者朝右游，远景剪影为 34 秒。海龟以 46 秒横渡并独立浮沉，鳐鱼以 39 秒斜向游过，水母以 24 秒上下漂移。海草围绕根部作 4.8–6.4 秒的剪切、轻旋及伸展。原生可见区域观察器和标签页可见性共同控制播放状态。

### 文件清单与集成注意事项

| 路径 | 改动 |
| --- | --- |
| [GallerySky.vue](../../src/components/sky-voyage/GallerySky.vue) | 将首页的单张海草换为浅海背景组件，保留另一条天空渲染路径。 |
| [App.vue](../../src/App.vue) | 在现有展馆标题上方显示第三幕章节名，局部调整首页展馆上、下留白、底色和窄屏标题字距。 |
| [CoralGarden.vue](../../src/components/shallow-sea/CoralGarden.vue) | 场景图层、素材地址、按距离预热、可见性与卸载清理。 |
| [coral-garden.css](../../src/components/shallow-sea/coral-garden.css) | 水色、游动路线、珊瑚与海草、气泡、移动端密度及减少动态效果的静态构图。 |
| [public/shallow-sea](../../public/shallow-sea/) | 下表五件新增 WebP。海草沿用基线文件。 |
| [shallow-sea.mjs](../../tests/portal/shallow-sea.mjs) | 视口、滚动、暂停、减少动态效果、展馆交互和外部链接目标检查。 |
| [shallow-sea-occlusion.mjs](../../tests/portal/shallow-sea-occlusion.mjs) | 循环端点位置和展馆前后景的实际像素对照。 |
| [shallow-sea-performance.mjs](../../tests/portal/shallow-sea-performance.mjs) | 停留、往返滚动、离场状态与进程资源采样。 |
| 本目录 | 本报告、三张截图、连续录屏及检查、遮挡、性能数据。 |

交付时核对了 `codex/tide-wave-v2` 的 `5d34bb1`，它与本分支从基线起修改的文件清单没有交集。最终集成时可单独 cherry-pick 浅海提交。与海滩 V2 协调时重点核对首页 `#apps` 的标题与上下留白、`GallerySky` 的 coastal 分支，以及海滩末尾提供的 `--coast-water`。下一区域直接从 `#apps` 结束边界接续。浅海的裁切只在装饰层生效，全屏窗口仍使用原有的固定定位。共享滚动文件、海滩实现、试玩组件及其他海域均沿用基线版本。

## 素材

原始文件来自指定 ZIP 内的 `02-shallow-sea/`，六张 PNG 均含透明通道。新增素材以非零 Alpha 的实际包围盒裁切，再缩放导出。原图仍在原 ZIP 中。五件新增文件合计 177,390 字节，含复用海草的六件资源合计 192,678 字节。

| 素材 | 原 PNG 完全透明像素 | 成品尺寸 | 字节 |
| --- | ---: | ---: | ---: |
| coral-reef.webp | 55.8% | 660 × 529 | 87,422 |
| manta-ray.webp | 78.2% | 400 × 240 | 17,346 |
| sea-turtle.webp | 71.4% | 348 × 240 | 16,628 |
| shallow-jellyfish.webp | 64.7% | 272 × 181 | 21,760 |
| tropical-fish-school.webp | 79.0% | 520 × 176 | 34,234 |
| coast/seaweed.webp（复用） | 67.7% | 250 × 239 | 15,288 |

## 浏览器验收

1440 × 900、375 × 812、768 × 1024 的 Chrome 158 与 390 × 844 的 WebKit 26.6 均通过正反滚动、刷新位置恢复、减少动态效果、控件命中与上下边界检查。四组的页面横向溢出和上下几何接缝均为 0 px。768 px 的原生刷新检查发现浏览器会锚定活动装饰，带来 8 px 偏移。仅为装饰层设置 `overflow-anchor: none` 后，刷新前后标题位置一致。桌面显示三组鱼、七颗气泡，800 px 及以下显示两组鱼、四颗气泡。移动端数据来自桌面浏览器的设备模拟。[原始检查](checks.json)

停止滚动后，两组鱼的横坐标分别增加和减小，滚动位置与入水深度保持一致。向上或向下离开整个章节后，两次读取到的所有浅海动画时钟相同。切换到真实 Chrome 后台标签时，运行数为 0，鱼群时钟在间隔 1.1 秒的两次采样中保持一致。返回后 19 个动画恢复，鱼群从暂停的相位继续移动。减少动态效果时，场内 CSS 动画数为 0，滚动时仍保持静态位置。[标签与减少动态效果检查](checks.json)

在桌面将五条巡游及七颗气泡各设到循环起点后 1 ms、终点前 1 ms，两个端点都在裁切区外。将整群热带鱼定位在 Nexus 面板背后，再分别显示、隐藏后方生物层，面板正文的两张 PNG 具有相同 SHA-256。[几何与像素检查](occlusion.json)

桌面逐一切换五款软件，进入和退出全屏。Nexus 轮换 Key、FlowOps 派发工单并完成重试签收、NewCrisp 发访客消息、WebTsglxt 输入读者 ID、ReadFree 打开样例会话，随后分别验证原有重置行为。实际点击三处线上体验与五处 GitHub，断言新标签的目标 URL。测试拦截了远站响应。WebTsglxt 原包引用的 `dist/bg.jpg` 和 `dist/dog_sun.gif` 在基线缺失，静态服务返回 404，书屋输入与重置通过。[展馆检查](checks.json)

## 滚动性能调优

第一版把游动层和海床整体移动，并对整区水色渐变调整透明度。390 px、3× DPR 的 WebKit 在浅海内滚动 240 帧时，基线 P95 为 8 ms，第一版为 81 ms。临时固定这三层后，第一版降至 15 ms。最终改为单独移动两个珊瑚和水母外壳，仅调整局部水色层透明度，相同路径 P95 为 9 ms。小范围滚动对照与下表的持续运行测试为两次独立采样。[逐项对照](webkit-layer-check.json)

相邻海滩的四视口回归和整页正反滚动回归通过。整页回归从小镇向下越过海滩、展馆直至第二个博客文件夹，每次记录 300 帧。Chrome 的基线与最终版 P95 均为 16.8 ms，相关几何读取均为 3 次。WebKit 的基线为 35 ms，最终版为 27 ms，几何读取均为 4 次。基线与最终版均使用同机生产包。完整输出见[既有回归记录](regressions.txt)。

## 最终性能与资源

在有窗口的 Chrome 中将展馆停在视口内，独立记录 8 秒 Viz 合成器追踪。7.991 秒有效区间内收到 1319 次 `Display::FrameDisplayed`，呈现速率为 **164.93 FPS**，反馈事件间隔 P95 为 **12.13 ms**。同一追踪中的 1319 条帧报告均为 `STATE_PRESENTED_ALL`。P95 以浏览器收到呈现反馈的时间计算。[呈现时间戳](presented-frames.json)

以下持续运行测试使用无窗口浏览器。每个视口单独启动浏览器，加载生产包与全部浅海素材并预热，在默认 Nexus 面板前连续停留 60 秒，随后在章节入口往返滚动 12 秒。FPS 和 P95 根据真实 requestAnimationFrame 回调间隔计算。WebKit 自动化环境的回调频率可能高于物理屏幕刷新率。采样期间关闭录屏。

| 引擎及 CSS 视口 | DPR | 停留 FPS | 停留 P95 | 滚动 FPS | 滚动 P95 | 离场时运行动画 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| chromium 1440 × 900 | 1 | 60.00 | 16.7 ms | 60.00 | 16.7 ms | 0 |
| chromium 375 × 812 | 2 | 60.00 | 16.7 ms | 59.92 | 16.7 ms | 0 |
| webkit 390 × 844 | 3 | 160.36 | 7 ms | 137.66 | 9 ms | 0 |

三个视口停留前后，浅海子节点均为 33 个，素材资源请求始终为 6 次。桌面保留 19 个运行中的 CSS 动画，两个手机视口各为 13 个。下表记录整个 Chrome 标签页。JS 堆经过显式 GC，GPU 进程的 RSS 包括浏览器的其他绘制资源。WebKit 采用相同时间窗记录节点、动画、请求与帧间隔。

| Chrome 视口 | JS 堆开始 → 结束（MiB） | GPU 进程 RSS 开始 → 结束（MiB） | 监听器开始 → 结束 | 停留新增 Layout |
| --- | ---: | ---: | ---: | ---: |
| 1440 px | 10.338 → 10.338 | 230.1 → 216.3 | 207 → 207 | 0 |
| 375 px | 10.272 → 10.273 | 197.4 → 196.4 | 207 → 207 | 0 |

[帧间隔、主线程任务时间和进程资源原始数据](performance.json)

## 构建与复验

Vue 类型检查、Vite 客户端与 SSR 构建均通过，生成 11 个静态入口。构建保留原 Three.js 分块超过 500 kB 的提示。本机 4190 在 Chrome 可用，WebKit 访问单张静态图片也超时。切换到空闲回环端口 49190 后，两种引擎均能访问同一生产包。

```sh
npm run build
python3 -m http.server 49190 --bind 127.0.0.1 --directory dist
```

在独立预览运行期间，从本 worktree 的另一个终端执行以下命令。真实切换标签的附加检查可向浅海功能测试传入专用临时 Chrome 的回环调试地址 `SEA_CDP_URL`。

```sh
export PORTAL_TEST_URL=http://127.0.0.1:49190/
node tests/portal/tide-letter.mjs
node tests/portal/scroll-passage.mjs
node tests/portal/shallow-sea.mjs
node tests/portal/shallow-sea-occlusion.mjs
SEA_EVIDENCE=reports/shallow-sea node tests/portal/shallow-sea-performance.mjs
```
