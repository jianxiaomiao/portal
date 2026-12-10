export function bpAsset(name: string): string {
  return `${import.meta.env.BASE_URL}blueprint/${name}`
}

export const NAV_ACTS = [
  { id: 'act-overview', code: '01', label: '生态总览', short: '生态' },
  { id: 'act-nexus-api', code: '02', label: 'Nexus API', short: 'Nexus' },
  { id: 'act-newcrisp', code: '03', label: 'NewCrisp 通信', short: 'NewCrisp' },
  { id: 'act-flowops', code: '04', label: 'FlowOps 工单', short: 'FlowOps' },
  { id: 'act-topology', code: '05', label: '系统协作拓扑', short: '拓扑' },
  { id: 'act-proof', code: '06', label: '工程成果交付', short: '工程交付' },
] as const

export const PRODUCTS_SUMMARY = [
  {
    id: 'nexus',
    name: 'Nexus',
    role: '开发者 API 开放平台',
    summary: 'Web / Electron / Android 三端管理，应用共享配额、API 调试台、异步截图与 Webhook 可靠投递。',
    mobileOneLiner: '三端 API 开放平台 · 共享配额与异步截图',
    liveUrl: 'https://nexus.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/Nexus',
    mark: bpAsset('mark-nexus.webp'),
    windowImg: bpAsset('nx-app.webp'),
    accent: '#C9A16B',
    tag: '本轮实拍 · Applications',
  },
  {
    id: 'newcrisp',
    name: 'NewCrisp',
    role: '多租户实时在线客服系统',
    summary: '嵌入式 Widget 与坐席工作台，WebSocket 幂等发送、ACK、会话级 seq 与断线增量补拉。',
    mobileOneLiner: '嵌入式客服 Widget 与多租户坐席工作台',
    liveUrl: 'https://chat.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/newCrisp',
    mark: bpAsset('mark-newcrisp.webp'),
    windowImg: bpAsset('nc-hero.webp'),
    accent: '#39866D',
    tag: '本轮实拍 · 客服工作台',
  },
  {
    id: 'flowops',
    name: 'FlowOps',
    role: '多租户企业工单平台',
    summary: '工单状态机、RBAC 与数据范围、version 并发控制、SLA 与 Outbox/RabbitMQ 可靠接入。',
    mobileOneLiner: '企业工单状态机 · 并发控制与可靠投递',
    liveUrl: 'https://flowops.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/flowOps',
    mark: bpAsset('mark-flowops.webp'),
    windowImg: bpAsset('fo-hero.webp'),
    accent: '#527DA9',
    tag: 'ECS 历史实拍 · 工单中心',
  },
] as const

export interface ApiStage {
  id: string
  stepNo: string
  label: string
  headline: string
  method: 'POST' | 'GET'
  route: string
  shortRoute: string
  statusBadge: string
  statusKind: 'idle' | 'ok' | 'created' | 'running' | 'done'
  quotaUsed: number
  quotaLimit: number
  quotaNote: string
  attemptText: string
  taskStatus: string
  packetLabel: string
  direction: 'req' | 'res'
  screenshot: string
  showEvidenceThumb?: boolean
  requestLines: string[]
  responseLines: string[]
  techNote: string
}

