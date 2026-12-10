// Living Blueprint · Phase 5.1 Editable PDF Content, Brand & Public Link Configuration
// Unified public + recruiter edition (V1.1) with owner-authorized contact info and Feishu resumes.

export const PORTFOLIO_META = {
  brandZh: '小淼',
  titleZh: '小淼 · 工程项目集',
  titleEn: 'Living Blueprint — Engineering Portfolio',
  theme: '让软件运行，让系统相连。',
  version: 'V1.1',
  // Real name kept strictly in formal personal identity line
  author: '简小淼',
  education: '河北工程大学 · 软件工程本科',
  roleTarget: 'Java 后端 / 全栈开发实习',
  baselineNote: '视觉基线 Phase 3.5 (28a69c7) · 工程边界基线 Phase 4 (f358ac7)',
  // Owner-authorized public contact configuration
  contactConfig: {
    phone: '18230238115',
    phoneHref: 'tel:18230238115',
    email: 'fushikan19910211@163.com',
    emailHref: 'mailto:fushikan19910211@163.com',
  },
}

export const PUBLIC_LINKS = {
  home: { label: 'myxiaomiao.com', url: 'https://myxiaomiao.com/' },
  github: { label: 'github.com/jianxiaomiao', url: 'https://github.com/jianxiaomiao' },
  codeville: { label: 'jianxiaomiao.github.io/portal/', url: 'https://jianxiaomiao.github.io/portal/' },
  resumes: {
    backend: {
      label: 'Java 后端简历',
      fullTitle: 'Java 后端开发实习简历 V2.1（飞书在线阅读）',
      url: 'https://my.feishu.cn/wiki/ZcO0wWSndiK68YkgGfJc4uznnth?from=from_copylink',
    },
    fullstack: {
      label: 'Java 全栈简历',
      fullTitle: 'Java 全栈开发实习简历 V1.0（飞书在线阅读）',
      url: 'https://my.feishu.cn/wiki/KtqKw3TtFi77uukNtqMc3svZnlo?from=from_copylink',
    },
  },
  products: {
    nexus: {
      liveLabel: 'nexus.myxiaomiao.com',
      liveUrl: 'https://nexus.myxiaomiao.com/',
      repoLabel: 'github.com/jianxiaomiao/Nexus',
      repoUrl: 'https://github.com/jianxiaomiao/Nexus',
    },
    newcrisp: {
      liveLabel: 'chat.myxiaomiao.com',
      liveUrl: 'https://chat.myxiaomiao.com/',
      repoLabel: 'github.com/jianxiaomiao/newCrisp',
      repoUrl: 'https://github.com/jianxiaomiao/newCrisp',
    },
    flowops: {
      liveLabel: 'flowops.myxiaomiao.com',
      liveUrl: 'https://flowops.myxiaomiao.com/',
      repoLabel: 'github.com/jianxiaomiao/flowOps',
      repoUrl: 'https://github.com/jianxiaomiao/flowOps',
    },
  },
}

export const CHAPTERS = [
  { code: '01', name: 'Overview', zh: '生态总览' },
  { code: '02', name: 'Nexus', zh: 'API 开放平台' },
  { code: '03', name: 'NewCrisp', zh: '实时在线客服' },
  { code: '04', name: 'FlowOps', zh: '企业工单平台' },
  { code: '05', name: 'Connected Systems', zh: '系统协作与交付' },
]

export const FLOWOPS_SEVEN_STATES = [
  { ver: 'v0', status: 'OPEN', zh: '待分派', featured: true },
  { ver: 'v1', status: 'ASSIGNED', zh: '待接单', featured: false },
  { ver: 'v2', status: 'ACCEPTED', zh: '已接单', featured: false },
  { ver: 'v3', status: 'PROCESSING', zh: '处理中', featured: true },
  { ver: 'v4', status: 'PENDING_CONFIRMATION', zh: '待确认', featured: false },
  { ver: 'v5', status: 'RESOLVED', zh: '已解决', featured: false },
  { ver: 'v6', status: 'CLOSED', zh: '已关闭', featured: true },
]
