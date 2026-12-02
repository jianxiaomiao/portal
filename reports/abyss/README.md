# Codeville · Chapter 06「不可见之境」

预览入口 [奇思妙想实验室](http://127.0.0.1:4193/#lab)。从此处向下滚动可走完五幕，经过石门后抵达原页脚。[连续录屏](chapter-06.webm) 收录桌面端从黑暗降临到页脚、再原路折返的全过程。

## 分镜实拍

| 进度 | 画面 | 桌面 1440 × 900 | 手机视口 390 × 844 |
| --- | --- | --- | --- |
| 5.5% | 黑暗降临，远处的剪影消退 | [桌面](1440-01-dark.jpg) | [手机](390-01-dark.jpg) |
| 18.1% | 暖金灯笼先从右缘出现 | [桌面](1440-02-lantern.jpg) | [手机](390-02-lantern.jpg) |
| 24.5% | 提灯者显形，灯与身体一起移动 | [桌面](1440-02-bearer.jpg) | [手机](390-02-bearer.jpg) |
| 42.1% | 星海水母上浮 | [桌面](1440-03-jelly.jpg) | [手机](390-03-jelly.jpg) |
| 59.2% | 巨鲸经过实验台后方 | [桌面](1440-04-whale.jpg) | [手机](390-04-whale.jpg) |
| 67.9% | 视线从鲸身移至尾部 | [桌面](1440-04-tail.jpg) | [手机](390-04-tail.jpg) |
| 100% | 石门显露，门环亮齐 | [桌面](1440-05-gate.jpg) | [手机](390-05-gate.jpg) |
| 页底 | 门前台阶与原页脚 | [桌面](1440-footer.jpg) | [手机](390-footer.jpg) |

## 交互与接入

基线为 `codex/motion-storybook` 的 `0f0a859`。本次唯一改动的既有源码是 `src/components/PlaygroundSection.vue`，由它将原有三个实验放入终章。桌面保持三卡并列。窄屏可轻扫展台或点原来的切换按钮。海洋各章保留所选基线的版本。

四张 PNG 来自正式包 `codeville_ocean_complete/05-the-unknown/`，与原件逐张核对了 SHA-256。它们保留原始透明通道，接近终章时才挂载。提灯使用同一原图的局部遮罩，五枚符号的光晕对应石门原图上的位置，蓝紫光纹在石门镂空之后旋转。石门出现后可点击或用键盘叩门，选择返回云端或查看未探索区域的提示。

剧情参数位于 `src/components/abyss/story.ts`。进度随章节顶端经过视口的距离变化，章节底端与视口下边缘齐平时为 100%。桌面端鲸宽为 162vw，窄屏为 211vw。位置、透明度、符号点亮程度均由同一进度计算。系统开启减少动态效果时，大位移改为定点淡入淡出，循环微光停用。复用基线的 `observePassage`，页脚、公共滚动核心和其他章节没有源码改动。

## 浏览器验收

- Chrome 158 在 1440 × 900 和触控模拟 390 × 844 下通过。WebKit 26.6 在 375 × 812 下通过。两种引擎都核对了五幕边界内的成像状态、鲸的位置与宽度、门环逐枚点亮、停滚保持、快速跨章、反向复现、刷新定位及运行中切换 reduced-motion。[Chrome 桌面](chromium-1440.json) · [Chrome 触控模拟](chromium-390.json) · [WebKit](webkit-375.json)
- 验证了盖邮戳、换片与计数、聚光灯切换、Jitter 自动播放与手动重播、昼夜滑杆键盘调节、点赞与取消，以及两条页脚外链的目标属性。石门支持 Enter 打开，Tab 选择，空格激活，Escape 关闭并恢复焦点。返回云端后焦点转至页首站标。
- Chrome 触摸事件驱动纵向滚动由 59.2% 前进至 63.8%，反向回到 55.9%。横向滑动展台会同步选中实验。320、375、390、768、1024、1440、1600px 各验收宽度的整页横向溢出均为 0px，页脚与章节之间的实测间隙为 0px。[补充视口数据](widths.json)
- 远离章节后，生物和石门图像节点卸载，微光暂停。卸载 Vue 应用后，绑定此章的 IntersectionObserver 和 ResizeObserver 从 4 个降至 0。HTTP 缓存和浏览器解码缓存的回收时机由浏览器决定。
- WebKit 在首页加载与刷新期间共记录两条 `WebGL: context lost.`，属于基线小镇已有的控制台记录，截图与各项终章断言通过。移动数据取自本机浏览器模拟，尚未做实体手机或长时温升验证。
- `npm run build` 通过 Vue 类型检查、Vite 客户端构建及静态 HTML 预渲染。既有 Three.js 主包仍有大于 500kB 的构建提示。

## 持续滚动性能

在本机 macOS 26.7.3、Chrome 158、DPR 1 上测试生产构建。预热一次后按时间连续正反向滚过整章。帧间隔取自页面 requestAnimationFrame 回调，长任务由 PerformanceObserver 记录。录屏与采样分开运行。

| 视口 | 采样与往返 | 帧数 | 平均 FPS | P95 帧间隔 | 最长帧间隔 | 超过 50ms 的帧 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 60 秒，6 次 | 3538 | 58.95 | 16.7ms | 116.6ms | 10 |
| 390 × 844 | 30 秒，3 次 | 1783 | 59.40 | 16.8ms | 83.3ms | 4 |

两次采样开始和结束时，终章子节点数均为 211。两次采样都记录到少量较长帧间隔，Long Tasks API 的记录数均为 0。[桌面性能原始结果](performance-1440.json) · [移动视口性能原始结果](performance-390.json)

录屏为单次连续浏览器录制，时长 32.08 秒，1280 × 800，VP8 WebM，25fps。已从成片解码石门阶段进行核对。

## 复测

在此 worktree 构建并启动预览，然后在另一终端执行测试。设置 `ABYSS_EVIDENCE` 可保存新证据。

```sh
npm run build
npm run preview -- --port 4193 --strictPort
```

```sh
ABYSS_EVIDENCE=/tmp/codeville-abyss-review node tests/portal/abyss.mjs
ABYSS_EVIDENCE=/tmp/codeville-abyss-review node tests/portal/abyss-performance.mjs
```