export const NEXUS_API_STAGES: ApiStage[] = [
  {
    id: 'hash-ready',
    stepNo: '01 / 05',
    label: '准备同步调用',
    headline: '携带掩码 API Key，准备一次 SHA-256 摘要调用。',
    method: 'POST',
    route: '/v1/utils/hash',
    shortRoute: '/v1/utils/hash',
    statusBadge: 'READY',
    statusKind: 'idle',
    quotaUsed: 0,
    quotaLimit: 1000,
    quotaNote: '初始 30 天应用共享配额：0 / 1000',
    attemptText: '同步接口',
    taskStatus: 'AWAITING',
    packetLabel: 'POST /v1/utils/hash →',
    direction: 'req',
    screenshot: bpAsset('nx-hash-ready.webp'),
    requestLines: [
      'POST /v1/utils/hash HTTP/1.1',
      'Authorization: ApiKey <masked-key>',
      'Content-Type: application/json',
      '',
      '{ "algorithm": "SHA256",',
      '  "content": "小淼测试用例" }',
    ],
    responseLines: [
      '// 等待服务端响应…',
      '// API Key 仅临时使用，不落浏览器存储',
    ],
    techNote: '应用级配额在短事务中按统一锁序核验，避免多 Key 并发竞态。',
  },
  {
    id: 'hash-200',
    stepNo: '02 / 05',
    label: 'Hash 200 返回',
    headline: '一次同步请求返回 HTTP 200，消耗 1 次应用共享配额。',
    method: 'POST',
    route: '/v1/utils/hash',
    shortRoute: '/v1/utils/hash',
    statusBadge: '200 OK · 16 ms',
    statusKind: 'ok',
    quotaUsed: 1,
    quotaLimit: 1000,
    quotaNote: '已用配额 0 → 1 / 1000（剩余 999）',
    attemptText: '16 ms 完成',
    taskStatus: '200 OK',
    packetLabel: '← 200 OK · SHA256',
    direction: 'res',
    screenshot: bpAsset('nx-hash-resp.webp'),
    requestLines: [
      'POST /v1/utils/hash HTTP/1.1',
      'Authorization: ApiKey <masked-key>',
      '',
      '{ "algorithm": "SHA256",',
      '  "content": "小淼测试用例" }',
    ],
    responseLines: [
      'HTTP/1.1 200 OK  (16 ms)',
      '{ "code": "SUCCESS",',
      '  "data": {',
      '    "hashContent": "46295926…a2c528906cfd3"',
      '  } }',
    ],
    techNote: '同应用下全部 API Key 共享配额；用量事件写入与主响应解耦。',
  },
  {
    id: 'async-submit',
    stepNo: '03 / 05',
    label: '异步截图 201',
    headline: '异步截图创建成功（HTTP 201），签发任务 ID 并再扣 1 次配额。',
    method: 'POST',
    route: '/v1/web/screenshot-jobs',
    shortRoute: '/v1/web/screenshot-jobs',
    statusBadge: '201 CREATED',
    statusKind: 'created',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '已用配额 1 → 2 / 1000（剩余 998）',
    attemptText: '0 / 2 次尝试',
    taskStatus: 'QUEUED',
    packetLabel: '← 201 · jobId 33d8c166…',
    direction: 'res',
    screenshot: bpAsset('nx-async-queued.webp'),
    requestLines: [
      'POST /v1/web/screenshot-jobs HTTP/1.1',
      'Authorization: ApiKey <masked-key>',
      'Idempotency-Key: <client-key>',
      '',
      '{ "url": "https://blog.csdn.net/…/115696…",',
      '  … } // PNG，1280 × 720',
    ],
    responseLines: [
      'HTTP/1.1 201 Created',
      'Location: /v1/web/screenshot-jobs/33d8c166…f22d',
      '{ "jobId": "33d8c166-2aa2-475a-8b96-7dbf1461f22d",',
      '  "status": "QUEUED", "attemptCount": 0 }',
    ],
    techNote: 'Idempotency-Key 绑定当次提交，网络超时可安全恢复原任务不重复扣额。',
  },
  {
    id: 'async-running',
    stepNo: '04 / 05',
    label: '轮询 RUNNING',
    headline: '串行轮询只查询任务状态（RUNNING），不再次消耗配额。',
    method: 'GET',
    route: '/v1/web/screenshot-jobs/33d8c166-2aa2-475a-8b96-7dbf1461f22d',
    shortRoute: '/v1/web/screenshot-jobs/33d8c166…f22d',
    statusBadge: '200 · RUNNING',
    statusKind: 'running',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '查询任务不扣额 → 配额稳定维持 2 / 1000',
    attemptText: '1 / 2 次尝试',
    taskStatus: 'RUNNING',
    packetLabel: '← 200 · RUNNING',
    direction: 'res',
    screenshot: bpAsset('nx-async-running.webp'),
    requestLines: [
      'GET /v1/web/screenshot-jobs/33d8c166…f22d',
      'Authorization: ApiKey <masked-key>',
      '',
      '// Web 串行轮询：上轮返回后再排下轮',
      '// 离页停止客户端轮询，服务端任务继续',
    ],
    responseLines: [
      'HTTP/1.1 200 OK',
      '{ "jobId": "33d8c166-…-7dbf1461f22d",',
      '  "status": "RUNNING",',
      '  "attemptCount": 1, "failureCode": null }',
    ],
    techNote: '准入层限制在途排队与运行峰值，超出队列容量快速返回 503 背压保护。',
  },
  {
    id: 'async-result',
    stepNo: '05 / 05',
    label: '完成与部分 PNG',
    headline: '任务终态 SUCCEEDED，下载 image/png（部分截图），配额仍为 2。',
    method: 'GET',
    route: '/v1/web/screenshot-jobs/33d8c166-2aa2-475a-8b96-7dbf1461f22d/result',
    shortRoute: '/v1/web/screenshot-jobs/33d8c166…f22d/result',
    statusBadge: '200 · image/png',
    statusKind: 'done',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '下载结果不额外扣额 → 最终配额保持 2 / 1000',
    attemptText: '1 / 2 · SUCCEEDED',
    taskStatus: 'SUCCEEDED',
    packetLabel: '← 200 image/png (103.5 KB)',
    direction: 'res',
    screenshot: bpAsset('nx-async-result.webp'),
    showEvidenceThumb: true,
    requestLines: [
      'GET /v1/web/screenshot-jobs/33d8c166…f22d/result',
      'Authorization: ApiKey <masked-key>',
      '',
      '// 适用 Webhook 配置时，终态与事件同事务提交',
    ],
    responseLines: [
      'HTTP/1.1 200 OK',
      'Content-Type: image/png  (103.5 KB · 1280×720)',
      '// 实测标注为部分截图（59 处外链资源超时略过）',
    ],
    techNote: '启用适用 Webhook 时，终态与事件同事务提交。有限重试复用事件 ID，接收端按事件去重。',
  },
]

