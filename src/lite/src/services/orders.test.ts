// 订单服务：下单载荷、单号取回、看板三数、错误口径
import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL } from './api'
import { createOrder, getOrderSummary, listOrders } from './orders'
import type { CreateOrderInput } from '../models/order'

function stubJson(body: unknown, status = 200) {
  const mock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const input: CreateOrderInput = {
  storeId: 'sofa-coffee',
  items: [
    { name: '美式咖啡', qty: 2, price: 28 },
    { name: '手作提拉米苏', qty: 1, price: 26 },
  ],
  dineIn: false,
}

describe('createOrder', () => {
  it('POST /orders，body 按契约三个字段', async () => {
    const mock = stubJson({ order: { id: 'ord-1', storeId: 'sofa-coffee', items: input.items, dineIn: false } }, 201)
    const order = await createOrder(input)
    const [url, init] = mock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API_BASE_URL}/orders`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(input)
    expect(order.id).toBe('ord-1')
    expect(order.dineIn).toBe(false)
    expect(order.items).toHaveLength(2)
  })

  it('没包层的订单对象也认', async () => {
    stubJson({ id: 'ord-2', storeId: 'sofa-coffee', items: [], dineIn: true }, 201)
    await expect(createOrder(input)).resolves.toMatchObject({ id: 'ord-2', dineIn: true })
  })

  it('缺单号：报协议错误，不把 undefined 显示成单号', async () => {
    stubJson({ order: {} }, 201)
    await expect(createOrder(input)).rejects.toMatchObject({ message: '订单的数据格式不对' })
  })

  it('乱账条目（数量 < 1）拦在服务层', async () => {
    stubJson({ order: { id: 'ord-3', items: [{ name: '美式', qty: 0, price: 28 }] } }, 201)
    await expect(createOrder(input)).rejects.toMatchObject({ kind: 'payload', message: '订单条目的数量不对' })
  })

  it('400 时把服务端的 error 原话抛给页面', async () => {
    stubJson({ error: '商品名不能为空' }, 400)
    await expect(createOrder(input)).rejects.toMatchObject({ message: '商品名不能为空', status: 400 })
  })
})

describe('getOrderSummary', () => {
  it('看板三数照契约解析', async () => {
    const mock = stubJson({ storeId: 'sofa-coffee', count: 12, topItem: '美式咖啡', busiestHour: '09:00–10:00' })
    const summary = await getOrderSummary('sofa-coffee')
    expect((mock.mock.calls[0] as [string])[0]).toBe(`${API_BASE_URL}/orders/summary?storeId=sofa-coffee`)
    expect(summary).toEqual({ storeId: 'sofa-coffee', count: 12, topItem: '美式咖啡', busiestHour: '09:00–10:00' })
  })

  it('空看板：count 为 0、两项为 null，页面据此写「今天还没有订单」', async () => {
    stubJson({ storeId: 'sofa-coffee', count: 0, topItem: null, busiestHour: null })
    const summary = await getOrderSummary('sofa-coffee')
    expect(summary.count).toBe(0)
    expect(summary.topItem).toBeNull()
  })

  it('count 缺失：报协议错误', async () => {
    stubJson({ storeId: 'sofa-coffee' })
    await expect(getOrderSummary('sofa-coffee')).rejects.toMatchObject({ kind: 'payload', message: '看板的数据格式不对' })
  })

  it('storeId 转义进查询串', async () => {
    const mock = stubJson({ storeId: 'a b', count: 1 })
    await getOrderSummary('a b')
    expect((mock.mock.calls[0] as [string])[0]).toBe(`${API_BASE_URL}/orders/summary?storeId=a%20b`)
  })
})

describe('listOrders', () => {
  it('按门店取订单并解析条目', async () => {
    const mock = stubJson({ orders: [{ id: 'ord-1', storeId: 'sofa-coffee', items: [{ name: '美式', qty: 1, price: 28 }], dineIn: true }] })
    const orders = await listOrders('sofa-coffee')
    expect((mock.mock.calls[0] as [string])[0]).toBe(`${API_BASE_URL}/orders?storeId=sofa-coffee`)
    expect(orders).toHaveLength(1)
    expect(orders[0].items[0]).toEqual({ name: '美式', qty: 1, price: 28 })
  })

  it('缺 orders 包装：报协议错误', async () => {
    stubJson({})
    await expect(listOrders('sofa-coffee')).rejects.toMatchObject({ kind: 'payload', message: '订单列表的数据格式不对' })
  })
})
