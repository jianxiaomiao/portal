# Codeville Phase 1 本地验收

基线为线上对应的 `origin/main` 提交 `ba2e8d7`。本地生产构建由 Chrome 打开，桌面视口为 1440×900，移动端采用 390×844 触摸视口模拟。

| 页面 | 桌面截图 | 移动截图 |
| --- | --- | --- |
| NewCrisp 浮标、导轨与探索提示 | [1440](newcrisp-1440.jpg) | [390](newcrisp-390.jpg) |
| Studio 标题与底部链接 | [1440](studio-1440.jpg) | [390](studio-390.jpg) |
| 《不可见之境》第一章 | [1440](book-1440.jpg) | [390](book-390.jpg) |

## 验收结果

| 实测项目 | 1440×900 | 390×844 |
| --- | ---: | ---: |
| NewCrisp 标题最低取样对比度 | 13.05:1 | 15.55:1 |
| POST & CHAT 小字 | 7.14:1 | 7.09:1 |
| 向下探索提示 | 9.87:1 | 9.98:1 |
| Studio 开发手记链接 | 12.56:1 | 12.65:1 |
| Studio 暗房实验链接 | 7.24:1 | 12.66:1 |
| NewCrisp 浮标右边缘至导轨左边缘 | 302.95 px | 12.05 px |
| 控制台错误 / 页面异常 / HTTP 4xx 或 5xx | 0 / 0 / 0 | 0 / 0 / 0 |

两个视口均通过六站导航、延迟模型、跨站开卡、绘本进出与 WorldState 切换。既有 Studio 用例复验了取消途中开卡，以及同站切换后保留书屋天气、借阅和阅读任务状态。类型检查、生产构建及资源生命周期用例通过。

## 复验

在此工作树运行 `npm run build`，再运行 `npm run preview -- --port 4619`。另开终端执行下列命令。状态与资源测试使用支持直接导入 TypeScript 的 Node 24。

```sh
node tests/portal/world-layers.mjs
PORTAL_URL=http://127.0.0.1:4619/ node tests/portal/phase-one.mjs
PORTAL_URL=http://127.0.0.1:4619/ node tests/portal/studio-artifacts.mjs
```

双视口用例拦住首个 `Town.glb` 请求，在静图上点导轨，再从索引打开异站试玩。用例检查标题与卡片的显示时机、浮标边界、绘本底层焦点隔离、五个章节名称、合书焦点恢复、控制台和 HTTP 状态。它还会在文字所在位置隐藏字形，对截图底色作 15 点取样，报告最低对比度。设置 `CAPTURE_DIR=reports/phase-1` 可刷新截图。

## WorldState

在小镇已挂载的浏览器控制台执行以下代码。每次订阅收到更新后的不可变快照和前一份快照，重复设置相同值不会触发通知。

```js
const off = WorldState.subscribe((next, previous) => console.log(previous, next))
WorldState.set({ timeOfDay: 'dusk', season: 'autumn', weather: 'wind', festival: 'harvest' })
WorldState.state
off()
```

默认季节为夏季、天气晴朗、节日为 `none`。六站叙事经过 Nightfall 边界时只写入昼夜维度。暮色复用既有材质和云层 uniform。天气、季节与尚无对应资源包的节日仅更新状态。

## 资源生命周期

基础小镇沿用原有 GLB，大小为 13,812,376 字节，和基线 Git 对象一致。首帧绘制后，符合既有画质条件的视口才请求实例化街区模块。其余画面继续使用基础材质与既有 shader。

扩展入口为 `src/codeville/scene/festivals/<festival>/index.ts`。包导出 `prepare(scene, world, signal)`，异步返回含 `attach()`、`dispose()` 的对象。加载器在该包仍被选中时调用 `attach()`。切换、清空或销毁小镇时，加载器取消请求并释放旧包，迟到的异步结果也会被释放。包的 `dispose()` 负责释放其场景节点、GPU 资源和订阅。生命周期用例覆盖迟到返回、重复选择、出错重试、卸载和重复销毁。
