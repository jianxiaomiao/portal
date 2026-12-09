export function bpAsset(name: string): string {
  return `${import.meta.env.BASE_URL}blueprint/${name}`
}

export const NAV_ACTS = [
  { id: 'act-overview', code: '01', label: '生态总览', short: '生态' },
  { id: 'act-nexus-api', code: '02', label: 'Nexus API', short: 'Nexus' },
  { id: 'act-newcrisp', code: '03', label: 'NewCrisp 通信', short: 'NewCrisp' },
  { id: 'act-flowops', code: '04', label: 'FlowOps 工单', short: 'FlowOps' },
  { id: 'act-topology', code: '05', label: '系统协作拓扑', short: '拓扑' },
  { id: 'act-proof', code: '06', label: '工程成果交付', short: '交付' },
] as const

export const PRODUCTS_SUMMARY = [
  {
    id: 'nexus',
    name: 'Nexus',
    role: '开发者 API 开放平台',
    summary: 'Web / Electron / Android 三端管理，共享配额限速、调试台、异步截图与 Webhook 可靠投递。',
    liveUrl: 'https://nexus.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/Nexus',
    mark: bpAsset('mark-nexus.png'),
    windowImg: bpAsset('nx-app.png'),
    accent: '#C9A16B',
    tag: '本轮实拍 · Applications',
  },
  {
    id: 'newcrisp',
    name: 'NewCrisp',
    role: '多租户实时在线客服系统',
    summary: '第三方站点嵌入式 Widget 与坐席工作台，WebSocket 幂等发送、ACK、会话级 seq 与断线补拉。',
    liveUrl: 'https://chat.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/newCrisp',
    mark: bpAsset('mark-newcrisp.png'),
    windowImg: bpAsset('nc-hero.png'),
    accent: '#39866D',
    tag: '本轮实拍 · 客服工作台',
  },
  {
    id: 'flowops',
    name: 'FlowOps',
    role: '多租户企业工单平台',
    summary: '七态工单状态机、RBAC 与数据范围、version 乐观锁并发控制、SLA 与 Outbox/RabbitMQ。',
    liveUrl: 'https://flowops.myxiaomiao.com/',
    repoUrl: 'https://github.com/jianxiaomiao/flowOps',
    mark: bpAsset('mark-flowops.png'),
    windowImg: bpAsset('fo-hero.png'),
    accent: '#527DA9',
    tag: '矩阵历史实拍 · 工单中心',
  },
] as const

export interface ApiStage {
  id: string
  stepNo: string
  label: string
  title: string
  method: 'POST' | 'GET'
  route: string
  statusBadge: string
  statusKind: 'idle' | 'ok' | 'created' | 'running' | 'done'
  quotaUsed: number
  quotaLimit: number
  quotaNote: string
  attemptText: string
  taskStatus: string
  packetLabel: string
  screenshot: string
  showEvidenceThumb?: boolean
  requestLines: string[]
  responseLines: string[]
  mechanism: string
}

