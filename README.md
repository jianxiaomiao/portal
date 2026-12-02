# 简小淼 Studio · Codeville Portal

个人博客与交互作品展馆。首页从 Codeville 云海小镇出发，可以跟随小车漫游、试玩五款软件，也可以在全屏文件夹中直接阅读开发手记。[访问 GitHub Pages](https://jianxiaomiao.github.io/portal/)

## 本次更新

- **实验室暗房**。实验室改为全宽暗色舞台，切换霜镇夜邮、Jitter 运镜与昼夜帧驱动时，聚光跟随当前作品。明信片新增已收集场景计数。
- **页面衔接与入口**。手记区域衔接实验室，页脚统一暗色风格。小镇工作室电脑和 Nexus 短链示例使用 GitHub Pages 地址。

- **小镇入场**。首页自动加载高清模型，滚动数字跟随加载进度，到达 100 后停留一秒，再向上揭开首页。休眠会保留已加载的模型。页面滚动、切到后台或小镇离开视口时暂停绘制，最后一次滚动结束三秒后按可见状态恢复。
- **天空与展馆**。海鸥、云层和海岛组成首页景深，滚动经过邮票时文字逐步填满，进入试玩展馆时天空背景再次出现。五款软件共用一个窗口，默认打开 Nexus，顶栏切换项目，鼠标停留一秒可看项目介绍。
- **开发手记**。四个彩色文件夹随滚动叠放，文章正文、章节和提示直接铺在纸面上。手机长文随页面自然延展，标题右侧可直达关联软件或小镇。
- **实验室**。小镇风景明信片可随机换景、盖邮戳，还可以重播镜头动效、拖动滑块观察关键帧和体验点赞反馈。

发布候选 V1 的真机结果、建议提交清单与回退包校验见[Phase 10 发布候选验收总表](reports/release-candidate/README.md)。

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

### 小镇模型缓存与分流

国内站和 Pages 都优先从浏览器 Cache API 的 `codeville-models` 读取匹配构建版本的模型和布局。首次成功解析后写入缓存。命中时跳过模型下载和地域查询，模型解析与首帧绘制仍然需要时间。缓存不可用或内容损坏时从网络加载。

Pages 默认查询 `https://myxiaomiao.com/codeville-region`。该接口按访问 IP 的网络分配地返回 `CN` 或 `OTHER`。只有确认 `CN` 才从 ECS 下载。地域查询失败或超时、ECS 文件不可用时回退到 Pages。GitHub 仓库变量 `TOWN_MIRROR` 可覆盖镜像地址，本地构建可设置 `VITE_TOWN_MIRROR`。在 ECS 构建国内站时使用 `PORTAL_SITE=cn`，模型直接走同源。

ECS 保留构建产物的 `town-<版本>/` 路径。确认 `Town.glb`、`Town.meshopt.glb` 和 `layout.json` 都已上线，再更新 Pages。模型静态文件和地域接口都需要允许来自 `https://jianxiaomiao.github.io` 的跨域读取。成功的模型响应可保留 `Cache-Control: public, max-age=31536000, immutable`。

将 [APNIC 分配数据](https://www.apnic.net/manage-ip/manage-resources/address-status/by-rir/)的 `delegated-apnic-extended-latest` 下载后，用 `python3 scripts/codeville-cn.py < delegated-apnic-extended-latest > codeville-cn.cidr` 生成网段文件。定期更新这份文件。Nginx 的 `http` 作用域加载网段，现有 HTTPS 虚拟主机增加地域接口。

```nginx
# http
geo $codeville_region {
    default OTHER;
    include /etc/nginx/codeville-cn.cidr;
}

# myxiaomiao.com HTTPS server
location = /codeville-region {
    add_header Access-Control-Allow-Origin https://jianxiaomiao.github.io always;
    add_header Cache-Control no-store always;
    default_type text/plain;
    return 200 "$codeville_region";
}
```

在 Nginx 现有模型静态路由里给这三个公开文件加 CORS 响应头，并保留原缓存头。上线前用 `nginx -t` 校验配置。带 `Origin: https://jianxiaomiao.github.io` 请求地域接口及模型文件时，两者都应返回该来源的 CORS 响应头。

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
