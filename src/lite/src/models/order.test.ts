// 表单行的校验与金额显示：不合法就给一句人话，不抛异常
import { describe, expect, it } from 'vitest'
import { formatMoney, parseOrderRows, totalOf } from './order'
import type { OrderDraftRow } from './order'

function row(partial: Partial<OrderDraftRow>): OrderDraftRow {
  return { key: Math.random().toString(36), name: '', qty: '1', price: '', ...partial }
}

describe('parseOrderRows', () => {
  it('字符串行转成接口要的条目', () => {
    const parsed = parseOrderRows([
      row({ name: '美式咖啡', qty: '2', price: '28' }),
      row({ name: '提拉米苏', qty: '1', price: '26.5' }),
    ])
    expect(parsed).toEqual({
      items: [
        { name: '美式咖啡', qty: 2, price: 28 },
        { name: '提拉米苏', qty: 1, price: 26.5 },
      ],
    })
  })

  it('三列全空的行跳过，不拦着用户提交', () => {
    const parsed = parseOrderRows([row({}), row({ name: '美式咖啡', qty: '1', price: '28' })])
    expect('items' in parsed && parsed.items).toHaveLength(1)
  })

  it('全空：先让用户填一行', () => {
    expect(parseOrderRows([row({})])).toEqual({ error: '先填一行商品再提交' })
  })

  it('有数量没商品名：点名第几行', () => {
    expect(parseOrderRows([row({ qty: '2', price: '28' })])).toEqual({ error: '第 1 行还差商品名' })
  })

  it('数量不是正整数：说清要求', () => {
    expect(parseOrderRows([row({ name: '美式', qty: '0', price: '28' })])).toEqual({ error: '第 1 行的数量要填 1 以上的整数' })
    expect(parseOrderRows([row({ name: '美式', qty: '1.5', price: '28' })])).toEqual({ error: '第 1 行的数量要填 1 以上的整数' })
  })

  it('价格为负或不是数字：拦下', () => {
    expect(parseOrderRows([row({ name: '美式', qty: '1', price: '-1' })])).toEqual({ error: '第 1 行的价格要填 0 以上的数字' })
    expect(parseOrderRows([row({ name: '美式', qty: '1', price: 'abc' })])).toEqual({ error: '第 1 行的价格要填 0 以上的数字' })
  })

  it('第二行错就点第二行', () => {
    expect(parseOrderRows([row({ name: '美式', qty: '1', price: '28' }), row({ name: '', qty: '1', price: '9' })])).toEqual({
      error: '第 2 行还差商品名',
    })
  })
})

describe('金额', () => {
  it('去掉多余的零，不丢小数', () => {
    expect(formatMoney(28)).toBe('28')
    expect(formatMoney(26.5)).toBe('26.5')
    expect(formatMoney(26.05)).toBe('26.05')
  })

  it('合计按数量乘单价', () => {
    expect(totalOf([{ name: '美式', qty: 2, price: 28 }, { name: '提拉米苏', qty: 1, price: 26.5 }])).toBe(82.5)
    expect(totalOf([])).toBe(0)
  })
})
