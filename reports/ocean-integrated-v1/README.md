# Codeville · Ocean Integrated V1

2026-12-02 桌面本地验收。独立工作树为 `/Users/xiaomiao/portal-ocean-integrated`，分支为 `codex/ocean-integrated-v1`。可运行的产品代码为 `522a5a9`，分支末端另收录验收脚本与证据。[本地预览](http://127.0.0.1:4195/) · [连续下潜录屏](ocean-descent.webm) · [桌面性能实测](performance.md) · [完整文件变更清单](files.txt)

![六幕与交界实拍](overview.jpg)

## Git 整合

从实际检查的 `codex/motion-storybook` 创建工作树。五个输入提交都只有一个父提交 `0f0a859`，与相应分支及工作树 HEAD 一致。基线和五个区域工作树的已跟踪及未跟踪状态均干净。主工作树另有既存的未跟踪材料。4195 在启动前无监听。每次 cherry-pick 都使用 `-x` 记录来源，在下一个提交前检查产品差异并执行 Vue 类型检查、Vite 客户端打包和 SSR 静态页面生成。

| 次序 | 来源分支 | 来源 → 本地集成提交 | 检查点 | 构建 |
|---|---|---|---|---|
| 1 | codex/tide-wave-v2 | `5d34bb1 → 8f12e76` | 场景内浪根、撞礁、退水和海滩测试 | [通过](builds/5d34bb1.log) |
| 2 | codex/shallow-sea | `b7820b3 → 1ad12f8` | GallerySky 首页分支、展馆标题、上下留白 | [通过](builds/b7820b3.log) |
| 3 | codex/twilight | `b082427 → d245c85` | TwilightPassage 包裹原四个里程碑，保留回调与观察器 | [通过](builds/b082427.log) |
| 4 | codex/deep-sea | `69d7682 → 48d2876` | BlogSection 的装饰层、正文、吸附文件夹与深度重测 | [通过](builds/69d7682.log) |
| 5 | codex/abyss | `5dc93f3 → 8f21eaf` | PlaygroundSection 的实验插槽、五阶段终章及石门 | [通过](builds/5dc93f3.log) |

五次均无 Git 文本冲突。逐一比对每次 cherry-pick 的文件路径与 blob，只有第三次合并后的 `src/App.vue` 同时包含两个来源的改动。[父链与文件核对](git-integration.json)

`App.vue` 的浅海修改作用于 `#apps`，大陆架修改作用于其后的 `#process`。两组模板和样式均保留。集成后的语义问题集中在第三幕末端、旧时间线编号和重复地貌。后续三次产品提交如下。

| 提交 | 处理 |
|---|---|
| `f926380` | 书屋试玩包使用相对路径请求嵌套的 `dist`。Portal 原忽略规则覆盖同名子目录，Git 历史中也没有这些文件。从本机 WebTsglxt 的 `demo/frontend/public/dist` 只读取得同名壁纸和五种天气宠物 GIF，补回 Portal 副本，修正重置壁纸时的根绝对路径。 |
| `18fbb86` | 复用暖沙与潮水变量，集中定义浅海出口、大陆架出口、深水、终章及页脚颜色。浅海末端取消米色回升，岩壁退去后深海只保留等深线。日光在大陆架末端归零，深海纸纹和海洋雪随深度衰减，终章以稀疏星点接续。修正章标，给礁石、贝壳和瓶身微调接触阴影，并让大陆架水母即时响应后台切换。 |
| `522a5a9` | 使用原有接近视口回调挂载浅海六件和大陆架五件插画的 URL，纸纹跟随深海插画预热。未增加新的全局滚动循环或 WebGL 渲染器。 |

## 桌面实景与连续性

四组 Chrome 使用 1280 × 800、1440 × 900、1920 × 1080 和 2560 × 1440，桌面 WebKit 使用 1440 × 900，均为 DPR 1。浏览器中完成前进、倒序回到六个位置、快跳、定点等待。逐点比较潮位、浅海深度、大陆架深度、博客水深和终章进度。四组 Chrome 及 WebKit 的六处交界布局间隙均为 0 px，采样处未见横向溢出。连续影片长 51.80 秒，1280 × 800、25 fps，含海滩慢速入水和终章停留。每幕长图按 1440 × 900 正常桌面视口逐屏实拍后拼接，能随滚动前进的粘滞章节会在长图中多次出现。[Chrome 1280](visual-1280.json) · [1440](visual-1440.json) · [1920](visual-1920.json) · [2560](visual-2560.json) · [桌面 WebKit](webkit-1440.json)

| 幕 | 章节画面 | 与下一区域的交界 |
|---|---|---|
| 01 云端小镇 | [桌面画面](chapter-1.jpg) · [整幕](chapter-1-full.jpg) | [云雾、暖沙与明信片](boundary-1.jpg) |
| 02 潮汐来信 | [桌面画面](chapter-2.jpg) · [整幕](chapter-2-full.jpg) · [V2 撞礁](tide-letter/1440-03-impact.jpg) | [搁浅水线进入珊瑚花园](boundary-2.jpg) |
| 03 珊瑚花园 | [桌面画面](chapter-3.jpg) · [整幕](chapter-3-full.jpg) | [珊瑚下方的水色进入大陆架](boundary-3.jpg) |
| 04 大陆架边缘 | [桌面画面](chapter-4.jpg) · [整幕](chapter-4-full.jpg) | [岩壁退出，保留暗色等深线](boundary-4.jpg) |
| 05 微光之下 | [桌面画面](chapter-5.jpg) · [整幕](chapter-5-full.jpg) | [海洋雪与终章星点](boundary-5.jpg) |
| 06 不可见之境 | [桌面画面](chapter-6.jpg) · [整幕](chapter-6-full.jpg) · [石门](abyss/1440-05-gate.jpg) | [石门台阶与页脚](boundary-6.jpg) |

额外从每张交界图截取横向六个位置，保存接缝上下各 3 px 的 RGB 采样。页脚按实际页底位置定位。上述几何、色样与影片互相补充。[接缝色样](seam-colors.json) · [录屏解码记录](film-decode.txt) · [连续影片取帧](film-strip.jpg)

## 本轮桌面功能实测

| 功能 | 实际操作与结果 |
|---|---|
| 小镇与天空 | Chrome 加载至 ready，检测到实际 WebGL 绘制。滚轮推进时海鸥、海岛、云团、叶片位移。小镇离场后两次绘制计数相同，返回并经过原有滚动静默期后绘制重新增加。根路径与子路径均通过。[绘制及资源记录](delivery.json) |
| 海滩 | 核对五张明信片、浪峰从右向左、撞礁水滴与泡沫、退水和显露次序。点击与键盘打开信件，关闭后焦点回到漂流瓶。反向、刷新、减少动态效果及卸载观察器通过。[潮位与交互](tide-letter/checks.json) |
| 浅海与五款试玩 | 鱼群双向巡游，鱼、龟、鳐、水母、海草按独立时钟活动。五个标签逐个进入与退出全屏、操作后重置。实测 Nexus 轮换凭证、FlowOps 派单、NewCrisp 发送访客消息、书屋输入读者 ID、ReadFree 打开样例会话。将游鱼置于面板背后，其显示与隐藏时正文像素哈希相同。[五款试玩](shallow-sea/checks.json) · [遮挡与循环端点](shallow-sea/occlusion.json) |
| 大陆架 | 六个阶段正反向岩壁与巨鲸的位置一致，鲸鱼停滚保持，章末光束归零。键盘打开 WebTsglxt、ReadFree、Nexus 和 Codeville 小镇。刷新、离场暂停和减少动态效果通过。[桌面断言结果](twilight.txt) · [回归断言](../../tests/portal/twilight.mjs) |
| 博客 | 四篇目录逐条对应正文标题。切换四个分类、恢复全部、关联软件跳转、文件夹停靠和内容高度变化均通过。保持原有 1164 px 档案区与 1040 px 正文网格上限。停读中背景生物继续活动，纸面取样像素相同。[阅读与滤镜检查](deep-sea/checks.json) · [目录对照](visual-1440.json) |
| 终章与页脚 | 验证提灯先亮、星海水母、无名巨鲸和石门依次显现。1440 px 视口鲸宽约 2333 px，回滚复现原位置。霜镇夜邮盖戳换片、Jitter 自动与手动运镜、昼夜滑杆、点赞、石门两个选项、Escape 和焦点归还均通过。返回云端后焦点落在站标。实际点击页脚求职站和 GitHub，验证新标签目的地址；外站内容使用本地响应隔离。[终章状态](abyss/chromium-1440.json) · [页脚目的地址](delivery.json) |
| 后台与释放 | 原生 Chrome 标签切换时，浅海鱼群、大陆架水母、深海海洋雪和终章星尘都暂停，返回后继续。海滩与终章卸载时专门跟踪的观察器分别由 2、4 降为 0。[浅海、大陆架与终章](deep-sea-visibility/ocean-tabs.json) · [深海](deep-sea-visibility/tab-visibility.json) |

## 性能结论

Chrome 1440 × 900、DPR 1，三轮完整往返共 2328 个 rAF 间隔，平均 59.54 FPS，P95 16.8 ms，最长 83.3 ms。超过 25 ms 的有 10 个，超过 50 ms 的有 2 个。两次巨鲸经过的独立窗口均为 60.00 FPS。深海停读 12 秒新增 Layout 为 0。三轮返回后的 DOM 节点均为 1732，监听器均为 217，显式 GC 后 JS 堆依次为 10.652、10.700、10.643 MiB。[性能明细](performance.md) · [逐帧原始数据](performance.json)

展馆操作窗口包含一次 166.7 ms 长间隔，浅海与大陆架同时可见时记录到 3 个超过 50 ms 的间隔。终章停留 4.5 秒仍记录 273 次 Layout，P95 为 16.7 ms。这些项目保留为桌面后续优化线索。[操作与交界采样](performance.md)

## 生产素材与构建

核查了五个海域的正式文件、天空 WebP、根路径及本地模拟的 Pages 子路径。海洋插画未发现重复字节副本。两侧珊瑚、鱼群、海草和两次曝光的提灯共用相应素材 URL。各图尺寸、Alpha 极值、四角透明度、SHA-256 及实际请求记录可逐项查看。[素材清单](assets.json) · [实际网络请求](delivery.json)

| 类别 | 文件数 | 生产字节 | 装载策略 |
|---|---:|---:|---|
| 海滩与共用海草 | 6 | 142,094 | 其中海草由浅海预热触发，海滩五件由邻近加载 |
| 浅海新增 | 5 | 177,390 | 距下一屏约 600 px 时与海草一起预热 |
| 大陆架 | 5 | 356,306 | 章节顶距视口顶小于 1.8 屏时预热 |
| 深海五种生物、纸纹、等深线 | 7 | 1,139,434 | 五种 PNG 长边 600 px；近场挂载。等深线 SVG 被 Vite 内联，表中按源码字节计 |
| 终章 | 4 | 6,332,737 | 靠近章节 600 px 时挂载，远离卸载。保持完整透明画布，逐张与原 ZIP 核对 SHA-256；最大图边为 2172 px |

首次冷开根路径的本地 HTTP 响应数从 46 减至 38。延后了六件浅海资源、大陆架水母和深海纸纹，文件合计 273,307 字节。最终根路径及 `/portal/` 版首屏均无浅海、大陆架、深海或终章的插画请求，跳转后均能解码；原书屋壁纸和五个天气 GIF 也在两种路径下逐张解码成功。[优化前后](cold-load.json)

基线天空目录有 40 个文件，共 703,678 字节，桌面首页实际使用 14 个。源码未引用 cloud-middle、gull-04、island-small、leaves-left、palm-left、palm-right 六组大小图；另有仅桌面显示的图层在小屏使用透明占位。island-distant 的大小两个文件字节相同。保留基线天空库存及响应式路径，未引用文件不产生冷启动网络请求。

根路径及 Pages 子路径均通过 Vue 类型检查、Vite 客户端生产构建和 11 个静态 HTML 入口预渲染。生产目录核对通过，验收报告、桌面截图和录屏均存于工作树的 reports。沿用 Three.js 551.15 kB 分块的体积提示。[根路径构建](builds/final.log) · [子路径构建](builds/subpath.log) · [产物核查](production.json)

## 继承结论与待验收事项

- 五个独立报告提供了原海滩时间线、各生物动画周期、浅海及大陆架 WebP 制备、深海局部发光锚点与终章原始素材的设计记录。独立报告中的历史帧率、移动触控与移动截图仅作为历史证据。[海滩](../tide-wave-v2/README.md) · [浅海](../shallow-sea/README.md) · [大陆架](../twilight/README.md) · [深海](../deep-sea/README.md) · [终章](../abyss/README.md)
- 桌面 Playwright WebKit 26.6 全程可滚动，所有位置检查通过。其有窗口和无窗口模式均在小镇报一次 WebGL 上下文丢失，进入静态总览；同机基线构建也复现相同状态。桌面 Chrome 在四种尺寸都进入 3D ready。原生 Safari 的 3D 路径仍待单独确认。[WebKit 基线与集成对照](webkit-town.json)
- 本轮没有运行手机视口或实体手机。后续待验收包括 iPhone Safari WebGL 上下文恢复、桌面之外的触摸与惯性滚动、移动展台操作、持续帧耗与温升。独立报告中的移动 WebKit 大陆架平均 31.5 FPS、P95 39 ms，海滩 V2 的 P95 从 16 升到 19 ms，均留作后续对照。
- 终章保留 6.33 MB 的原始 PNG 近场下载。当前的两种路径验证均基于本机静态服务；公网弱网解码时延、实际显示器呈现、硬件 GPU 核心利用率和长时间内存稳定性不在本轮实测结论内。

## 复验

在本工作树内运行下列命令。性能与录屏依次执行。原分支、工作树和主分支保留原位。

```sh
npm run build
npm run preview -- --port 4195 --strictPort
```

在另一终端运行以下命令。

```sh
export PORTAL_TEST_URL=http://127.0.0.1:4195/
node tests/portal/ocean-desktop.mjs visual
node tests/portal/ocean-desktop.mjs webkit
node tests/portal/ocean-desktop.mjs film
node tests/portal/ocean-desktop.mjs performance
PORTAL_BASE=/portal/ PORTAL_OUT=dist-pages npm run build
node tests/portal/ocean-delivery.mjs
```
