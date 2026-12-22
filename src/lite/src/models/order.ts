// 订单与看板：字段以 provider 契约为准（POST /orders、GET /orders/summary）。
export interface OrderItem {
  name: string
  qty: number
  price: number
}

export interface Order {
  id: string
  storeId: string
  items: OrderItem[]
  dineIn: boolean
  total?: number
  createdAt?: string
}

export interface CreateOrderInput {
  storeId: string
  items: OrderItem[]
  dineIn: boolean
}

export interface OrderSummary {
  storeId: string
  /** 今天卖出的份数 */
  count: number
  /** 卖得最多的商品；没有订单时为 null */
  topItem: string | null
  /** 最忙的时段；没有订单时为 null */
  busiestHour: string | null
}

/** 下单表单一行的本地状态：输入框里全是字符串，提交时才转成数字 */
export interface OrderDraftRow {
  key: string
  name: string
  qty: string
  price: string
}

/** 金额显示：去掉多余的小数位，36.50 不写成 36.5000 */
export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) {
    return '—'
  }
  const fixed = value.toFixed(2)
  return fixed.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
}

export function totalOf(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0)
}

export interface ParsedOrderItems {
  items: OrderItem[]
}

export interface InvalidOrderItems {
  error: string
}

/**
 * 表单行 → 接口条目。校验只做「能不能下单」这一层：
 * 商品名不能空、数量是正整数、价格是非负数；不合法就给一句人话，不抛异常。
 * 空行（三列都没填）直接跳过，不拦着用户提交。
 */
export function parseOrderRows(rows: OrderDraftRow[]): ParsedOrderItems | InvalidOrderItems {
  const items: OrderItem[] = []
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]
    const name = row.name.trim()
    const qtyText = row.qty.trim()
    const priceText = row.price.trim()
    // 数量有默认值 1：没填商品名、也没填价格的行就是空行，直接跳过，
    // 不该因为「默认 1 份」就把用户还没动手的那一行判成填错
    const blank = name === '' && priceText === ''
    if (blank) {
      continue
    }
    const position = `第 ${index + 1} 行`
    if (name === '') {
      return { error: `${position}还差商品名` }
    }
    const qty = Number(qtyText)
    if (!Number.isInteger(qty) || qty < 1) {
      return { error: `${position}的数量要填 1 以上的整数` }
    }
    const price = Number(priceText)
    if (!Number.isFinite(price) || price < 0) {
      return { error: `${position}的价格要填 0 以上的数字` }
    }
    items.push({ name, qty, price })
  }
  if (items.length === 0) {
    return { error: '先填一行商品再提交' }
  }
  return { items }
}
