# Codeville V1.1 · Cloud Realm 本地视觉候选

候选采用 C 混合方案。暖白云顶和淡蓝灰云谷沿河岸、街市路端与住宅后侧接入小镇，夜里同一处云面逐渐转为月光灰蓝。高、自动标准和轻量画质都绘制连续远景。交付范围为本地开发分支与回环预览。

[打开候选 Explore](http://127.0.0.1:49245/explore/?view=home) · [日光总览](zoom-day-1.jpg) · [夜色总览](zoom-night-1.jpg) · [最远日光](zoom-day-4.jpg) · [最远夜色](zoom-night-4.jpg)

## 五档缩放

![上排日光、下排夜色，同一机位由近至远](five-zooms.jpg)

正交相机从原来的 0.55×–3.10× 扩展到 0.12×–3.10×。五档实拍依次为 3.10×、1.00×、0.55×、0.28× 和 0.12×。默认总览、最大放大、自由旋转与原有特写机位继续可用。[连续缩放实录](zoom.webm) · [360° 旋转实录](orbit.webm) · [日光 → 夜色 → 日光实录](twilight.webm)

## 方案选择

![三个早期候选在同机位的昼夜对照](candidates.jpg)

| 原型 | 观察及取舍 |
| --- | --- |
| A · 分层三维云团 | 空间前后关系明确，独立云块在远处仍有硬轮廓。原型的主画面约 37.9 万个三角形。 |
| B · 程序化云雾 | 能直接填满画布，在侧光和斜视下能看到噪声与网格纹理，缺少参考图中的柔软云顶。 |
| C · 云面、程序雾与纹理 | 保留高度差和相机视差，同时提供细小蓬松轮廓。入选后细化岸边透明度、世界日光照明和远景采样，最远处使用不同纹理片段连续混合，避免镜像接缝。 |

三组原型使用同一小镇、相机、光照和视口。上图记录选择时的实拍，成品效果见五档图。[原型采样](experiments.json) · [旧云墙与最终云海同机位对照](wall-vs-sea.jpg)

## 相机与遮挡检查

在本机 Chrome 实际帧缓冲中，将场景清屏色临时设为品红。分别检查昼夜、高低画质和两个缩放端点，每 15° 取一个方位，俯仰覆盖接近垂直鸟瞰、0.16、0.40、0.64、0.88 和 1.12 弧度。1,152 帧逐帧缩采至 96 × 60，清屏色命中为 0。360° 连续录屏补充了离散采样之间的视觉检查。[采样结果](coverage.json)

另一项检查只给接近原地块外沿、地面以下的垂直面临时上色。72 个昼夜角度、每帧 500 × 305，关闭云海共计 47,582 个明显标记像素，开启后剩 19 个，单帧最多 3 个。截图及录屏中未见连续裸露的地台切面。此项统计针对这些机位与标记阈值。[断面数据](sidewalls.json)

| 视角 | 日光 | 夜色 |
| --- | --- | --- |
| 正上方鸟瞰 / 反向总览 | [鸟瞰](plan-day.jpg) · [反向](reverse-day.jpg) | [鸟瞰](plan-night.jpg) · [反向](reverse-night.jpg) |
| 四栋建筑 | [Nexus](NX-day.jpg) · [FlowOps](FO-day.jpg) · [NewCrisp](NC-day.jpg) · [Portal](ST-day.jpg) | [Nexus](NX-night.jpg) · [FlowOps](FO-night.jpg) · [NewCrisp](NC-night.jpg) · [Portal](ST-night.jpg) |
| 相邻街区及服务车 | [滨水](quay-day.jpg) · [住宅](residential-day.jpg) · [街市](market-day.jpg) · [服务车](vehicle-day.jpg) | [滨水](quay-night.jpg) · [住宅](residential-night.jpg) · [街市](market-night.jpg) · [服务车](vehicle-night.jpg) |
| 工作室与 Frostwick | [展开](studio-open-day.jpg) · [内部](studio-inside-day.jpg) · [特写](frostwick-day.jpg) | [展开](studio-open-night.jpg) · [内部](studio-inside-night.jpg) · [特写](frostwick-night.jpg) |
| 三章剧情 | [API](api-day-10.jpg) · [工单](ticket-day-10.jpg) · [客服](chat-day-10.jpg) | [API](api-night-10.jpg) · [工单](ticket-night-10.jpg) · [客服](chat-night-10.jpg) |
| 手机视口 | [竖屏](mobile-portrait-day.jpg) · [横屏](mobile-landscape-day.jpg) | [竖屏](mobile-portrait-night.jpg) · [横屏](mobile-landscape-night.jpg) |

手机取景使用桌面 Chrome 的 390 × 844 与 844 × 390 触屏视口，两者均使用自动轻量模式。本轮 USB 设备未枚举到手机，真机 GPU 帧时间、长时间运行与电耗待测。[手机视口最远景](mobile.jpg)

## 工程验收

[性能 A/B](PERFORMANCE.md) · [云海资源、生命周期与回归](LIFECYCLE.md) · [原画来源及提示词](MATERIAL.md)

建议进入 V1.1 视觉审阅。正式发布决策应同时参考美术审阅、本机 A/B 数据与移动设备实测。