export const NEXUS_API_STAGES: ApiStage[] = [
  {
    id: 'hash-ready',
    stepNo: '01 / 05',
    label: '准备同步调用',
    title: '携带临时掩码 API Key，构建 SHA-256 请求',
    method: 'POST',
    route: '/v1/utils/hash',
    statusBadge: 'READY',
    statusKind: 'idle',
    quotaUsed: 0,
    quotaLimit: 1000,
    quotaNote: '初始 30 天应用共享配额：已用 0 / 1000（剩余 1000）',
    attemptText: '同步接口',
    taskStatus: 'AWAITING',
    packetLabel: 'POST /v1/utils/hash',
    screenshot: bpAsset('nx-hash-ready.png'),
    requestLines: [
      'POST /v1/utils/hash HTTP/1.1',
      'Authorization: ApiKey <masked-test-key>',
      'Content-Type: application/json',
      '',
      '{',
      '  "algorithm": "SHA256",',
      '  "content": "小淼测试用例"',
      '}',
    ],
    responseLines: [
      '// 等待服务端返回真实摘要结果…',
      '// API Key 仅在本页临时使用，不写入本地存储',
    ],
    mechanism: '应用级共享配额在执行前通过短事务校验并锁定；密钥不落明文到示例或前端存储。',
  },
  {
    id: 'hash-200',
    stepNo: '02 / 05',
    label: '同步摘要返回',
    title: 'HTTP 200 OK · 16 ms 返回真实摘要，共享配额计为 1',
    method: 'POST',
    route: '/v1/utils/hash',
    statusBadge: '200 OK · 16 ms',
    statusKind: 'ok',
    quotaUsed: 1,
    quotaLimit: 1000,
    quotaNote: '扣减应用共享配额 +1 → 当前已用 1 / 1000（剩余 999）',
    attemptText: '同步完成',
    taskStatus: '200 SUCCESS',
    packetLabel: '200 OK · SHA256 Digest',
    screenshot: bpAsset('nx-hash-resp.png'),
    requestLines: [
      'POST /v1/utils/hash HTTP/1.1',
      'Authorization: ApiKey <masked-test-key>',
      '',
      '{',
      '  "algorithm": "SHA256",',
      '  "content": "小淼测试用例"',
      '}',
    ],
    responseLines: [
      'HTTP/1.1 200 OK  (16 ms)',
      '{',
      '  "code": "SUCCESS",',
      '  "message": "hash摘要成功",',
      '  "data": {',
      '    "hashContent": "4629592656874a26…a2c528906cfd3"',
      '  }',
      '}',
    ],
    mechanism: '应用下所有 API Key 共用同一份配额窗口；用量事件在后台记录，与主响应解耦。',
  },
  {
    id: 'async-submit',
    stepNo: '03 / 05',
    label: '提交异步截图',
    title: 'HTTP 201 Created · 签发 jobId 进入 QUEUED，配额计为 2',
    method: 'POST',
    route: '/v1/web/screenshot-jobs',
    statusBadge: '201 CREATED',
    statusKind: 'created',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '创建异步任务扣减配额 +1 → 当前已用 2 / 1000（剩余 998）',
    attemptText: '0 / 2 次尝试',
    taskStatus: 'QUEUED',
    packetLabel: '201 · jobId 33d8c166…',
    screenshot: bpAsset('nx-async-queued.png'),
    requestLines: [
      'POST /v1/web/screenshot-jobs HTTP/1.1',
      'Authorization: ApiKey <masked-test-key>',
      'Idempotency-Key: <client-idempotency-key>',
      '',
      '{',
      '  "url": "https://blog.csdn.net/…/115696…",',
      '  "format": "PNG", "viewport": "1280x720"',
      '}',
    ],
    responseLines: [
      'HTTP/1.1 201 Created',
      'Location: /v1/web/screenshot-jobs/33d8c166-2aa2-475a-8b96-7dbf1461f22d',
      '{',
      '  "code": "SUCCESS",',
      '  "data": { "jobId": "33d8c166-…-f22d",',
      '            "status": "QUEUED", "attemptCount": 0 }',
      '}',
    ],
    mechanism: 'Idempotency-Key 绑定同一次提交，网络结果未知时可安全恢复原任务而不重复建单。',
  },
  {
    id: 'async-running',
    stepNo: '04 / 05',
    label: '后台渲染与串行轮询',
    title: '同一 jobId 推进至 RUNNING · 轮询查询不额外扣减配额',
    method: 'GET',
    route: '/v1/web/screenshot-jobs/33d8c166-…-f22d',
    statusBadge: '200 · RUNNING',
    statusKind: 'running',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '状态查询只读不计次 → 配额稳定维持 2 / 1000',
    attemptText: '1 / 2 次尝试',
    taskStatus: 'RUNNING',
    packetLabel: 'GET status → RUNNING (1/2)',
    screenshot: bpAsset('nx-async-running.png'),
    requestLines: [
      'GET /v1/web/screenshot-jobs/33d8c166-2aa2-475a-8b96-7dbf1461f22d',
      'Authorization: ApiKey <masked-test-key>',
      '',
      '// Web 控制台采用串行轮询：',
      '// 上一次返回后再安排下一轮，',
      '// 退出页面用 AbortController + 代次号拦截回写',
    ],
    responseLines: [
      'HTTP/1.1 200 OK',
      '{',
      '  "jobId": "33d8c166-2aa2-475a-8b96-7dbf1461f22d",',
      '  "status": "RUNNING",',
      '  "attemptCount": 1,',
      '  "failureCode": null',
      '}',
    ],
    mechanism: '任务准入层限制在途排队与运行总数，配合浏览器隔离渲染与超时保护。',
  },
  {
    id: 'async-result',
    stepNo: '05 / 05',
    label: '终态完成与结果拉取',
    title: 'SUCCEEDED · 下载 image/png（103.5 KB 部分截图），配额仍为 2',
    method: 'GET',
    route: '/v1/web/screenshot-jobs/33d8c166-…-f22d/result',
    statusBadge: '200 · image/png',
    statusKind: 'done',
    quotaUsed: 2,
    quotaLimit: 1000,
    quotaNote: '下载结果端点不额外扣额 → 最终配额保持 2 / 1000',
    attemptText: '1 / 2 · SUCCEEDED',
    taskStatus: 'SUCCEEDED',
    packetLabel: '200 image/png · 103.5 KB',
    screenshot: bpAsset('nx-async-result.png'),
    showEvidenceThumb: true,
    requestLines: [
      'GET /v1/web/screenshot-jobs/33d8c166-2aa2-475a-8b96-7dbf1461f22d/result',
      'Authorization: ApiKey <masked-test-key>',
      '',
      '// 结果保留 1 小时，同步写入终态并触发 Webhook Outbox',
    ],
    responseLines: [
      'HTTP/1.1 200 OK',
      'Content-Type: image/png',
      'Content-Length: 105984 (103.5 KB · 1280×720)',
      'X-Capture-Note: partial-screenshot (59 资源超时略过)',
    ],
    mechanism: '主任务终态与 Webhook Outbox 事件同事务落库，确保外部回调可靠投递。',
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
    direction: 'v2a' | 'a2v' | 'both'
    progressPos: number // 0 = visitor left, 0.5 = server center, 1 = agent right
    badge: string
    seq?: number
    clientMsgAlias?: string
    text: string
    kind: 'bubble' | 'event' | 'delivered'
  }
  ackBadge: { visible: boolean; target: 'visitor' | 'agent'; text: string }
  readWatermark: { visible: boolean; text: string }
  highlight: 'widget' | 'bus' | 'agent' | 'read'
}

