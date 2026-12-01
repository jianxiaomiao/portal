# Codeville V1.1 · Cloud Realm 本地发布候选

本轮把第三轮选定的 C3 云海接入 Portal 的真实小镇，同时更新左侧水道。首页日光海报、夜色海报和滨水素材均从同一套运行时重新拍摄。

## 视觉审阅

| 画面 | 查看材料 |
| --- | --- |
| C3 精修 | [同机位精修前后](refinement.jpg) · [第三轮原稿](../cloud-banks/C3-day.jpg) |
| 水道 | [日夜前后对照](water.jpg) · [滨水动态](quay.webm) |
| 本地生产构建 | [首页](portal-home.jpg) · [Explore 日光](explore-day.jpg) · [Explore 夜色](explore-night.jpg) |
| 相机范围 | [五档日夜缩放](five-zooms.jpg) · [旋转一整圈](orbit.webm) · [贴近水平的侧视](side-day.jpg) |
| 环境动态 | [住宅街通勤车与行人](residential.webm) · [街市补给车与摊主](market.webm) · [昼夜切换](twilight.webm) |
| 近景 | [服务车](vehicle-day.jpg) · [工作室展开](studio-open-day.jpg) · [室内](studio-inside-day.jpg) · [Frostwick](frostwick-night.jpg) |
| 移动布局 | [Chrome 竖屏模拟](portrait.jpg) · [Chrome 横屏模拟](landscape.jpg) |

精修对照使用相同模型、运行时光照和取景。对照侧保留第三轮 C3 的着色系数、底云和远云采样，以及原先的实心水面。两边各自通过浏览器绘制。五档使用同一总览中心，缩放分别为 3.10、1.00、0.55、0.28、0.12 倍。桌面默认总览稍微拉开，给河口和云冠留出空间。

## 左侧清透水道

四个水面三角形原本与人行道、桥和河岸景物共用顶点色材质。新水面沿用原轮廓，河床下沉 0.35 米。浅滩以沙青色为底，较深处偏蓝绿。二十颗低矮石子合成一个网格，为水层提供可见的深度参照。透光程度随横断面和观察角度变化，水面法线、高光与床面焦散共用环境时间。夜间焦散减弱，保留岸灯。水道增加三个绘制对象，额外贴图请求和水面专用离屏缓冲均为零。

技术调研参考 Three.js r180 的 Water2。该实现用反射、折射两次场景绘制及两张流动法线纹理。本地实现沿用小镇环境反射，自行计算水纹与浅水光斑。用户给出的参考图只用于观察颜色、通透感和浅底层次。[Three.js 官方源文件](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Water2.js)

## 云海与资源生命周期

- 四个确定性三维密度场各为 56³ RGBA8，同时生成两档云冠网格。地台下方的 512² 云面高度、坡向和遮蔽纹理与 144² 岸线距离场在本地生成。模型下载后才创建这些资源。
- 日光轻微拉开相邻云峰的中间调。夜间依据局部高度调整云腹，底云前坡按世界坐标改变起伏，远处云峰的采样也有低频偏移。城内维持现有灯光，沿岸距离场只在外围混入云色。
- 使用原 CameraRig、TownShadows 和 Town 的渲染循环。小镇与云冠先写颜色和深度，局部体积云读取该深度，再合成并执行一次 ACES 和显示空间转换。相机贴近水平或大幅拉远时，沿正交视线移动渲染近裁面，交互相机的缩放及拾取投影保持一致。
- 高、标准、轻量分别使用 6、3、1 个体积云，采样上限为 36、30、20 步，离屏尺寸为主缓冲的 100%、85%、60%。其余云团共享几何。轻量仍有底云与远景。选择自动时，沿用移动视口、粗指针和原有持续低帧率判断。
- 云海在相机专用图层，不进入阴影烘焙或选取注册表。云层、车辆和水纹沿用原时钟与暂停策略。关闭 Town 后释放密度、岸线和高度纹理、两档网格、所有云材质、体积包围盒、合成平面和两个离屏目标。河床及水面由模型销毁过程统一去重释放。
- 退出时逐项核对最终 dispose 事件。体积目标在画质切换中还发生了两次大小变化，各自释放了上一块缓冲。三次场景重建均只剩一个待执行的 RAF，旧 canvas 监听器为零。[资源释放记录](evidence/ownership.json) · [场景重建记录](evidence/phase8-entry.json)

## 功能回归

