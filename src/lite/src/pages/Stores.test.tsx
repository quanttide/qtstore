// 门店清单页：卡片信息齐、点卡进详情、空态与出错都有话说
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import { ApiError } from '../services/api'
import { listStores } from '../services/stores'
import { testStores } from '../test/fixtures'

vi.mock('../services/stores', () => ({ listStores: vi.fn(), getStore: vi.fn() }))

const listStoresMock = vi.mocked(listStores)

beforeEach(() => {
  listStoresMock.mockResolvedValue(testStores)
  window.history.pushState({}, '', '/')
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('门店清单页', () => {
  it('每张卡给出店名、一句介绍、营业时间', async () => {
    render(<App />)
    expect(await screen.findByText('SOFA COFFEE')).toBeInTheDocument()
    expect(screen.getByText('悦达889店')).toBeInTheDocument()
    expect(screen.getByText('日咖夜酒；营业至凌晨 1 点')).toBeInTheDocument()
    expect(screen.getByText('营业 10:30–次日 01:00')).toBeInTheDocument()
  })

  it('没有营业时间就写「待确认」，不留空行', async () => {
    render(<App />)
    await screen.findByText('朱家牛肉汤馆')
    expect(screen.getByText('营业时间待确认')).toBeInTheDocument()
  })

  it('卡片链到门店详情', async () => {
    render(<App />)
    const link = await screen.findByRole('link', { name: 'SOFA COFFEE 悦达889店 门店详情' })
    expect(link).toHaveAttribute('href', '/store/sofa-coffee')
  })

  it('一家店都没收录：说清楚，不显示空白页', async () => {
    listStoresMock.mockResolvedValue([])
    render(<App />)
    expect(await screen.findByText('还没有收录门店')).toBeInTheDocument()
  })

  it('连不上服务：中文提示 + 一个重新加载按钮', async () => {
    listStoresMock.mockRejectedValueOnce(new ApiError('连不上门店服务，请检查网络后重试', 'network'))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('连不上门店服务，请检查网络后重试')
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByText('SOFA COFFEE')).toBeInTheDocument()
  })
})
