// 今日看板：三个大字、空态一句人话、出错可重试
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import { ApiError } from '../services/api'
import { getOrderSummary } from '../services/orders'
import { listStores } from '../services/stores'
import { testStores, testSummary } from '../test/fixtures'

vi.mock('../services/stores', () => ({ listStores: vi.fn(), getStore: vi.fn() }))
vi.mock('../services/orders', () => ({ createOrder: vi.fn(), getOrderSummary: vi.fn(), listOrders: vi.fn() }))

const summaryMock = vi.mocked(getOrderSummary)
const listStoresMock = vi.mocked(listStores)

beforeEach(() => {
  summaryMock.mockResolvedValue(testSummary)
  listStoresMock.mockResolvedValue(testStores)
  window.history.pushState({}, '', '/board?storeId=sofa-coffee')
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('今日看板', () => {
  it('一屏三个数：卖出、卖得最多、最忙时段', async () => {
    render(<App />)
    const list = await screen.findByRole('region', { name: '今日三个数' })
    expect(list).toHaveTextContent('卖出12份')
    expect(list).toHaveTextContent('卖得最多美式咖啡')
    expect(list).toHaveTextContent('最忙时段09:00–10:00')
    expect(summaryMock).toHaveBeenCalledWith('sofa-coffee')
  })

  it('今天没订单：只写一句人话，不摆一排 0', async () => {
    summaryMock.mockResolvedValue({ storeId: 'sofa-coffee', count: 0, topItem: null, busiestHour: null })
    render(<App />)
    expect(await screen.findByText('今天还没有订单')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '今日三个数' })).toBeNull()
    expect(screen.queryByText('0')).toBeNull()
  })

  it('地址里没带 storeId：先取门店清单，默认看第一家', async () => {
    window.history.pushState({}, '', '/board')
    render(<App />)
    expect(await screen.findByText('SOFA COFFEE 悦达889店')).toBeInTheDocument()
    expect(summaryMock).toHaveBeenCalledWith('sofa-coffee')
  })

  it('连不上：中文提示 + 重试', async () => {
    summaryMock.mockRejectedValueOnce(new ApiError('连不上门店服务，请检查网络后重试', 'network'))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('连不上门店服务，请检查网络后重试')
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByRole('region', { name: '今日三个数' })).toBeInTheDocument()
  })

  it('页签根页保留底部导航', async () => {
    render(<App />)
    expect(await screen.findByRole('navigation', { name: '主导航' })).toBeInTheDocument()
  })
})
