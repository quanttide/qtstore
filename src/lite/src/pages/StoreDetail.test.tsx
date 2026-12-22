// 门店详情页：事实、下单表单（增删行、堂食开关）、成功后显示单号
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'
import { ApiError } from '../services/api'
import { createOrder } from '../services/orders'
import { getStore } from '../services/stores'
import { testOrder, testStores } from '../test/fixtures'

vi.mock('../services/stores', () => ({ listStores: vi.fn(), getStore: vi.fn() }))
vi.mock('../services/orders', () => ({ createOrder: vi.fn(), getOrderSummary: vi.fn(), listOrders: vi.fn() }))

const getStoreMock = vi.mocked(getStore)
const createOrderMock = vi.mocked(createOrder)

beforeEach(() => {
  getStoreMock.mockResolvedValue(testStores[0])
  createOrderMock.mockResolvedValue(testOrder)
  window.history.pushState({}, '', '/store/sofa-coffee')
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function openDetail() {
  render(<App />)
}

async function fillFirstRow(name: string, qty: string, price: string) {
  fireEvent.change(screen.getByLabelText('第1行商品名'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('第1行数量'), { target: { value: qty } })
  fireEvent.change(screen.getByLabelText('第1行价格'), { target: { value: price } })
}

describe('门店详情', () => {
  it('店名、营业、地址、电话都在，且带返回入口', async () => {
    openDetail()
    expect(await screen.findByRole('heading', { level: 1, name: 'SOFA COFFEE 悦达889店' })).toBeInTheDocument()
    expect(screen.getByText('琅琊区育新东路158号 悦达889文创街区 9栋 206-207')).toBeInTheDocument()
    expect(screen.getByText('10:30–次日 01:00')).toBeInTheDocument()
    expect(screen.getByText('138 5500 5031')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← 门店' })).toHaveAttribute('href', '/')
  })

  it('门店不存在：说「这家店没找到」，不吐状态码', async () => {
    getStoreMock.mockRejectedValueOnce(new ApiError('门店不存在', 'http', 404))
    openDetail()
    expect(await screen.findByRole('alert')).toHaveTextContent('这家店没找到')
  })

  it('提交成功后原地显示单号', async () => {
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    await fillFirstRow('美式咖啡', '2', '28')
    fireEvent.click(screen.getByRole('button', { name: '提交' }))
    expect(await screen.findByText('已下单 · 单号 ord-9')).toBeInTheDocument()
    expect(createOrderMock).toHaveBeenCalledTimes(1)
    expect(createOrderMock.mock.calls[0][0]).toEqual({
      storeId: 'sofa-coffee',
      items: [{ name: '美式咖啡', qty: 2, price: 28 }],
      dineIn: true,
    })
  })

  it('堂食开关一按就是带走，提交时带上', async () => {
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    const toggle = screen.getByRole('switch')
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(toggle).toHaveTextContent('带走')

    await fillFirstRow('美式咖啡', '1', '28')
    fireEvent.click(screen.getByRole('button', { name: '提交' }))
    await waitFor(() => expect(createOrderMock).toHaveBeenCalled())
    expect(createOrderMock.mock.calls[0][0].dineIn).toBe(false)
  })

  it('可增行、可删行，删到只剩一行也留着一行空白', async () => {
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByLabelText(/商品名/)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /加一行/ }))
    expect(screen.getAllByLabelText(/商品名/)).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: '删除第2行' }))
    expect(screen.getAllByLabelText(/商品名/)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: '删除第1行' }))
    expect(screen.getAllByLabelText(/商品名/)).toHaveLength(1)
  })

  it('没填商品名就提交：点名第几行，且不发请求', async () => {
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    fireEvent.click(screen.getByRole('button', { name: '提交' }))
    expect(screen.getByRole('alert')).toHaveTextContent('先填一行商品再提交')
    expect(createOrderMock).not.toHaveBeenCalled()
  })

  it('下单失败：把服务端的人话显示出来', async () => {
    createOrderMock.mockRejectedValueOnce(new ApiError('这家店今天打烊了', 'http', 400))
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    await fillFirstRow('美式咖啡', '1', '28')
    fireEvent.click(screen.getByRole('button', { name: '提交' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('这家店今天打烊了')
  })

  it('压入页不显示底部页签，把一屏留给表单', async () => {
    openDetail()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('navigation', { name: '主导航' })).toBeNull()
  })
})
