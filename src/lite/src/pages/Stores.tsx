import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../services/api'
import { listStores } from '../services/stores'
import { storeHours, storeIntro, storeTitle } from '../models/store'
import type { Store } from '../models/store'
import { storePath } from '../routes'

type StoresState =
  | { status: 'loading' }
  | { status: 'ready'; stores: Store[] }
  | { status: 'error'; message: string }

// 门店清单：一屏就是「这家店叫什么、是家什么店、什么时候开门、点进去下单」
export default function Stores() {
  const [state, setState] = useState<StoresState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    listStores()
      .then((stores) => {
        if (alive) {
          setState({ status: 'ready', stores })
        }
      })
      .catch((reason: unknown) => {
        if (alive) {
          setState({ status: 'error', message: errorMessage(reason, '门店没加载出来，请稍后重试') })
        }
      })
    return () => {
      alive = false
    }
  }, [attempt])

  // 重试：先回到骨架态，再改 attempt 触发重新取数
  function reload() {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  return (
    <div className="page">
      <header className="pageHead">
        <h1>门店</h1>
        <p className="pageLead">量潮街遇 · 看店、下单</p>
      </header>

      {state.status === 'error' && (
        <div className="notice" role="alert">
          <p>{state.message}</p>
          <button type="button" className="btnPrimary" onClick={reload}>
            重新加载
          </button>
        </div>
      )}

      {state.status === 'loading' && <p className="hint">正在加载门店…</p>}

      {state.status === 'ready' && state.stores.length === 0 && (
        <div className="notice">
          <p>还没有收录门店</p>
          <p className="hint">先在 src/site/data/stores.json 收录一家，这里就有内容了</p>
        </div>
      )}

      {state.status === 'ready' && state.stores.length > 0 && (
        <ul className="storeList">
          {state.stores.map((store) => (
            <li key={store.id}>
              <Link className="storeCard" to={storePath(store.id)} aria-label={`${storeTitle(store)} 门店详情`}>
                <span className="storeCardTop">
                  <span className="storeName">{store.name}</span>
                  {store.branch !== undefined && <span className="storeBranch">{store.branch}</span>}
                </span>
                <span className="storeIntro">{storeIntro(store)}</span>
                <span className="storeFoot">
                  <span className="storeHours">{storeHours(store)}</span>
                  {store.category !== undefined && <span className="chip">{store.category}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