API 六组参数覆盖成功、限流、配额耗尽、缺少 algorithm、限流等待超时和等待后后台用量写入失败。工单覆盖正常、ACK 丢失、回执校验失败、旧 Worker 租约过期和重放内容冲突。客服覆盖双向消息、保存后 ACK 丢失、断线补拉和领取竞争与转派。三章连续交替十轮，取消后比较几何、材质、纹理、模型计数和动画所有权。实际 WebGL 上下文丢失后重新加载，工作室六个热点、四栋建筑及中央双环的物理拾取均已验证。[API](evidence/api-checks.json) · [工单](evidence/journey-branches.json) · [三章交替](evidence/chat-lifecycle.json) · [拾取与书签](evidence/town-views.json)

云海边界在昼夜、高低两档、两个缩放极限、五个俯仰角和八个方位共采样 320 帧。检测颜色经实际合成与色调映射校准，每帧在 96 × 60 下检查背景漏出。另对近水平视角、河口、住宅街和街市进行浏览器实拍。录屏覆盖通勤与补给车辆和角色活动，车辆沿固定路线运行。录屏属于抽样观察。

## 移动设备

本轮 USB 枚举未发现 iPhone 或 Xiaomi 14。竖横屏截图及移动交互数据来自桌面 Chrome 模拟。两台真机的触控、持续运行、机身温升、GPU 时间、WebGL 恢复和轻量画质待验收。第三轮实验的 1.967 / 3.194 ms 仅供历史参考。此前 Mac Safari 的 WebGL 2 初始化限制继续保留。

## 文件与构建

- 正式模块为 `src/codeville/scene/cloud-sea/` 下的 index.js、index.d.ts、forms.js、deck.js、shore.js、layout.js，以及 `src/codeville/scene/waterway.ts`。
- 接入及相机涉及 `src/codeville/scene/town.ts`、camera.ts、townViews.ts、stats.ts 和 `src/codeville/App.vue` 的检测构建读口。
- 静态素材涉及 `src/media/day-{480,800,1280,1800}.webp`、day.jpg、night.webp、quay.webp 和 `src/codeville/resources/poster.jpg`。两种 GLB 与布局文件沿用原件。
- 回归工具为 `tests/portal/cloud-realm.mjs`、neighborhood.mjs、cloud-performance.mjs 及 `tests/phase8/render-contracts.mjs` 的水道断言。已有的车辆、人物、指南针、样式和历史实验保存在原工作区。
- 根域与 /portal/ 子路径构建分别包含八个内容页和静态 404。生产资源清单内没有检测构建、实验场、历史云图和报告。校验文件记录每个产物的 SHA-256。[根路径清单](evidence/production.sha256) · [子路径清单](evidence/dist-pages.sha256) · [成品浏览器检查](production-smoke.json)

从静态首页启用三维、带入 Explore、再离开共十轮，每轮只请求一个模型，并实测复用同一个 canvas 和模型对象。退出后活动 canvas 与待执行 RAF 均为零。发送 GLB 分块后取消和延迟图片解码时离开也已通过。故障注入覆盖 Meshopt 文件失败、解码器失败、两种模型均失败及无效布局。[十轮与回退](evidence/lifecycle.json) · [中途取消](evidence/loading-edges.json)

客服四条剧情和原生 Chrome 前后台切换通过。系统减少动态效果或手动暂停时，云时钟和人物实例姿态冻结。指南针的手势旋转与书签飞行跨越两次角度接缝。禁用 WebGL、禁用 JavaScript、直接刷新、浏览器缓存及两种模型在两个前缀均通过本地成品验证。[客服剧情](evidence/chat-stories.json) · [原生标签页](evidence/chat-visibility.json) · [静态与缓存](evidence/browser.json) · [模型路径](evidence/model-paths.json)

用运行中的同一套角色位姿计算和模型路网另采样 84 秒、1,260 步。新增车辆中心到原服务车路线最近 4.75 米，两辆环境车之间最近 24.62 米，车辆与角色锚点之间最近 1.42 米。按 15 Hz 采样，车辆和角色单步最大平移分别为 0.119 米和 0.021 米。这里测量的是路线和锚点距离，建筑遮挡与过桥观感另由实拍抽查。[路线采样](evidence/paths.json) · [两种模型的水面断言](evidence/render-contracts.json)

## 发布候选结论

桌面 Chrome 的真实 Portal 首页、Explore、项目导航、双模型、工作室、三章及降级回归已通过。建议本地 V1.1 RC 进入作者视觉审阅。标准档实测日夜总览约 60 FPS；云初始化的主线程成本，以及轻量档切换后的表现和真机温升列入发布前复核。源项目仍位于本地开发分支，线上 V1 继续使用原版本。[完整运行时 A/B](performance.md) · [64 组原始数据](performance.json)

[本轮代码、测试与正式素材的逐文件清单](changed-paths.txt)
