# Codeville · Chapter 04「大陆架边缘」

首页五大软件试玩展馆下方的「建造历程与技术脉络」。工作树为 `portal-twilight`，分支为 `codex/twilight`，父提交为 `0f0a859`。本地入口为 [4191 章节预览](http://127.0.0.1:4191/#process)。

![巨鲸从时间线后方经过](desktop-57.jpg)

## 分镜与录屏

进度从章节顶边抵达视口顶边起算，到章节底边抵达视口底边结束。向下滚动约 1.6 屏后，背景完成一次下潜。四个里程碑始终保留在阅读区。

| 进度 | 观察点 | 桌面 Chrome | 移动 WebKit |
| --- | --- | --- | --- |
| 0% | 青蓝水体，斜光最强，岩壁刚到画面边缘 | [桌面](desktop-0.jpg) | [手机](mobile-0.jpg) |
| 20% | 左壁向中央和上方移动，右壁位移较小 | [桌面](desktop-20.jpg) | [手机](mobile-20.jpg) |
| 42% | 峡谷打开，光束减弱 | [桌面](desktop-42.jpg) | [手机](mobile-42.jpg) |
| 57% | 巨鲸从右向左经过，桌面宽度 965 像素 | [桌面](desktop-57.jpg) | [手机](mobile-57.jpg) |
| 85% | 沉船停在左下岩架，右侧水母漂浮 | [桌面](desktop-85.jpg) | [手机](mobile-85.jpg) |
| 100% | 岩壁退出，日光降至零，时间线进入靛蓝深水 | [桌面](desktop-100.jpg) | [手机](mobile-100.jpg) |

[桌面完整下潜与返回 · 18 秒](descent-return.webm) · [移动触摸前进与回滑 · 3.4 秒](touch-whale.webm)

## 实测结果

2026-12-02 通过 4191 端口的本地生产构建运行。六个定点分别截图，再从 100% 回到 0% 逐点对比岩壁、巨鲸的位置和各层透明度。两种浏览器的反向结果均与正向结果一致。在 57% 刷新后，两端均在同一段恢复。

- **交互与阅读**　四条按钮文本完整，中心命中测试均命中对应按钮。键盘 Enter 分别打开 WebTsglxt、ReadFree、Nexus 试玩展馆，以及 Codeville 小镇。桌面滚轮前进后退通过。移动 Chrome 使用触摸输入从 50.00% 滑至 59.62%，反滑回 50.00%，鲸鱼左边缘从 319 px 移至 −37 px 再回到 319 px。
- **响应式**　移动 WebKit 使用 iPhone 13 描述符，CSS 视口 390 × 664。另在 Chrome 检查 320 × 568、375 × 812、768 × 1024、844 × 390 和 1024 × 768，阅读区均完整落在视口内，无横向溢出或标签裁切。
- **动态偏好**　停止滚动时鲸鱼保持原位。离开章节后水母动画进入暂停状态。启用 reduced-motion 后，章节收为一屏静态构图，水母停止漂浮，保留时间线和跳转。
- **控制台**　桌面 Chrome 未记录错误。移动 WebKit 在初次加载和刷新时共记录两次首页小镇的 `WebGL: context lost.`，与基线验收记录一致。[基线说明](../tide-letter/README.md)
- **跨章节回归**　仓库原有 scroll-passage 测试在 Chrome 与 WebKit 均通过，覆盖花园反向进入、博客吸附和 reduced-motion。整页遍历期间原有三个观察元素分别只触发 3 次和 4 次几何读取。
- **构建**　`npm run build` 通过 Vue 类型检查、Vite 客户端构建和 11 个静态页面预渲染。Vite 仍提示既有 Three.js 包超过 500 kB。

### 滚动性能

页面预热 60 帧，随后用 240 个 requestAnimationFrame 间隔覆盖章节完整往返。性能采样和录屏分开执行。

| 浏览器与视口 | 平均 fps | P95 帧间隔 | 超过 50 ms |
| --- | ---: | ---: | ---: |
| Chrome 158，1440 × 900 | 60.0 | 16.7 ms | 0 / 240 |
| WebKit 26.6，390 × 664，DPR 3 | 31.5 | 39.0 ms | 8 / 240 |

移动 WebKit 首轮采样为 10.3 fps。将透明插画和水光提升到可复用的合成图层后，得到表中结果。仅在章节进入视口时启用图层提升提示。移动结果来自本机浏览器模拟，尚未在实体手机上测量帧耗时或持续温升。

[桌面原始结果](desktop.json) · [WebKit 原始结果](mobile.json) · [触摸与横竖屏结果](touch-layout.json)

## 素材与接入

正式素材包 `03-twilight/` 的五张 PNG 先裁去四周全透明空白，再等比缩放并编码为 WebP。五份输出均已验证含 Alpha，合计由 6,288,689 B 减至 356,306 B，减少 94.3%。

| 图层 | 输出像素 | 文件大小 |
| --- | ---: | ---: |
| 左侧大陆架 | 840 × 1018 | 96,636 B |
| 右侧大陆架 | 680 × 786 | 69,392 B |
| 远景巨鲸 | 1560 × 532 | 67,110 B |
| 蓝紫色水母 | 440 × 325 | 56,304 B |
| 沉船 | 500 × 362 | 66,864 B |

**共享文件变更**仅涉及 [src/App.vue](../../src/App.vue)。引入 TwilightPassage、用其包住原有的时间线插槽，并移除旧区域的背景和内边距规则。里程碑数据、文案、显示观察器和点击处理函数均沿用基线。

章节组件复用 [observePassage](../../src/passage.ts) 提供的位置与尺寸缓存。[depth.ts](../../src/components/twilight/depth.ts) 定义各段进出和视差曲线。[twilight.css](../../src/components/twilight/twilight.css) 顶部集中定义入口色 `--twilight-entry` 和出口色 `--twilight-exit`，最终接缝可在章节元素上覆盖这两个变量。沉船与左壁共享近景坐标系，水母的低频漂浮是唯一自主动画。

## 本地复验

在独立工作树内构建并启动预览。

```sh
npm run build
npm run preview -- --port 4191 --strictPort
```

在另一终端执行。设置 TWILIGHT_EVIDENCE 可重新生成全部截图、录屏和 JSON。

```sh
TWILIGHT_EVIDENCE=reports/twilight node tests/portal/twilight.mjs
TWILIGHT_EVIDENCE=reports/twilight node tests/portal/twilight-touch.mjs
PORTAL_TEST_URL=http://127.0.0.1:4191/ node tests/portal/scroll-passage.mjs
```
