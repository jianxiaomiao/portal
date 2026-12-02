# Codeville · Ocean Integrated V1.1 桌面验收

2026 年 12 月 2 日，在海洋集成工作树完成新版奇思妙想实验室接入。生产代码为 `aad5bf8`。本地预览使用 [4195](http://127.0.0.1:4195/#lab)。

[1440 × 900 实验室全景](layout-1440.jpg) · [1280 × 800](layout-1280.jpg) · [1920 × 1080](layout-1920.jpg) · [实验操作录屏](exhibits.webm) · [天空至石门连续录屏](ocean-descent.webm) · [博客至终章接缝](blog-to-abyss.png)

实验操作录像为 25.72 秒画面记录，全站连续录像为 51.72 秒。两份录像均已在桌面 Chrome 解码，分别抽查八个位置。[视频核验](recordings.json)

## 合并记录与语义检查

起始时两个工作树均干净。目标 HEAD 为 `fe8f408`，来源为 `d653ba3`，共同祖先为 `38a419a`。目标侧独有提交依次为 `b0a667f`、`d710af3`、`fe8f408`。来源侧九个独有提交如下。

| 提交 | 合入内容 |
| --- | --- |
| `40c08a4` | 循环卡台、三个原实验的接入 |
| `ef93f37` | 拉绳灯、电台 |
| `c5aec8a` | 折射镜、雪球 |
| `d0a11e1` | 小票机、拍立得 |
| `e603f2f` | 磁力活字、液态机关 |
| `5183e33` | 跨卡补位、电台示波、减少动态效果与资源回收 |
| `30fd227` | 第一批操作实录和资源证据 |
| `6f1d9dd` | 十一卡斜排、自动演示和新版深色仪表盘 |
| `d653ba3` | 最终卡排截图、录像及来源性能报告 |

`a4a6566` 为双亲合并，父提交依次是 `fe8f408` 和 `d653ba3`。Git 自动合并完成，来源共涉及 75 个路径。检查合并树时，实验组件、邮册、PlaygroundSection 入口与来源逐文件一致，海洋章节、滚动映射与接缝样式继承目标版本。PlaygroundSection 将唯一一套 ExperimentDeck 放在原有 AbyssChapter 插槽内，未重复挂载背景或计时系统。随后 `aad5bf8` 修正了星点和卡排换层的渲染成本。完整父链及源文件清单见[合并清单](integration.json)。

## 11 项实验操作

以下操作在合并后的根路径生产预览中执行。三档桌面尺寸分别选遍 11 张卡，核对卡排顺序、题签可见性、活动卡边界及键盘减少动效状态。另测了连续 109 次输入的最终顺序，以及 108 次逐次完成动画的切换。[布局数据](layout.json) · [操作录屏](exhibits.webm) · [操作前后滚动与门位坐标](exhibit-geometry.json)

| 实验 | 本轮桌面实际操作 |
| --- | --- |
| 01 霜镇夜邮 | 点击或键盘盖章，换片后邮册递增、旧章清除；入场预演不计入真实印章。 |
| 02 Jitter 运镜实验 | 查看光标、镜头推进和回到空闲，手动重播。 |
| 03 昼夜光影帧驱动 | Home、End 与方向键改变滑杆，校验百分比和点赞。 |
| 04 钨丝灯拉绳开关 | 短拉保持状态，越过阈值后松手，亮灭翻转。 |
| 05 霜镇夜班旋钮电台 | 默认静音，手动打开、转动旋钮、关闭；键盘调谐接管自动演示。 |
| 06 液态玻璃折射镜 | 拖动和归中，复验 WebGL 上下文释放及 Canvas 2D 后备绘制。 |
| 07 霜镇微缩雪球 | 按钮和拖动分别触发摇晃；计数增加，离场后停止重绘。 |
| 08 Codeville 纪念小票机 | 读取实际邮册 2/18，打印；短拖保持，超过阈值撕下。 |
| 09 甩一甩拍立得 | 按快门、晃动相纸，观察显影值增加。 |
| 10 磁力活字印刷盒 | 鼠标磁吸、打散和复位，校验绘制变化及回到排版状态。 |
| 11 液态融合交互实验室 | 深色玻璃面板中连续操作琥珀开关、玫瑰点赞、翡翠胶囊和紫晶选择器，各 20 轮。[面板](fluid-panel.png) · [四机关录像](11.webm) |

## 海洋剧情与既有功能

- 章标题和简介位于卡排上方。星海水母在右上露出，巨鲸横穿卡排后方，石门在卡排滚出时显现。实测 42% 位置完成 04–11 的操作后，纵向滚动、3600 px 章节高度、剧情进度、石门纵坐标均一致。[水母](abyss/1440-03-jelly.jpg) · [巨鲸](abyss/1440-04-whale.jpg) · [石门](abyss/1440-05-gate.jpg)
- 五阶段、正反向滚动、刷新定位、快速跨章、减少动态效果、石门键盘焦点、未知彩蛋、返回云端及页脚链接均有独立桌面检查。全站往返按相同位置对比潮汐、浅海、大陆架、深海和终章进度。[剧情回归](abyss/chromium-1440.json) · [全站往返](roundtrip-1440.json)
- 1530 × 860 截图横跨文章末尾与终章入口，沿接缝取上下相邻两行像素。接缝在视口三个高度以及反向返回时的最大 RGB 单通道差均为 1/255。[接缝原始数据](seam.json)
- 天空海鸥、云岛视差、小镇实际 WebGL 绘制及离场休眠恢复；海浪撞礁、退潮、漂流瓶读信与关闭；五款试玩的操作、全屏、退出和重置；四条时间线的跳转、深度材质与阅读对比度；博客四类筛选、目录和关联软件跳转，均在本轮桌面回归中核对。[根路径和子路径实访](delivery.json) · [浅海试玩](shallow/checks.json) · [时间线材质](material/after/stops.json) · [博客](deep/checks.json)
- 两种生产构建均通过 Vue 类型检查、客户端与 SSR 构建，各生成 11 个静态入口。4195 返回的 HTML、入口 JS 和 CSS 与根路径产物逐字节一致。另从产品提交重建两套产物，均与验收目录逐文件一致。`/portal/` 通过只提供该前缀的本地 HTTP 服务实访，并依次选中全部实验。验收文件位于 reports，生产目录不含报告。两次构建均有既有的 Three.js 分包大小提示。[产物与哈希](production.json) · [测试退出状态，0 表示通过](checks-status.json)

浅海首次检查在 280 ms 双向鱼群坐标断言处失败，首次运行没有保存坐标。增加坐标和动画时钟记录后，以相同桌面视口和原断言重跑，左向、右向两群同时移动，五款试玩及其全屏、重置全部通过。记录保留首次失败与复测结果。[两次运行记录](shallow-runs.txt)

## 性能、生命周期与待处理项

- 108 次已完成的切换中，三组 P95 均为 16.8 ms，最长 33.4 ms。终章停住 4.5 秒的 Layout 降至 0。24 次镜片创建与退出后，有效上下文和旧画布的弱引用存活数均为 0，详见[资源回收记录](release.json)。真实后台标签与滚离后的采样窗口均未增加主文档 rAF 回调，AudioContext 已关闭。雪球、活字离场后的画布清绘增量为 0。[后台标签](activity.json) · [离场记录](lifecycle.json) · [完整性能分析和原始数据索引](performance.md)
- 电台首次主动启声仍可阻塞主线程。最终复测为 511 ms 长任务，约 502 ms 在浏览器创建 AudioContext。活字来源报告的 316.6 ms 帧间隔在本轮四个最终操作窗口均未复现，保留后续观察。
- 独立分支的逐卡 20 轮历史记录保留在 [Playground V2 报告](../playground-v2/README.md)。本次的交互次数以上表和 V1.1 原始数据为准。此次仅桌面验收；移动 WebKit、实体手机、移动 WebGL 上下文丢失和温升仍待专项验证。

## 在同一工作树复验

在仓库根目录执行。验收脚本通过环境变量将新证据写入 V1.1 目录。先单独运行性能脚本，再运行带截图和录像的交互检查。

```sh
export PORTAL_TEST_URL=http://127.0.0.1:4195/
export OCEAN_EVIDENCE=reports/ocean-integrated-v1.1
export PLAYGROUND_EVIDENCE="$OCEAN_EVIDENCE"
npm run build
PORTAL_BASE=/portal/ PORTAL_OUT=dist-pages npm run build
node tests/portal/ocean-v11-travel.mjs
node tests/portal/ocean-delivery.mjs
node tests/playground/ocean-lifecycle.mjs
node tests/playground/activity.mjs
node tests/playground/release.mjs
node tests/playground/layout.mjs
node tests/playground/deck.mjs
node tests/playground/selection.mjs
```
