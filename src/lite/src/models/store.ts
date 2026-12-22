// 门店档案：字段与 src/site/data/schema.md 对齐。
// Lite 端只声明自己用得到的字段；座位、布尔三态（发票/停车/WiFi 等）等详情页还没做，
// 不在这里先编值——缺字段就按规范渲染「待确认」。
export interface Store {
  id: string
  name: string
  branch?: string
  city?: string
  category?: string
  zone?: string
  address?: string
  hours?: string
  phone?: string
  priceRange?: string
  menuTags?: string[]
  bestFor?: string[]
  notes?: string
  /** 可选的一句话说清这家店；provider 没给时由字段拼出来，不另造事实 */
  intro?: string
}

/** 规范里字段缺省时的统一说法：宁可空着，也不编 */
export const PENDING_LABEL = '待确认'

/** 卡片与详情标题：有分店就带上分店，别让同名连锁分不清 */
export function storeTitle(store: Store): string {
  const branch = store.branch?.trim()
  return branch ? `${store.name} ${branch}` : store.name
}

/** 一句介绍：优先 provider 给的 intro，其次备注，最后用品类 · 片区 · 人均拼一句 */
export function storeIntro(store: Store): string {
  const intro = store.intro?.trim()
  if (intro) {
    return intro
  }
  const notes = store.notes?.trim()
  if (notes) {
    return notes
  }
  const parts = [store.category, store.zone, store.priceRange]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
  return parts.length > 0 ? parts.join(' · ') : `${PENDING_LABEL}`
}

/** 营业时间：没有就明说待确认，不拿空字符串糊弄 */
export function storeHours(store: Store): string {
  const hours = store.hours?.trim()
  return hours ? `营业 ${hours}` : `营业时间${PENDING_LABEL}`
}
