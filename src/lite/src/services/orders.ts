// 订单服务：POST /orders、GET /orders?storeId=、GET /orders/summary?storeId=
import { ApiError, apiRequest, asObject, asText, optionalText } from './api'
import type { CreateOrderInput, Order, OrderItem, OrderSummary } from '../models/order'

function parseItem(value: unknown): OrderItem {
  const raw = asObject(value, '订单条目')
  const name = asText(raw.name, '订单条目')
  const qty = Number(raw.qty)
  if (!Number.isFinite(qty) || qty < 1) {
    throw new ApiError('订单条目的数量不对', 'payload')
  }
  const price = Number(raw.price)
  if (!Number.isFinite(price) || price < 0) {
    throw new ApiError('订单条目的价格不对', 'payload')
  }
  return { name, qty, price }
}

export function parseOrder(value: unknown): Order {
  const raw = asObject(value, '订单')
  const id = asText(raw.id, '订单')
  const storeId = optionalText(raw.storeId) ?? ''
  const items = Array.isArray(raw.items) ? raw.items.map(parseItem) : []
  const total = typeof raw.total === 'number' && Number.isFinite(raw.total) ? raw.total : undefined
  const createdAt = optionalText(raw.createdAt) ?? undefined
  return {
    id,
    storeId,
    items,
    dineIn: raw.dineIn === true,
    ...(total === undefined ? {} : { total }),
    ...(createdAt === undefined ? {} : { createdAt }),
  }
}

/** 下单：POST /orders → 201 {"order":{…}}；没包层直接给订单对象也认 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const body = await apiRequest<unknown>('/orders', { method: 'POST', body: input })
  const root = asObject(body, '订单')
  return parseOrder('order' in root ? root.order : root)
}

/** 门店订单：GET /orders?storeId= → {"orders":[…]}；看板只取摘要，这里留给以后的对账页 */
export async function listOrders(storeId: string): Promise<Order[]> {
  const query = `?storeId=${encodeURIComponent(storeId)}`
  const body = await apiRequest<unknown>(`/orders${query}`)
  const root = asObject(body, '订单列表')
  if (!Array.isArray(root.orders)) {
    throw new ApiError('订单列表的数据格式不对', 'payload')
  }
  return root.orders.map(parseOrder)
}

/** 今日看板：GET /orders/summary?storeId= → {storeId,count,topItem,busiestHour} */
export async function getOrderSummary(storeId: string): Promise<OrderSummary> {
  const query = `?storeId=${encodeURIComponent(storeId)}`
  const body = await apiRequest<unknown>(`/orders/summary${query}`)
  const raw = asObject(body, '看板')
  const count = Number(raw.count)
  if (!Number.isFinite(count) || count < 0) {
    throw new ApiError('看板的数据格式不对', 'payload')
  }
  return {
    storeId: optionalText(raw.storeId) ?? storeId,
    count,
    topItem: optionalText(raw.topItem),
    busiestHour: optionalText(raw.busiestHour),
  }
}
