// 壳的冒烟测试：三个页签、未知路径回门店、我的页把「没做」说清楚
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from './App'
import { getOrderSummary } from './services/orders'
import { listStores } from './services/stores'
import { testStores } from './test/fixtures'

vi.mock('./services/stores', () => ({ listStores: vi.fn(), getStore: vi.fn() }))
vi.mock('./services/orders', () => ({ createOrder: vi.fn(), getOrderSummary: vi.fn(), listOrders: vi.fn() }))

const listStoresMock = vi.mocked(listStores)
const summaryMock = vi.mocked(getOrderSummary)

beforeEach(() => {
  listStoresMock.mockResolvedValue(testStores)
  summaryMock.mockResolvedValue({ storeId: 'sofa-coffee', count: 0, topItem: null, busiestHour: null })
  window.history.pushState({}, '', '/')
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('应用外壳', () => {
  it('底部三个页签：门店 → 看板 → 我的', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: '主导航' })
    expect(nav.querySelectorAll('.tabItem')).toHaveLength(3)
    for (const label of ['门店', '看板', '我的']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  it('我的：占位说明，不做假登录', () => {
    window.history.pushState({}, '', '/mine')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '我的' })).toBeInTheDocument()
    expect(screen.getByText('登录与个人设置还没做')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('未知路径回门店清单', async () => {
    window.history.pushState({}, '', '/whatever')
    render(<App />)
    expect(await screen.findByText('SOFA COFFEE')).toBeInTheDocument()
  })
})
