// 门店服务：清单包装、单店两种包法、协议错误不外泄
import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, ApiError } from './api'
import { getStore, listStores, parseStore } from './stores'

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

describe('listStores', () => {
  it('取回 {"stores":[…]} 并保留可选字段', async () => {
    stubJson({
      stores: [
        {
          id: 'sofa-coffee',
          name: 'SOFA COFFEE',
          branch: '悦达889店',
          hours: '10:30–次日 01:00',
          menuTags: ['咖啡', '手作甜品', ''],
          bestFor: ['单人久坐'],
        },
      ],
    })
    const stores = await listStores()
    expect(stores).toHaveLength(1)
    expect(stores[0]).toMatchObject({
      id: 'sofa-coffee',
      name: 'SOFA COFFEE',
      branch: '悦达889店',
      hours: '10:30–次日 01:00',
    })
    // 空标签当没写，不让界面上出现一个空 pill
    expect(stores[0].menuTags).toEqual(['咖啡', '手作甜品'])
  })

  it('字段缺省就真的缺省（不补空串），交给规范层的「待确认」', async () => {
    stubJson({ stores: [{ id: 'zhujia-beef-soup', name: '朱家牛肉汤馆' }] })
    const stores = await listStores()
    expect(stores[0].hours).toBeUndefined()
    expect(stores[0].phone).toBeUndefined()
  })

  it('请求清单的地址就是 /stores', async () => {
    const mock = stubJson({ stores: [] })
    await listStores()
    expect((mock.mock.calls[0] as [string])[0]).toBe(`${API_BASE_URL}/stores`)
  })

  it('缺 stores 包装：报协议错误，不返回空数组糊弄页面', async () => {
    stubJson({ data: [] })
    await expect(listStores()).rejects.toMatchObject({ kind: 'payload', message: '门店清单的数据格式不对' })
  })

  it('门店缺 id 或店名：报协议错误并说清是门店数据', async () => {
    stubJson({ stores: [{ name: '没有 id 的店' }] })
    await expect(listStores()).rejects.toBeInstanceOf(ApiError)
    await expect(listStores()).rejects.toThrow(/门店的数据格式不对/)
  })
})

describe('getStore', () => {
  it('单店直接给字段', async () => {
    stubJson({ id: 'jin-gallery', name: '槿·画廊·咖啡', hours: '每日 09:00–22:00' })
    const store = await getStore('jin-gallery')
    expect(store.name).toBe('槿·画廊·咖啡')
  })

  it('单店包一层 {"store":{…}} 也认', async () => {
    stubJson({ store: { id: 'sofa-coffee', name: 'SOFA COFFEE' } })
    const store = await getStore('sofa-coffee')
    expect(store.id).toBe('sofa-coffee')
  })

  it('id 先转义再拼路径', async () => {
    const mock = stubJson({ id: 'a b', name: '空格店' })
    await getStore('a b')
    expect((mock.mock.calls[0] as [string])[0]).toBe(`${API_BASE_URL}/stores/a%20b`)
  })

  it('404 带状态码抛给页面，由页面决定说「这家店没找到」', async () => {
    stubJson({ error: '门店不存在' }, 404)
    await expect(getStore('nope')).rejects.toMatchObject({ kind: 'http', status: 404 })
  })
})

describe('parseStore', () => {
  it('文本字段为空串等于没写', () => {
    const store = parseStore({ id: 'x', name: 'X', hours: '   ', phone: '' })
    expect(store.hours).toBeUndefined()
    expect(store.phone).toBeUndefined()
  })
})
