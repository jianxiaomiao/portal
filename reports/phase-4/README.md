# Codeville · 节日插槽

在首页进入「自由漫游 → 环境 → 节日」，可选无、春节或圣诞。手动预览会关闭日期同步，并保留当前的天色、天气与季节。点选推荐组合，可以看到春日黄昏的河灯或冬夜降雪的冷杉。

| 春节 · 广场 | 圣诞 · 冬夜 |
| --- | --- |
| ![拱门围绕原有广场装置](spring_fest-hub.jpg) | ![积雪与暖色串灯](christmas-hub.jpg) |

[河灯与木桥](spring_fest-quay.jpg) · [民居檐口](spring_fest-residential.jpg) · [圣诞市集](christmas-market.jpg) · [390 × 844 展开面板](christmas-390.jpg)

## 扩展一个节日

在 [festivalCalendar.ts](../../src/codeville/festivalCalendar.ts) 的 `festivalRegistry` 增加一项，再将自包含的静态 GLB 放入 `public/festival-assets/`。例如，公历六月二十一日的一组桥栏装饰可使用以下配置。

```ts
{
  id: 'midsummer',
  name: '仲夏',
  short: '仲夏',
  recommended: { timeOfDay: 'dusk', season: 'summer', weather: 'clear' },
  dates: [{ calendar: 'gregorian', month: 6, from: 21, through: 21 }],
  resources: { assets: [{ file: 'midsummer.glb', socket: 'SOCKET_BRIDGE_DECOR', scale: 1 }] },
  tint: [0.04, 0.02, 0],
}
```

`assets` 中的每项会在所属插槽的所有挂点复用同一份模型资源。程序化装饰可以在 `scene/festival-packs/` 下添加导出 `decorate(kit, signal)` 的 `festival-*.ts` 文件，并在 `resources.entry` 填写文件名。动画、纹理与材质由对应节日持有，切换时随装饰卸载。灯光参数是在线性色彩空间中相对于当前天光和太阳色彩的微调量。

| 插槽 | 模型中的位置 |
| --- | --- |
| `SOCKET_PLAZA_CENTER` | 中央广场圆心，地表高度 0.557 |
| `SOCKET_BRIDGE_DECOR` | 两侧桥栏，各有一段可用跨度 |
| `SOCKET_EAVES_LIGHTS` | 四栋民居与两处市集摊位的檐口 |
| `SOCKET_MARKET_BANNER` | 两处摊位招牌位 |
| `SOCKET_CANAL_LANTERNS` | 以河道水面为原点，可放置成组漂浮装饰 |

坐标使用 Three.js 的 Y 向上约定，跨度沿挂点局部 X 轴。[挂点坐标表](../../src/codeville/scene/festival-packs/sockets.ts)

日期以访问者设备的本地日期为准，在本地午夜及页面恢复时重新检查。春节覆盖农历正月初一至十五，圣诞覆盖公历十二月二十四至二十五日。日期重叠时采用注册表中第一个匹配项。农历规则使用浏览器的 `Intl` 中国历支持。自动开启偏好保存在本机，关闭后可随时手动预览。

## 验收

- 发行构建和类型检查通过。普通日冷启动与打开环境面板均为零节日资源请求。元宵与圣诞的冷启动各请求一个对应装饰包和一份共享代码。首个节日按未压缩构建文件计算，春节 7.62 kB，圣诞 6.73 kB，均含 4.39 kB 共享代码。
- 桌面做了五轮「春节 → 圣诞 → 无」，窄屏做了两轮，并单独测试了同一事件循环内快速切换。在同一冬夜降雪场景中，两档视口每轮回到无节日后都是 334 个几何、15 张纹理，场景树中节日根节点为零。跟踪的几何、材质、实例和纹理均恰好释放一次。[请求、布局与释放计数](checks.json)
- 独立 GLB 配置用例请求一份带纹理的模型，按统一比例挂到六处共用檐口。关闭后共享几何、材质和纹理的释放事件均只触发一次。[模型验收记录](asset-check.json)
- Chrome 桌面 1440 × 900 及触屏模拟 390 × 844 均通过六站导航、Studio 热点与索引软件卡回归。节日流程的控制台错误、页面异常和 HTTP 4xx/5xx 均为零。移动覆盖为浏览器模拟。
- 390 × 844 下选择节日后面板高 207 px，含推荐环境及两个日期/时间开关。在默认漫游镜头中，以装置网格投影实测，面板底边与春节拱门顶部间隔 83 px，与圣诞树顶部间隔 89 px。

复测脚本位于 [节日切换](../../tests/portal/festivals.mjs)、[配置模型](../../tests/portal/festival-assets.mjs) 和 [加载与导航](../../tests/portal/phase-one.mjs)。前两项使用 `FESTIVAL_TEST_URL` 指向带 `PORTAL_INSPECT=1` 的本地构建，`FESTIVAL_PUBLIC_URL` 指向普通发行构建。