export const NEWCRISP_STAGES: ChatStage[] = [
  {
    id: 'open',
    index: 1,
    label: '01 · Widget 展开',
    title: '第三方站点一键挂载，访客展开悬浮客服窗',
    caption: '小淼测试站点通过单行 script 注入 Shadow DOM 样式隔离外壳，内嵌 iframe 承载独立聊天应用。',
    visitorImg: bpAsset('nc-widget-open.png'),
    agentImg: bpAsset('nc-agent-ready.png'),
    packet: { active: false, direction: 'v2a', progressPos: 0, badge: 'WSS READY', text: '', kind: 'event' },
    ackBadge: { visible: false, target: 'visitor', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'typing',
    index: 2,
    label: '02 · 访客输入问题',
    title: '承接上一幕截图结果，访客输入真实咨询',
    caption: '访客在本地演示站点输入：「截图任务已完成，我在哪里下载 PNG?」，客户端生成唯一 clientMessageId。',
    visitorImg: bpAsset('nc-widget-typing.png'),
    agentImg: bpAsset('nc-agent-ready.png'),
    packet: {
      active: true,
      direction: 'v2a',
      progressPos: 0.08,
      badge: 'DRAFT · clientMessageId',
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'bubble',
    },
    ackBadge: { visible: false, target: 'visitor', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'optimistic-send',
    index: 3,
    label: '03 · 乐观发送上行',
    title: '消息气泡抽离为 WebSocket 事件帧发往服务端',
    caption: '访客端乐观渲染气泡同时发送 conversation.start（携 clientMessageId 保证重试幂等）。',
    visitorImg: bpAsset('nc-widget-sent.png'),
    agentImg: bpAsset('nc-agent-ready.png'),
    packet: {
      active: true,
      direction: 'v2a',
      progressPos: 0.34,
      badge: 'conversation.start',
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'event',
    },
    ackBadge: { visible: false, target: 'visitor', text: '' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'persist-ack',
    index: 4,
    label: '04 · 持久化与分配 seq',
    title: '服务端持会话锁持久化，分配会话内 seq: 1 并回发 ACK',
    caption: '服务端按 clientMessageId 去重落库并分配单调递增 seq: 1；发送 ACK 与对端推送为独立语义，不假定固定先后顺序。',
    visitorImg: bpAsset('nc-widget-sent.png'),
    agentImg: bpAsset('nc-agent-ready.png'),
    packet: {
      active: true,
      direction: 'v2a',
      progressPos: 0.54,
      badge: 'message.created · seq: 1',
      seq: 1,
      clientMsgAlias: 'cm-v01-9f3a',
      text: '已持久化 · 准备推送坐席',
      kind: 'event',
    },
    ackBadge: { visible: true, target: 'visitor', text: 'message.ack · seq: 1 (发送确认)' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'agent-receive',
    index: 5,
    label: '05 · 坐席实时接收',
    title: '事件抵达右侧客服工作台，还原为真实会话气泡',
    caption: '小淼测试工作室坐席 B 实时收到同一正文消息（seq: 1），左侧会话列表与对话流同步更新。',
    visitorImg: bpAsset('nc-widget-sent.png'),
    agentImg: bpAsset('nc-agent-recv.png'),
    packet: {
      active: true,
      direction: 'v2a',
      progressPos: 0.94,
      badge: 'DELIVERED · seq: 1',
      seq: 1,
      clientMsgAlias: 'cm-v01-9f3a',
      text: '截图任务已完成，我在哪里下载 PNG?',
      kind: 'delivered',
    },
    ackBadge: { visible: true, target: 'visitor', text: 'message.ack · seq: 1' },
    readWatermark: { visible: false, text: '' },
    highlight: 'agent',
  },
  {
    id: 'agent-reply',
    index: 6,
    label: '06 · 坐席回复上行',
    title: '坐席发送指引，生成 seq: 2 沿下行通道返回',
    caption: '坐席 B 发送 message.send：「打开任务详情，点击下载 PNG 即可。」，服务端落库分配 seq: 2 并独立返回坐席 ACK。',
    visitorImg: bpAsset('nc-widget-sent.png'),
    agentImg: bpAsset('nc-agent-replied.png'),
    packet: {
      active: true,
      direction: 'a2v',
      progressPos: 0.56,
      badge: 'message.created · seq: 2',
      seq: 2,
      clientMsgAlias: 'cm-a02-4c8d',
      text: '打开任务详情，点击下载 PNG 即可。',
      kind: 'event',
    },
    ackBadge: { visible: true, target: 'agent', text: 'message.ack · seq: 2 (坐席确认)' },
    readWatermark: { visible: false, text: '' },
    highlight: 'bus',
  },
  {
    id: 'visitor-receive',
    index: 7,
    label: '07 · 访客收到回复',
    title: '回复消息精准落入访客 Widget 对话流',
    caption: '访客端实时接收 seq: 2，双方同一会话内按 seq 顺序对齐，断线重连时亦按已知最大 seq 增量补拉。',
    visitorImg: bpAsset('nc-widget-recv.png'),
    agentImg: bpAsset('nc-agent-replied.png'),
    packet: {
      active: true,
      direction: 'a2v',
      progressPos: 0.08,
      badge: 'DELIVERED · seq: 2',
      seq: 2,
      clientMsgAlias: 'cm-a02-4c8d',
      text: '打开任务详情，点击下载 PNG 即可。',
      kind: 'delivered',
    },
    ackBadge: { visible: true, target: 'agent', text: 'message.ack · seq: 2' },
    readWatermark: { visible: false, text: '' },
    highlight: 'widget',
  },
  {
    id: 'read-sync',
    index: 8,
    label: '08 · 已读水位同步',
    title: '独立的已读回执推进 readSeq 水位，界面亮起「已读」',
    caption: '已读状态独立于发送 ACK：客户端上报阅读水位后，对端气泡旁更新「已读」标记，明确区分送达与已读。',
    visitorImg: bpAsset('nc-widget-recv.png'),
    agentImg: bpAsset('nc-agent-read.png'),
    packet: {
      active: false,
      direction: 'both',
      progressPos: 0.5,
      badge: 'readSeq: 2 / counterpartReadSeq: 2',
      seq: 2,
      text: '',
      kind: 'delivered',
    },
    ackBadge: { visible: true, target: 'agent', text: '发送 ACK ≠ 已读回执（独立语义）' },
    readWatermark: { visible: true, text: '已读 · counterpartReadSeq = 2' },
    highlight: 'read',
  },
]

export const FLOWOPS_STATES = [
  { status: 'OPEN', zh: '待分派', version: 0, featured: true },
  { status: 'ASSIGNED', zh: '已分派', version: 1, featured: false },
  { status: 'ACCEPTED', zh: '已接单', version: 2, featured: false },
  { status: 'PROCESSING', zh: '处理中', version: 3, featured: true },
  { status: 'PENDING_CONFIRMATION', zh: '待确认', version: 4, featured: false },
  { status: 'RESOLVED', zh: '已解决', version: 5, featured: false },
  { status: 'CLOSED', zh: '已关闭', version: 6, featured: true },
] as const

export const FLOWOPS_SPECIMENS = [
  {
    id: 'open',
    status: 'OPEN',
    zh: '待分派',
    version: 0,
    assignee: '未分派',
    historyCount: '1 条状态记录',
    action: 'NONE → OPEN · CREATE',
    time: '2026-12-09 19:34:59',
    note: '发起人创建内部核查工单，version 初始化为 0，尚未指派处理人。',
    img: bpAsset('fo-open.png'),
  },
  {
    id: 'processing',
    status: 'PROCESSING',
    zh: '处理中',
    version: 3,
    assignee: '处理人 2',
    historyCount: '4 条状态记录',
    action: 'ACCEPTED → PROCESSING · START_PROCESS',
    time: '2026-12-09 19:35:04',
    note: '历经分派（v1）、接单（v2）进入处理中（v3），每次流转基于 version 乐观锁原子推进。',
    img: bpAsset('fo-processing.png'),
  },
  {
    id: 'closed',
    status: 'CLOSED',
    zh: '已关闭',
    version: 6,
    assignee: '处理人 2',
    historyCount: '完整 7 态审计链',
    action: 'RESOLVED → CLOSED · CLOSE',
    time: '2026-12-09 19:35:08',
    note: '提交方案（v4）并经发起人确认（v5）后关闭（v6），保留完整不可篡改审计历史。',
    img: bpAsset('fo-closed.png'),
  },
] as const

export const PROOF_METRICS = [
  {
    product: 'Nexus',
    accent: '#C9A16B',
    category: 'MySQL 索引扫描优化',
    metricFrom: '80,001',
    metricTo: '10,001 行',
    headline: '两条分组汇总 SQL 各自单次扫描行数下降 87.5%',
    scope: '实验口径：MySQL 8.4.10 隔离环境，1 Application / 8 Key / 每 Key 10,000 条记录，查询单 Key 近 30 天按日与按 API 分组汇总（Performance Schema ROWS_EXAMINED，COUNT 另计）。',
    tag: '本机隔离复核 · V16 → V17',
  },
  {
    product: 'Nexus',
    accent: '#C9A16B',
    category: 'Redis 停机故障降级',
    metricFrom: '46.51%',
    metricTo: '3.85%',
    headline: '同机同场 Redis 停机对照下汇总请求 503 比例显著下降',
    scope: '实验口径：本机同场 Redis 停机对照（先 V16 后 V17），每版两段有效 10 秒窗口共 1,920 个汇总请求，503 数量由 893 降至 74；两版回源并发许可均为 4。非线上生产流量。',
    tag: '本机故障对照 · 1,920 请求',
  },
  {
    product: 'Nexus',
    accent: '#C9A16B',
    category: '同键并发合并',
    metricFrom: '10 组',
    metricTo: '1 组 SQL',
    headline: '32 并发同键冷启动下，单轮汇总查询收敛为 1 组',
    scope: '实验口径：本机 32 并发同键冷请求三轮对照，每组含 COUNT、按日、按 API 三条查询；通过 CompletableFuture 同键合并与 Semaphore 单实例回源限流消除惊群。',
    tag: '本机并发实验 · 32 并发',
  },
  {
    product: 'NewCrisp',
    accent: '#39866D',
    category: '实时消息可靠性',
    metricFrom: '幂等 · ACK',
    metricTo: 'seq · 补拉',
    headline: 'clientMessageId 去重、会话级单调 seq 与断线增量补拉',
    scope: '实现边界：持会话锁分配会话级单调递增 seq；发送 ACK、坐席推送与已读水位各自独立；历史正式 WSS 验收覆盖断线重连按已知 seq 补拉；Shadow DOM 隔离样式，iframe 承载聊天应用。',
    tag: '协议与状态机核验',
  },
  {
    product: 'FlowOps',
    accent: '#527DA9',
    category: '跨系统可靠交付',
    metricFrom: 'Outbox',
    metricTo: '幂等回执',
    headline: '同事务 Outbox + 稳定 eventId 幂等导入 + 租约令牌回执校验',
    scope: '验收口径：2026-11-27 Chrome 跨系统验收确认同号工单 OPS-20261127-0002 单次投递入队并领取；历史正式验收确认重复提交与投递重放返回 200 并复用原工单。',
    tag: '历史正式验收 · 幂等复核',
  },
  {
    product: 'Portal / Codeville',
    accent: '#638D78',
    category: '前端三维加载优化',
    metricFrom: '13.81 MB',
    metricTo: '7.59 MB',
    headline: 'GLB 模型瘦身 45%，10 Mbit/s 模拟网络下可拾取中位数 13.69 s → 8.52 s',
    scope: '实验口径：历史本机模拟 10 Mbit/s 限速网络下，从点击启用到 Three.js 场景模型可拾取时间的中位数对照。',
    tag: '历史本机限速实验',
  },
] as const
