# Codeville · Phase 2 本地验收

## 从画面查看

| 场景 | 验收画面和观测 |
| --- | --- |
| 木桥与河道 | [河道实录](quay.webm) · [游鱼和河床软影近景](fish-detail.jpg) · [木桥全景](quay-day.jpg)。尾鳍和鱼影共用摆动相位，木船在岸边轻晃。 |
| 联排民居 | [白天](residential-day.jpg) · [入夜](residential-night.jpg)。四户共八扇独立窗格，窗框、花箱与屋檐保留在暖色灯光前。 |
| 菜圃与市集 | [三块菜地](allotment-day.jpg) · [白天摊位](market-day.jpg) · [夜市灯串](market-night.jpg)。菜地有独立作物批次，两个棚面的下摆可随风扰动。 |
| 道路和广场 | [俯视全镇](plan-day.jpg)。车在过街段降至巡航速度的 72%，入夜显示前后车灯及贴地光晕。广场小鸟短暂起飞后回落。 |
| 绘本与 Studio 徽标 | [390 绘本](book-390.jpg) · [1440 绘本](book-1440.jpg) · [390 Studio](studio-390.jpg) · [1440 Studio](studio-1440.jpg)。窄屏隐藏左侧书名，保留完整返回按钮的无障碍名称。390 宽时返回按钮与右侧工具组相隔 125.75 CSS 像素。 |

## 生态和资源生命周期

- 河道按 0.11 秒间隔采样 1,201 个姿态，覆盖 132 秒；两个视口的鱼群均在河岸内。鱼影相对游鱼的最大位移误差小于 0.000002 个场景单位。固定近景单独开关鱼影，9,031 个画面像素发生变化。[生态检查](checks.json)
- 标准档有 14 条鱼和 7 名行人，窄屏或轻量档保留 8 条鱼和 5 名行人。路点覆盖人行道、木桥、斑马线、长椅、公告栏、市集和公交站。两档均跑到行走、驻足、静坐三种状态。
- 人偶右手挂点随摆臂更新，可直接挂接以后雨天使用的道具。36 株作物共用专用实例批次，可在 DistrictDetails.crops 替换作物材质。遮阳棚的风量取自 WorldState.weather，灯光取自 WorldState.timeOfDay。
- 轻量档切换、暂停、减少动态效果、自动降档及离场释放均通过检查。[生命周期检查](ownership.json)
- 新增生态从首帧绘制后的 living 层按需导入。生产版动态脚本为 23.76 kB，gzip 后 9.41 kB。Town.glb 为 13,812,376 字节，与 Phase 1 逐字节一致。

## 性能对照

使用同一台 RTX 4070 Laptop GPU 的 Chrome，对两个本地生产构建开启相同的观测开关。分两批运行，每个版本、每种视口共采样 10 次（3 + 7），每次新建浏览器上下文，交替版本顺序。下表取中位数；首屏就绪为导航起点到基础场景完成首帧并启用选取的时间。390 × 844 使用桌面浏览器模拟触摸和窄视口，像素比为 1。[首批样本](performance-initial.json) · [追加样本与 GPU 信息](performance.json)

| 视口 | 版本 | 首屏就绪 | 平均帧率 | P95 帧间隔 | 每帧绘制调用 |
| --- | --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | Phase 1 | 3.01 秒 | 55.5 FPS | 33.3 ms | 336–338 |
| 1440 × 900 | Phase 2 | 2.87 秒 | 53.8 FPS | 33.3 ms | 345–347 |
| 390 × 844 | Phase 1 | 2.76 秒 | 59.6 FPS | 16.8 ms | 337–339 |
| 390 × 844 | Phase 2 | 2.67 秒 | 59.6 FPS | 16.8 ms | 346–348 |

## 复核

正常生产构建使用 `npm run build`。交互回归通过 `PORTAL_URL` 指定普通生产预览地址，运行 `node tests/portal/phase-one.mjs`，覆盖首帧前导航、软件卡打开时机、日间文字对比度、绘本章节无障碍名称及背景焦点。两种视口均记录到 0 个控制台错误和 0 个 HTTP 4xx/5xx 响应。

资源与生态检查使用 `node tests/portal/world-layers.mjs`、`node tests/portal/neighborhood.mjs` 和 `node tests/portal/living-ecology.mjs`。性能对照使用 `node tests/portal/living-performance.mjs`。生态和性能使用开启 `PORTAL_INSPECT=1` 的生产构建。生命周期脚本读取 `PORTAL_TEST_URL`，生态脚本读取 `PHASE_TWO_URL`，性能脚本读取 `PHASE_ONE_URL` 和 `PHASE_TWO_URL`。
