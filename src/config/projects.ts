export type ProjectId = 'nexus' | 'flowops' | 'newcrisp' | 'webtsglxt' | 'readfree'

export interface ProjectItem {
  id: ProjectId
  name: string
  badge: string
  subtitle: string
  tagline: string
  styleNote: string
  windowUrl: string
  windowType: 'browser' | 'macos'
  liveUrl: string
  liveLabel: string
  repoUrl: string
  highlights: string[]
  stack: string[]
  accent: 'teal' | 'emerald' | 'forest' | 'indigo' | 'orange'
  chipColor: string
}

export const DOMESTIC_SITE_NAME = '个人学习记录'

export const SITE_PROFILE = {
  brand: '简小淼',
  brandEn: 'Playful Garden',
  roleBadge: '创造者 · 全栈开发 · 交互控',
  headline: '用代码搭建一座好玩的小世界。',
  intro:
    '这里是我的 github.io 数字游乐场与个人博客。区别于求职主页，这里收录了 5 个开源软件的免登录原风格试玩窗口、Codeville 3D 微缩小镇、开发手记，以及各种奇思妙想的交互实验。',
  githubPages: 'https://jianxiaomiao.github.io/portal/',
  githubProfile: 'https://github.com/jianxiaomiao',
  careerSite: 'https://myxiaomiao.com',
  coreStack: [
    'Vue 3.5',
    'TypeScript',
    'Three.js',
    'Electron 33',
    'Java 21',
    'Spring Boot',
    'WebSocket',
    'RabbitMQ',
    'Redis',
    'Milvus & MCP',
    'AntV X6',
  ],
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'nexus',
    name: 'Nexus',
    badge: 'API 控制台',
    subtitle: 'Developer API Platform',
    tagline:
      '模块化单体开发者 API 平台，集中管理应用凭证、API Key、配额限速、用量统计、异步网页截图与 Webhook 回调。',
    styleNote: '暖纸 #faf9f4 × 深青 #247b70 × 琥珀金 #e7bd58',
    windowUrl: 'nexus.myxiaomiao.com/console',
    windowType: 'browser',
    liveUrl: 'https://nexus.myxiaomiao.com/',
    liveLabel: '打开线上项目',
    repoUrl: 'https://github.com/jianxiaomiao/Nexus',
    highlights: [
      'JWT + Refresh 令牌轮换与管理/机器双身份边界',
      '开放 API：UUID、文本摘要、网页正文提取与异步截图',
      'Application 级配额限速、Key 用量统计与 Webhook 重试',
    ],
    stack: ['Java 21', 'Spring Boot 4', 'Vue 3', 'Three.js', 'Electron'],
    accent: 'teal',
    chipColor: '#247b70',
  },
  {
    id: 'flowops',
    name: 'FlowOps',
    badge: '毛玻璃工单台',
    subtitle: '多租户工单与知识协作平台',
    tagline:
      '融合植物系毛玻璃 UI、SLA 原子超时扫描、Transactional Outbox 异步可靠投递与 Milvus 相似知识召回。',
    styleNote: '薄荷雾 #eef5ef × 鼠尾草毛玻璃 × 翡翠绿 #4e9b78',
    windowUrl: 'flowops.myxiaomiao.com/workspace',
    windowType: 'browser',
    liveUrl: 'https://flowops.myxiaomiao.com/',
    liveLabel: '打开线上项目',
    repoUrl: 'https://github.com/jianxiaomiao/flowOps',
    highlights: [
      '工单创建、部门分派、确认/驳回与全链路审计闭环',
      'Transactional Outbox + RabbitMQ 死信重试与幂等消费',
      'Spring AI + Ollama + Milvus 双重租户隔离知识推荐',
    ],
    stack: ['Spring Boot 3.5', 'RabbitMQ', 'Redis', 'Milvus', 'Vue 3'],
    accent: 'emerald',
    chipColor: '#4e9b78',
  },
  {
    id: 'newcrisp',
    name: 'NewCrisp',
    badge: '实时客服台',
    subtitle: '轻量级多租户 Web 在线客服',
    tagline:
      '一行 script 挂载 Shadow DOM 悬浮窗，支持 WebSocket 双向实时对话、已读回执、内部协作备注与断线增量补拉。',
    styleNote: '森系画布 #f4f6ef × 森林绿 #276b58 × 便签黄 #fefce8',
    windowUrl: 'chat.myxiaomiao.com/inbox',
    windowType: 'browser',
    liveUrl: 'https://chat.myxiaomiao.com/',
    liveLabel: '打开线上项目',
    repoUrl: 'https://github.com/jianxiaomiao/newCrisp',
    highlights: [
      'Shadow DOM 一行脚本嵌入 + 访客/坐席双端实时联动',
      'WebSocket 乐观发送、已读双勾回执与断线 seq 补拉',
      '团队内部黄色备注、/ 快捷回复、标签与 CSAT 看板',
    ],
    stack: ['Spring Boot 4', 'WebSocket', 'Vue 3', 'Shadow DOM', 'MySQL'],
    accent: 'forest',
    chipColor: '#276b58',
  },
  {
    id: 'webtsglxt',
    name: 'WebTsglxt',
    badge: '动态天气书屋',
    subtitle: '沉浸式图书阅读与交流书屋',
    tagline:
      '最初因“前端一定要好看、交互一定要丰富”而生的全栈书屋：6 态动态天气玻璃 UI、AI 伴读、知识图谱、实时共读与漂流瓶。',
    styleNote: '晴/多云/雨/夜/夜雨/雷暴 6 态动态毛玻璃联动',
    windowUrl: 'bookhouse.local/reader',
    windowType: 'browser',
    liveUrl: '',
    liveLabel: 'GitHub 源码',
    repoUrl: 'https://github.com/jianxiaomiao/WebTsglxt',
    highlights: [
      '6 种动态天气主题与毛玻璃光影实时联动（晴、雨、夜、雷暴）',
      '沉浸式阅读器 + AntV X6 书籍概念知识图谱联动',
      'WebSocket 实时共读室、有声书与社交漂流瓶',
    ],
    stack: ['Vue 3', 'Element Plus', 'AntV X6', 'WebSocket', 'SSE', 'Java'],
    accent: 'indigo',
    chipColor: '#5b5bf7',
  },
  {
    id: 'readfree',
    name: 'ReadFree',
    badge: '液态玻璃桌面端',
    subtitle: '智能桌面文档阅读器 & 自主 Agent 平台',
    tagline:
      'Electron 33 + Vue 3.5 三栏悬浮液态玻璃桌面端，内置六阶段 Agent 状态机、MCP 工具生态、Milvus 知识库与桌面宠物。',
    styleNote: 'macOS 三栏悬浮 × 苹果级液态玻璃 blur(30px) saturate(190%)',
    windowUrl: 'ReadFree v1.1.0 — AI Workspace',
    windowType: 'macos',
    liveUrl: '',
    liveLabel: 'GitHub 源码',
    repoUrl: 'https://github.com/jianxiaomiao/Read',
    highlights: [
      '不透明 / 磨砂玻璃 / 液态玻璃三态视觉材质实时切换',
      '六阶段 Agent 状态机 + MCP 工具调用 + Milvus 向量召回',
      '兼容 Ollama / DeepSeek / 豆包，内置桌面宠物与定时调度',
    ],
    stack: ['Electron 33', 'Vue 3.5', 'MCP', 'Milvus', 'Ollama', 'Node.js'],
    accent: 'orange',
    chipColor: '#ff5c35',
  },
]

export const NEWCRISP_WIDGET = {
  enabled: false,
  origin: '',
  siteId: '',
}
