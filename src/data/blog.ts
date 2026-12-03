import type { ProjectId } from '../config/projects'

export interface BlogPost {
  slug: string
  title: string
  date: string
  readTime: string
  tag: '动效与视觉' | 'AI Agent' | '系统设计' | '三维与渲染'
  accent: string
  summary: string
  linkedDemo?: ProjectId
  sections: {
    heading: string
    body: string
    callout?: string
  }[]
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'webtsglxt-weather-glass-ui',
    title: '从 WebTsglxt 说起：我为什么执着于「会呼吸的动态天气 UI」',
    date: '2026-11-28',
    readTime: '5 min',
    tag: '动效与视觉',
    accent: '#5b5bf7',
    summary:
      '最初写书屋项目时，我只想着前端一定要好看、交互一定要丰富——于是把晴天、雨丝、夜色和雷暴的紫光都写进了毛玻璃 CSS 变量里。',
    linkedDemo: 'webtsglxt',
    sections: [
      {
        heading: '把天气状态映射到玻璃材质',
        body: '普通暗黑模式只是黑白反转，但在书屋里我希望「下雨时的冷湿感」和「雷暴时的闪电紫边」能直接作用在阅读面板上。通过把 --glass-bg、--glass-border 与 --glass-shadow 绑定到 6 个天气 class，整个界面的光影会随天气呼吸。',
        callout: '技巧：白天雨天降低玻璃不透明度到 0.55，让背景雨丝透出层次；雷暴模式给边框加 0.2 透明度的紫色微光，对比度立刻出来。',
      },
      {
        heading: '知识图谱与漂流瓶的情绪价值',
        body: '阅读本身容易孤单，所以我在正文旁边放了 AntV X6 知识图谱和漂流瓶。读到共鸣句子时，点开图谱能看到概念脉络，捞起漂流瓶能看到别的读者留下的批注。',
      },
    ],
  },
  {
    slug: 'readfree-liquid-glass-and-agent',
    title: '给桌面阅读器加上「液态玻璃」与六阶段 AI Agent 状态机',
    date: '2026-11-22',
    readTime: '7 min',
    tag: 'AI Agent',
    accent: '#ff5c35',
    summary:
      '拆解 ReadFree (Read) 如何在 Electron 33 三栏悬浮布局中实现苹果级液态玻璃材质，并用六阶段状态机串起 Milvus 与 MCP 工具链。',
    linkedDemo: 'readfree',
    sections: [
      {
        heading: '苹果级液态玻璃的 3 个 CSS 细节',
        body: '真正的液态玻璃不是单纯 blur，而是「底层高饱和色块 + 30px 高斯模糊与 190% 饱和度拉升 + 顶部 1px 高光切割线 inset 0 1px 0」。三栏各自拥有 20px 圆角与 16px 呼吸留白，窗口立刻有了悬浮雕塑感。',
        callout: '翻到「阅读任务笺」，选「整理引用线索」，就能看到一段原文如何变成摘录清单。笺底的「打开完整演示 ↗」通往 ReadFree 的阅读工作台。',
      },
      {
        heading: '为什么把 Agent 拆成六阶段可视化？',
        body: '让大模型黑盒思考 10 秒会让用户焦虑。把解析、切块、Milvus 检索、MCP 工具调用、推理与引用输出拆成 6 个可见阶段，再配合桌面宠物的实时播报，等待过程反而成了最有趣的部分。',
      },
    ],
  },
  {
    slug: 'codeville-cloud-sea-and-shedding',
    title: '在浏览器里造一片会呼吸的云海：Codeville 3D 场景与掉帧自救',
    date: '2026-11-18',
    readTime: '6 min',
    tag: '三维与渲染',
    accent: '#10b981',
    summary:
      '如何在 Three.js 正交相机下做出柔和的云海边界、透明河道与周边街区，并通过动态降级（shedScenery）稳住帧率。',
    sections: [
      {
        heading: '把正交相机远裁剪面拉到 3400',
        body: '加入云海与周边街区后，原本 250 的 far 裁剪面会直接切掉远景云层。把远裁剪面扩展到 3400、放宽俯仰角和最小缩放比例后，整个微缩岛屿终于有了漂浮在云端之上的纵深感。',
      },
      {
        heading: '掉帧自动降级保护',
        body: '不是每个访客都有独显。我在主循环里监控 slowFrames 与 slowSeconds，一旦连续卡顿就触发 shedScenery 自动精简外围云海装饰，保证核心建筑和交互依然顺滑。',
      },
    ],
  },
  {
    slug: 'flowops-outbox-and-newcrisp-sync',
    title: '从 Outbox 重试到 WebSocket 断线补拉：把后端可靠性做成看得见的动效',
    date: '2026-11-10',
    readTime: '6 min',
    tag: '系统设计',
    accent: '#f59e0b',
    summary:
      '后端架构往往藏在黑盒日志里。这篇文章记录我如何把 FlowOps 的 Outbox 投递与 NewCrisp 的断线 seq 补拉变成可点击的交互沙盒。',
    linkedDemo: 'flowops',
    sections: [
      {
        heading: '为什么简历写十句不如让人点一次「模拟 ACK 丢失」？',
        body: '写“基于 Transactional Outbox 实现最终一致性”很抽象，但只要在页面上放一个开关，让访客亲手触发一次 ACK 丢失、看着消息变红又自动重发变绿，3 秒钟就彻底明白了。',
      },
    ],
  },
]