export interface ChatStage {
  id: string
  index: number
  label: string
  title: string
  caption: string
  visitorImg: string
  agentImg: string
  packet: {
    active: boolean
    direction: 'v2a' | 'a2v' | 'none'
    badge: string
    seq?: number
    clientMsgAlias?: string
    text: string
    kind: 'bubble' | 'event' | 'delivered'
  }
  ackBranch: { visible: boolean; target: 'visitor' | 'agent'; text: string }
  pushBranch: { visible: boolean; target: 'agent' | 'visitor'; text: string }
  readWatermark: { visible: boolean; text: string }
  isFinalRest?: boolean
  highlight: 'widget' | 'bus' | 'agent' | 'read'
}

export const NEWCRISP_STAGES: ChatStage[] = [
  {
    id: 'open',
    index: 1,
    label: '01 · 展开 Widget',
    title: '访客在第三方站点展开嵌入式客服窗口',
    caption: '单行 script 注入 Shadow DOM 样式隔离外壳，内嵌 iframe 承载独立聊天应用。',
    visitorImg: bpAsset('nc-widget-open.webp'),
    agentImg: bpAsset('nc-agent-ready.webp'),
    packet: { active: false, direction: 'none', badge: '', text: '', kind: 'event' },
    ackBranch: { visible: false, target: 'visitor', text: '' },
    pushBranch: { visible: false, target: 'agent', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'typing',
    index: 2,
    label: '02 · 访客输入',
    title: '承接上一幕截图结果，访客键入真实咨询',
    caption: '「截图任务已完成，我在哪里下载 PNG?」— 客户端预生成幂等键 clientMessageId。',
    visitorImg: bpAsset('nc-widget-typing.webp'),
    agentImg: bpAsset('nc-agent-ready.webp'),
    packet: {
      active: true,
      direction: 'v2a',
      badge: '气泡待发 · cm-v01-9f3a',
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'bubble',
    },
    ackBranch: { visible: false, target: 'visitor', text: '' },
    pushBranch: { visible: false, target: 'agent', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'optimistic-send',
    index: 3,
    label: '03 · 乐观发送',
    title: '聊天气泡抽离为 WebSocket 事件帧上行',
    caption: '访客侧先乐观渲染消息，同时经 WSS 发送 conversation.start 携带 clientMessageId。',
    visitorImg: bpAsset('nc-widget-sent.webp'),
    agentImg: bpAsset('nc-agent-ready.webp'),
    packet: {
      active: true,
      direction: 'v2a',
      badge: 'conversation.start',
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'event',
    },
    ackBranch: { visible: false, target: 'visitor', text: '' },
    pushBranch: { visible: false, target: 'agent', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'persist-ack',
    index: 4,
    label: '04 · 落库分叉',
    title: '服务端持会话锁分配 seq: 1，并行分叉回发 ACK 与推送坐席',
    caption: '发送 ACK 与对端推送为两条独立短分支，不假定固定先后顺序。',
    visitorImg: bpAsset('nc-widget-sent.webp'),
    agentImg: bpAsset('nc-agent-ready.webp'),
    packet: {
      active: true,
      direction: 'v2a',
      badge: 'message.created · seq: 1',
      seq: 1,
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'event',
    },
    ackBranch: { visible: true, target: 'visitor', text: '← message.ack (seq: 1)' },
    pushBranch: { visible: true, target: 'agent', text: 'message.created (seq: 1) →' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'agent-receive',
    index: 5,
    label: '05 · 坐席收到',
    title: '右侧客服工作台实时还原同一条访客消息（seq: 1）',
    caption: '小淼测试工作室坐席 B 即时看到相同正文，无需刷新页面。',
    visitorImg: bpAsset('nc-widget-sent.webp'),
    agentImg: bpAsset('nc-agent-recv.webp'),
    packet: {
      active: true,
      direction: 'v2a',
      badge: 'DELIVERED · seq: 1',
      seq: 1,
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'delivered',
    },
    ackBranch: { visible: true, target: 'visitor', text: '← message.ack (seq: 1)' },
    pushBranch: { visible: true, target: 'agent', text: '已送达坐席工作台' },
    readWatermark: { visible: false, text: '' },
    highlight: 'agent',
  },
  {
    id: 'agent-reply',
    index: 6,
    label: '06 · 坐席回复',
    title: '坐席发送回复，服务端分配 seq: 2 并分叉 ACK 与推送',
    caption: '「打开任务详情，点击下载 PNG 即可。」经 message.send 持久化，会话内 seq 递增至 2。',
    visitorImg: bpAsset('nc-widget-sent.webp'),
    agentImg: bpAsset('nc-agent-replied.webp'),
    packet: {
      active: true,
      direction: 'a2v',
      badge: 'message.created · seq: 2',
      seq: 2,
      clientMsgAlias: 'cm-a02-4c8d',
      text: '打开任务详情，点击下载 PNG 即可。',
      kind: 'event',
    },
    ackBranch: { visible: true, target: 'agent', text: 'message.ack (seq: 2) →' },
    pushBranch: { visible: true, target: 'visitor', text: '← message.created (seq: 2)' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'visitor-receive',
    index: 7,
    label: '07 · 访客收到',
    title: '坐席回复准确落入左侧访客 Widget 对话流',
    caption: '双端消息按会话级 seq 1、2 严格保序，重连时亦按已知最大 seq 增量补拉。',
    visitorImg: bpAsset('nc-widget-recv.webp'),
    agentImg: bpAsset('nc-agent-replied.webp'),
    packet: {
      active: true,
      direction: 'a2v',
      badge: 'DELIVERED · seq: 2',
      seq: 2,
      clientMsgAlias: 'cm-a02-4c8d',
      text: '打开任务详情，点击下载 PNG 即可。',
      kind: 'delivered',
    },
    ackBranch: { visible: true, target: 'agent', text: 'message.ack (seq: 2) →' },
    pushBranch: { visible: true, target: 'visitor', text: '已送达访客 Widget' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'read-sync',
    index: 8,
    label: '08 · 完整会话与已读',
    title: '通信收束为完整真实对话，已读水位独立同步',
    caption: '中间线路退居次位：两端真实气泡清晰可读，「已读」独立于发送 ACK 标记阅读水位。',
    visitorImg: bpAsset('nc-widget-recv.webp'),
    agentImg: bpAsset('nc-agent-read.webp'),
    packet: { active: false, direction: 'none', badge: '', text: '', kind: 'delivered' },
    ackBranch: { visible: false, target: 'agent', text: '' },
    pushBranch: { visible: false, target: 'visitor', text: '' },
    readWatermark: { visible: true, text: '已读水位同步 · readSeq = 2' },
    isFinalRest: true,
    highlight: 'read',
  },
]

export interface FlowOpsStage {
  id: string
  index: number
  status: string
  zh: string
  version: number
  assignee: string
  availableAction: string
  transition: string
  timestamp: string
  headline: string
  mechanismLabel: string
  mechanismText: string
  historyCount: number
  drawerImg: string
  isKeyMobile?: boolean
}

export const FLOWOPS_LIFECYCLE: FlowOpsStage[] = [
  {
    id: 'open',
    index: 0,
    status: 'OPEN',
    zh: '待分派',
    version: 0,
    assignee: '未分派',
    availableAction: '分派 / 添加评论',
    transition: 'NONE → OPEN · CREATE',
    timestamp: '2026-12-09 19:34:59',
    headline: '创建工单，初始化 version 0 并进入待分派池。',
    mechanismLabel: '工单初始化',
    mechanismText: '写入工单主记录与首条 CREATE 审计事件，此时尚未绑定部门处理人。',
    historyCount: 1,
    drawerImg: bpAsset('fo-s0-open.webp'),
    isKeyMobile: true,
  },
  {
    id: 'assigned',
    index: 1,
    status: 'ASSIGNED',
    zh: '待接单',
    version: 1,
    assignee: '处理人 2',
    availableAction: '分派 / 添加评论',
    transition: 'OPEN → ASSIGNED · ASSIGN',
    timestamp: '2026-12-09 19:35:02',
    headline: '分派至技术支持组处理人 2，版本推进至 v1。',
    mechanismLabel: '部门与数据范围',
    mechanismText: '按租户与部门数据范围校验目标处理人归属，仅授权成员可见该工单。',
    historyCount: 2,
    drawerImg: bpAsset('fo-s1-assigned.webp'),
  },
  {
    id: 'accepted',
    index: 2,
    status: 'ACCEPTED',
    zh: '已接单',
    version: 2,
    assignee: '处理人 2',
    availableAction: '开始处理',
    transition: 'ASSIGNED → ACCEPTED · ACCEPT',
    timestamp: '2026-12-09 19:35:03',
    headline: '处理人确认接单，携带期望版本原子推进至 v2。',
    mechanismLabel: 'version 条件更新',
    mechanismText: 'SQL 条件更新校验 version = 1 → 2，阻断并发抢单与过期状态覆盖。',
    historyCount: 3,
    drawerImg: bpAsset('fo-s2-accepted.webp'),
  },
  {
    id: 'processing',
    index: 3,
    status: 'PROCESSING',
    zh: '处理中',
    version: 3,
    assignee: '处理人 2',
    availableAction: '提交方案',
    transition: 'ACCEPTED → PROCESSING · START_PROCESS',
    timestamp: '2026-12-09 19:35:04',
    headline: '开始核查 PNG 与业务记录一致性，状态切入处理中（v3）。',
    mechanismLabel: '后端状态机约束',
    mechanismText: '仅允许 ACCEPTED → PROCESSING 合法跃迁，非法跳跃操作由状态机直接拦截。',
    historyCount: 4,
    drawerImg: bpAsset('fo-s3-processing.webp'),
    isKeyMobile: true,
  },
  {
    id: 'pending',
    index: 4,
    status: 'PENDING_CONFIRMATION',
    zh: '待确认',
    version: 4,
    assignee: '处理人 2',
    availableAction: '确认解决 / 驳回方案',
    transition: 'PROCESSING → PENDING_CONFIRMATION · SUBMIT_RESOLUTION',
    timestamp: '2026-12-09 19:35:06',
    headline: '回写解决方案文本，等待发起人确认或驳回（v4）。',
    mechanismLabel: '业务流转边界',
    mechanismText: '提交方案后操作权移交发起人，支持「确认解决」或「驳回方案」退回重处理。',
    historyCount: 5,
    drawerImg: bpAsset('fo-s4-pending.webp'),
  },
  {
    id: 'resolved',
    index: 5,
    status: 'RESOLVED',
    zh: '已解决',
    version: 5,
    assignee: '处理人 2',
    availableAction: '关闭工单',
    transition: 'PENDING_CONFIRMATION → RESOLVED · CONFIRM',
    timestamp: '2026-12-09 19:35:07',
    headline: '发起人验收确认通过，工单进入已解决（v5）。',
    mechanismLabel: 'SLA 与确认闭环',
    mechanismText: '记录「已确认结果正常，验收通过」，满足 SLA 解决时效考核口径。',
    historyCount: 6,
    drawerImg: bpAsset('fo-s5-resolved.webp'),
  },
  {
    id: 'closed',
    index: 6,
    status: 'CLOSED',
    zh: '已关闭',
    version: 6,
    assignee: '处理人 2',
    availableAction: '终态归档（仅可评论）',
    transition: 'RESOLVED → CLOSED · CLOSE',
    timestamp: '2026-12-09 19:35:08',
    headline: '工单正式关闭（v6），完整七态流转历史归档留痕。',
    mechanismLabel: '完整审计闭环',
    mechanismText: '创建与六次状态更新（v0 → v6）全部可追溯，准备汇入跨系统协作拓扑。',
    historyCount: 7,
    drawerImg: bpAsset('fo-s6-closed.webp'),
    isKeyMobile: true,
  },
]
