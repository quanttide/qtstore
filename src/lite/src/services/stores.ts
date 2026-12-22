// 门店服务：GET /stores（清单）、GET /stores/{id}（单店）
import { ApiError, apiRequest, asObject, asText, optionalText } from './api'
import type { Store } from '../models/store'

const TEXT_FIELDS = [
  'name',
  'branch',
  'city',
  'category',
  'zone',
  'address',
  'hours',
  'phone',
  'priceRange',
  'notes',
  'intro',
] as const

/** 校验只到「渲染不炸」这一层：缺 id 或店名就是协议错误，其余文本字段缺省按规范显示待确认 */
export function parseStore(value: unknown): Store {
  const raw = asObject(value, '门店')
  const id = asText(raw.id, '门店')
  const name = asText(raw.name, '门店')
  const store: Store = { id, name }
  for (const field of TEXT_FIELDS) {
    const text = optionalText(raw[field])
    if (text !== null) {
      store[field] = text
    }
  }
  for (const listField of ['menuTags', 'bestFor'] as const) {
    const list = raw[listField]
    if (Array.isArray(list)) {
      store[listField] = list.filter(
        (entry): entry is string => typeof entry === 'string' && entry.trim() !== '',
      )
    }
  }
  return store
}

/** 门店清单：GET /stores → {"stores":[{…}]} */
export async function listStores(): Promise<Store[]> {
  const body = await apiRequest<unknown>('/stores')
  const root = asObject(body, '门店清单')
  if (!Array.isArray(root.stores)) {
    throw new ApiError('门店清单的数据格式不对', 'payload')
  }
  return root.stores.map(parseStore)
}

/** 单店：GET /stores/{id}；单店体既可能直接给字段，也可能包一层 {"store":{…}}，两种都认 */
export async function getStore(id: string): Promise<Store> {
  const body = await apiRequest<unknown>(`/stores/${encodeURIComponent(id)}`)
  const root = asObject(body, '门店')
  return parseStore('store' in root ? root.store : root)
}
