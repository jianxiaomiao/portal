import Fluid from './Fluid.vue'
import TypeCase from './TypeCase.vue'
import Photo from './Photo.vue'
import Receipt from './Receipt.vue'
import Globe from './Globe.vue'
import Lens from './Lens.vue'
import Radio from './Radio.vue'
import Lamp from './Lamp.vue'
import type { Component } from 'vue'
import NightPost from '../NightPost.vue'
import Jitter from './Jitter.vue'
import Scrub from './Scrub.vue'

export interface Experiment {
  id: string
  title: string
  description: string
  edition: string
  ink: string
  engraving: string
  component: Component
}

function plate(
  id: string,
  title: string,
  description: string,
  edition: string,
  ink: string,
  engraving: string,
  component: Component,
): Experiment {
  return { id, title, description, edition, ink, engraving, component }
}

export const experiments = [
  plate(
    'postcard',
    '霜镇夜邮',
    '换一张小镇明信片，在喜欢的位置盖下今天的邮戳。',
    'NIGHT POST',
    '#b8c5b2',
    'M12 17h76v43H12z M13 19l37 25 37-25 M13 59l24-21m50 21L63 38',
    NightPost,
  ),
  plate(
    'jitter',
    'Jitter 运镜实验',
    '跟随虚拟光标，重放一次部署的推近与聚焦。',
    'CAMERA STUDY',
    '#a6bed0',
    'M12 16h55v42H12z M67 31l21-12v35L67 43z M21 23h15m-15 6h8',
    Jitter,
  ),
  plate(
    'scrub',
    '昼夜光影帧驱动',
    '拨动时间轴，观察同一片天空的六十帧光影。',
    'SKY FRAMES',
    '#a8acdf',
    'M9 53h82 M22 51a28 28 0 0 1 56 0 M39 51a11 11 0 1 1 22 0 M50 20v-6m-22 18-5-5m50 5 5-5',
    Scrub,
  ),
  plate(
    'lamp',
    '钨丝灯拉绳开关',
    '拉低绳坠再松手，点亮一圈细细的钨丝。',
    'TUNGSTEN',
    '#e5bc80',
    'M39 45c0-8-10-10-10-21a18 18 0 0 1 36 0c0 11-10 13-10 21z M39 50h16m-14 5h12 M44 44l-4-18 7 5 7-5-4 18 M71 10v42l-3 6 3 5 3-5z',
    Lamp,
  ),
  plate(
    'radio',
    '霜镇夜班旋钮电台',
    '转动黄铜调谐盘，在夜色中寻找四种声音。',
    'NIGHT RADIO',
    '#bcaa91',
    'M12 18h76v39H12z M19 25h62v8H19z M23 42h26m-26 5h26 M74 44a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
    Radio,
  ),
  plate(
    'lens',
    '液态玻璃折射镜',
    '移动玻璃水滴，细看街景边缘分开的光色。',
    'DIOPTRICS',
    '#99ced0',
    'M67 31a19 19 0 1 1-38 0 19 19 0 1 1 38 0 M60 46l18 16 4-5-17-15 M35 30a12 12 0 0 1 12-12',
    Lens,
  ),
  plate(
    'globe',
    '霜镇微缩雪球',
    '摇动玻璃球，看雪落在小镇屋顶与街角。',
    'SNOW STUDY',
    '#b4c9d6',
    'M70 49a25 25 0 1 0-40 0z M28 52h44l5 9H23z M36 44V32l9-8 9 8v12m1 0v-9l6-5 7 6v8',
    Globe,
  ),
  plate(
    'receipt',
    'Codeville 纪念小票机',
    '印下此刻的来访时间和明信片进度，向下撕取。',
    'THERMAL PRESS',
    '#d7bea7',
    'M25 16h50v31H63M36 47H25 M31 33h38 M36 34v28l5-3 5 3 5-3 5 3 6-3V34 M41 42h16m-16 6h11',
    Receipt,
  ),
  plate(
    'photo',
    '甩一甩拍立得',
    '按下快门，轻晃相纸，看霜镇从乳白色中浮现。',
    'INSTANT FILM',
    '#c9a8aa',
    'M17 20h66v39H17z M26 19l4-8h20l5 8 M62 40a12 12 0 1 1-24 0 12 12 0 0 1 24 0 M67 26h10',
    Photo,
  ),
  plate(
    'type',
    '磁力活字印刷盒',
    '指尖吸引独立字粒，将散落的铅字重新排好。',
    'TYPE FOUNDRY',
    '#b7c1a7',
    'M17 22h29v32H17z M51 15h29v32H51z M24 44l7-16 8 16m-13-6h10 M58 24h15m-8 0v17',
    TypeCase,
  ),
  plate(
    'fluid',
    '液态融合交互实验室',
    '试试拉丝、回弹与磁吸，改变四个液态机关。',
    'FLUID FORMS',
    '#b4a6d3',
    'M16 37c0-16 18-20 27-9 7 9 11 11 19 3 11-11 24-4 24 7 0 13-15 18-24 9-8-8-12-8-19 1-10 13-27 5-27-11z',
    Fluid,
  ),
]
