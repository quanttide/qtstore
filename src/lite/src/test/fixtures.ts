import type { Store } from '../models/store'
import type { Order, OrderSummary } from '../models/order'

// 页面测试的夹具：数据形状照 src/site/data/stores.json，字段可缺省（缺省按规范显示「待确认」）
export const testStores: Store[] = [
  {
    id: 'sofa-coffee',
    name: 'SOFA COFFEE',
    branch: '悦达889店',
    city: '滁州',
    category: '咖啡馆',
    zone: '老城 · 南湖片区',
    address: '琅琊区育新东路158号 悦达889文创街区 9栋 206-207',
    hours: '10:30–次日 01:00',
    phone: '138 5500 5031',
    priceRange: '人均约 36 元',
    menuTags: ['咖啡', '手作甜品'],
    notes: '日咖夜酒；营业至凌晨 1 点',
  },
  {
    id: 'jin-gallery',
    name: '槿·画廊·咖啡',
    city: '滁州',
    category: '画廊咖啡',
    zone: '南谯 · 同乐街道',
    hours: '每日 09:00–22:00',
  },
  {
    // 故意不给 hours/phone：卡片要能把「待确认」说清楚，而不是留空
    id: 'zhujia-beef-soup',
    name: '朱家牛肉汤馆',
    city: '滁州',
    category: '牛肉汤',
  },
]

export const testSummary: OrderSummary = {
  storeId: 'sofa-coffee',
  count: 12,
  topItem: '美式咖啡',
  busiestHour: '09:00–10:00',
}

export const testOrder: Order = {
  id: 'ord-9',
  storeId: 'sofa-coffee',
  items: [{ name: '美式咖啡', qty: 2, price: 28 }],
  dineIn: true,
}
