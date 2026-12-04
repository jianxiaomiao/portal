import type { ProjectId } from '../../config/projects'

export const trials = {
  newcrisp: {
    stop: 'NC',
    anchor: 'NC.Anchor.MessageIntake',
    action: '寄一封测试信 ↗',
    title: '挂号信回执',
    serial: 'NC · 03',
    english: 'REGISTERED POST',
  },
  flowops: {
    stop: 'FO',
    anchor: 'FO.Anchor.Dispatch',
    action: '模拟一次工单重试 ↗',
    title: '车间派工联单',
    serial: 'FO · 02',
    english: 'DISPATCH ORDER',
  },
  nexus: {
    stop: 'NX',
    anchor: 'NX.Anchor.Satellite',
    action: '发起一次截图请求 ↗',
    title: '暗房显影测试卡',
    serial: 'NX · 01',
    english: 'EXPOSURE TEST',
  },
  webtsglxt: {
    stop: 'ST-inside',
    anchor: 'ST.Anchor.Computer',
    action: '借一本书 ↗',
    title: '书屋借阅证',
    serial: 'ST · 04',
    english: 'LIBRARY CARD',
  },
  readfree: {
    stop: 'ST-inside',
    anchor: 'ST.Anchor.Computer',
    action: '拆解阅读任务 ↗',
    title: '阅读任务笺',
    serial: 'ST · 05',
    english: 'READING NOTES',
  },
} as const satisfies Record<ProjectId, object>
