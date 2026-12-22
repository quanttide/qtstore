import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../services/api'
import { getOrderSummary } from '../services/orders'
import type { OrderSummary } from '../models/order'
import { listStores } from '../services/stores'
import { storeTitle } from '../models/store'

type BoardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty'; storeName?: string; note: string }
  | { status: 'ready'; storeName?: string; summary: OrderSummary }

// 今日看板：一屏三个数，不画图
export default function Board() {
  const [searchParams] = useSearchParams()
  const wantedId = searchParams.get('storeId') ?? ''
  const [state, setState] = useState<BoardState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true

    async function load(): Promise<BoardState> {
      let storeId = wantedId
      let storeName: string | undefined
      if (storeId === '') {
        // 没指定门店就看第一家：看板是给「这家店的店长」看的，不做多店切换，免得一屏塞两个控件
        const stores = await listStores()
        if (stores.length === 0) {
          return { status: 'empty', note: '还没有收录门店' }
        }
        storeId = stores[0].id
        storeName = storeTitle(stores[0])
      }
      const summary = await getOrderSummary(storeId)
      if (summary.count === 0) {
        return { status: 'empty', note: '今天还没有订单', ...(storeName === undefined ? {} : { storeName }) }
      }
      return { status: 'ready', summary, ...(storeName === undefined ? {} : { storeName }) }
    }

    load()
      .then((next) => {
        if (alive) {
          setState(next)
        }
      })
      .catch((reason: unknown) => {
        if (alive) {
          setState({ status: 'error', message: errorMessage(reason, '看板没加载出来，请稍后重试') })
        }
      })
    return () => {
      alive = false
    }
  }, [wantedId, attempt])

  function reload() {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  const storeName =
    state.status === 'ready' || state.status === 'empty' ? state.storeName ?? '今天到现在' : '今天到现在'

  return (
    <div className="page">
      <header className="pageHead">
        <h1>今日看板</h1>
        <p className="pageLead">{storeName}</p>
      </header>

      {state.status === 'loading' && <p className="hint">正在加载看板…</p>}

      {state.status === 'error' && (
        <div className="notice" role="alert">
          <p>{state.message}</p>
          <button type="button" className="btnPrimary" onClick={reload}>
            重新加载
          </button>
        </div>
      )}

      {state.status === 'empty' && (
        <div className="boardEmpty">
          <p className="boardEmptyText">{state.note}</p>
          <p className="hint">下单之后，这里会显示卖出份数、卖得最多的商品和最忙的时段</p>
        </div>
      )}

      {state.status === 'ready' && (
        <section className="boardList" aria-label="今日三个数">
          <div className="boardRow">
            <span className="boardLabel">卖出</span>
            <span className="boardValue">
              {state.summary.count}
              <small>份</small>
            </span>
          </div>
          <div className="boardRow">
            <span className="boardLabel">卖得最多</span>
            <span className="boardValue">{state.summary.topItem ?? '—'}</span>
          </div>
          <div className="boardRow">
            <span className="boardLabel">最忙时段</span>
            <span className="boardValue">{state.summary.busiestHour ?? '—'}</span>
          </div>
        </section>
      )}
    </div>
  )
}
