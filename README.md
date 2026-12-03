# 简小淼 Studio · Codeville Portal

个人博客与交互作品展馆。沿云海小镇的六个站点探索软件项目，或进入 Studio 翻开立体绘本《不可见之境》。[访问 Codeville](https://jianxiaomiao.github.io/portal/)

## 本次更新

- **从墨线进入小镇。** 橙色笔尖从左下云弧起笔，依次带出云层和建筑轮廓。彩图沿同一条橙线向两侧展开，镜头稳定后再出现标题与导航。首屏提供静帧后备，并适配减少动态效果偏好。
- **沿六站探索。** 全镇、Nexus、FlowOps、NewCrisp、Nightfall 和 Studio 共用滚动与刻度导航。跨站打开试玩时，纸件等镜头落定再出现。自由漫游提供操作提示，退出时回到当前站点。
- **在建筑旁试玩。** Nexus 的显影卡可发起截图或摘要请求，FlowOps 的派工联单可观察首次失败与重试，NewCrisp 的挂号明信片可体验断线暂存与重连签收。操作沿引线传到建筑，纸件展开期间小镇持续渲染。
- **走进 Studio。** 书屋借阅证与阅读任务笺保留两个项目的完整演示入口。开发手记支持从项目直达对应文章，暗房灯箱收录夜邮、运镜与昼夜实验。点击室内 ⑤ 可翻开五章立体绘本《不可见之境》。
- **触屏与资源加载。** 小米 Chrome 和 iPhone Safari 真机验证了明信片滑到底后收起，镜头留在 NewCrisp。小镇支持局域网 HTTP 预览。线上小镇与绘本资源统一取自 GitHub Pages，小镇模型和布局按内容版本缓存。

## 本地开发和构建

使用锁文件安装依赖。本轮实测 Node.js 24.22.3、npm 10.9.7、Vue 3.5.46、Vite 6.4.6、TypeScript 5.9.3、Three.js 0.180.0、Playwright 1.63.0。仓库已有 Pages 工作流使用 Node 22。

```sh
npm ci
npm run dev
```

开发服务器默认监听本机 5175。构建过程先做类型检查，再由 Vite 生成浏览器模块，并在构建机上用 Vue 服务端渲染各个公开页面。临时渲染器在结束时清理，部署目录只需普通静态文件。两种前缀各自生成一份可独立使用的产物。

```sh
npm run build
PORTAL_BASE=/portal/ PORTAL_OUT=dist-pages npm run build
```

根站点入口是 `dist/index.html`，Pages 项目站入口是 `dist-pages/index.html`。用 HTTP 预览生产包，可运行 `npm run preview`。复现带正确未知路由状态码、缓存头和两个前缀的 Nginx 预览见[托管测试说明](tests/hosting/README.md)。

## 页面和内容

| 地址 | 内容 |
| --- | --- |
| / | 云海小镇、邮票、五款软件、建造历程、全屏开发手记和实验室。常用锚点为 #world、#apps、#process、#blog 和 #lab。 |
| /projects/nexus/、/projects/flowops/、/projects/newcrisp/ | 真实工程功能、技术栈、相关章节、建筑与仓库。 |
| /systems/ | 三章可分享的文字导读、分支、可展开的步骤、实录及演示入口。 |
| /studio/ | 工作室、按项目列出的技术、学习问题与六个室内热点。 |
| /creative/ | Frostwick 独立渲染及工作室内收藏品特写。 |
| /explore/ | 真实三维漫游与静态地点目录。支持日光/夜色、三区、四栋建筑、工作室展开、环境/车辆动画与三章本地业务演示。 |

每个公开地址都有独立标题和实体 HTML。无 JS 时可以读首页、项目、章节、工作室及收藏页并使用普通链接。未知地址使用本次构建的 404.html。

个人介绍、仓库、技术栈与可选在线地址由 [projects.ts](src/config/projects.ts) 提供。仅填写真实 liveUrl 时显示在线入口。可选 NewCrisp 挂件沿用原开关，目前关闭。未提供的履历、学校、成绩、私有联系方式不出现在正式页面。[待补资料与发布时间点](reports/review-and-release.md)

## 三维入口与状态

- `/explore/?place=NX` 聚焦科技研究所。FO、NC、ST、hub 分别对应调度中心、通信邮局、个人工作室和中央双环。
- `/explore/?view=quay` 直达滨水公园。market、residential、plan、reverse、home 也可分享。
- `/explore/?place=ST&hotspot=Frostwick` 按展开、入室、特写的顺序到达收藏品。Computer、Coffee、Books、Board、Notes 可直达其他室内热点。
- `/explore/?chapter=chat&scenario=lost` 打开客服章节的回执丢失配置。api、ticket 分别选择 API 与工单章节。分支参数经白名单解析；播放与业务操作由访客启动。
- `?theme=night` 可指定本次氛围。手动主题用 localStorage 记忆，自由相机按资源版本写入 sessionStorage。恢复稳定的相机和室内观察状态时检查数值与视口方向，章节只恢复配置。
- 首页与独立探索页都会自动启动小镇。首页默认跟随小车，手机可以直接在画布上操控。
- 默认加载原版模型，可通过 `?model=meshopt` 选择压缩版。模型下载或解码失败时会尝试另一种格式。
- 手动休眠后，点击「继续播放」即可从当前位置恢复。离开页面时释放三维渲染资源。

运行时来自 Phase 8 源码快照，位于 [src/codeville](src/codeville/)。页面运行不依赖开发者机器上的历史工程。模型、布局及图片按内容版本发布，运行时 CSS 限定于 .cv-root。生产构建不开放诊断探针。

### 小镇与绘本的资源缓存

GitHub Pages 从项目站的 `town-<内容版本>/` 和 `book/` 目录加载资源。本地预览从构建的基础路径读取同一份文件。`PORTAL_SITE=cn` 构建也从 GitHub Pages 读取这两组资源。

小镇在页面内复用同一个三维场景。首次成功解析后，浏览器会将模型和布局写入 Cache Storage 的 `codeville-models`。刷新时优先读取与内容版本匹配的缓存，重新解析模型并绘制首帧。缓存缺失、损坏或不可用时会重新下载。

绘本在同一页面收起时休眠，再打开时复用已挂载的实例。翻章时会释放离开的章节和部分纹理。刷新后的模型复用取决于浏览器 HTTP 缓存。

## 复现回归

另行生成本机诊断产物。测试接口仅编入这一构建，浏览器还须使用 `?inspect`。在一个终端启动回环服务，测试在另一个终端依次执行。Chrome 录屏需要 Playwright 配套 FFmpeg。

```sh
PORTAL_INSPECT=1 PORTAL_OUT=dist-check npm run build
python3 -m http.server 4399 --bind 127.0.0.1 --directory dist-check
```

```sh
node tests/portal/integration.mjs
node tests/portal/loading-edges.mjs
node tests/portal/gestures.mjs
node tests/portal/entry.mjs
node tests/portal/loading.mjs
node tests/phase8/suite.mjs
```

[Phase 8 原回归适配说明](tests/phase8/README.md) · [托管及无 JS/WebGL 检查](tests/hosting/README.md) · [截图与录屏脚本](tests/media/capture.mjs)

## 发布边界

发布候选位于本地分支 `codex/codeville-portal-integration`。目标为 GitHub Pages 的 `/portal/` 项目站。工作流显式构建 `dist-pages`，指向 main 的 PR 只执行构建，合并至远端 main 后会自动发布。根路径包另用 `PORTAL_BASE=/ PORTAL_OUT=dist` 构建。[RC 验收总表](reports/release-candidate/README.md) · [发布与回退计划](reports/release-candidate/12-plan.md)
