import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../services/api'
import { getStore } from '../services/stores'
import { createOrder } from '../services/orders'
import { formatMoney, parseOrderRows, totalOf } from '../models/order'
import type { OrderDraftRow } from '../models/order'
import { PENDING_LABEL, storeTitle } from '../models/store'
import type { Store } from '../models/store'
import { ROUTE_PATHS } from '../routes'

let rowSeq = 0

function makeRow(): OrderDraftRow {
  rowSeq += 1
  return { key: `row-${rowSeq}`, name: '', qty: '1', price: '' }
}

type RowField = 'name' | 'qty' | 'price'

// 下单表单：三列（商品名/数量/价格），可增行删行，堂食带走一个开关
function OrderForm({ storeId }: { storeId: string }) {
  const [rows, setRows] = useState<OrderDraftRow[]>(() => [makeRow()])
  const [dineIn, setDineIn] = useState(true)
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  function updateRow(key: string, field: RowField, value: string) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, [field]: value } : row)))
  }

  function addRow() {
    setRows((current) => [...current, makeRow()])
  }

  function removeRow(key: string) {
    setRows((current) => {
      const rest = current.filter((row) => row.key !== key)
      return rest.length > 0 ? rest : [makeRow()]
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parseOrderRows(rows)
    if ('error' in parsed) {
      setFormError(parsed.error)
      return
    }
    setFormError(null)
    setDone(null)
    setPending(true)
    try {
      const order = await createOrder({ storeId, items: parsed.items, dineIn })
      setDone(`已下单 · 单号 ${order.id}`)
      setRows([makeRow()])
    } catch (reason) {
      setFormError(errorMessage(reason, '没下成功，请稍后重试'))
    } finally {
      setPending(false)
    }
  }

  const estimated = parseOrderRows(rows)

  return (
    <form className="orderForm" onSubmit={handleSubmit} noValidate>
      <div className="orderHead">
        <h2>下单</h2>
        <button
          type="button"
          role="switch"
          aria-checked={dineIn}
          className={`switch${dineIn ? ' on' : ''}`}
          onClick={() => setDineIn((current) => !current)}
        >
          <span className="switchTrack" aria-hidden="true">
            <span className="switchKnob" />
          </span>
          <span className="switchText">{dineIn ? '堂食' : '带走'}</span>
        </button>
      </div>

      <div className="orderGrid" aria-hidden="true">
        <span>商品</span>
        <span>数量</span>
        <span>价格</span>
      </div>

      {rows.map((row, index) => (
        <div className="orderRow" key={row.key}>
          <input
            className="orderInput orderInputName"
            aria-label={`第${index + 1}行商品名`}
            placeholder="美式咖啡"
            value={row.name}
            onChange={(event) => updateRow(row.key, 'name', event.target.value)}
          />
          <input
            className="orderInput"
            aria-label={`第${index + 1}行数量`}
            inputMode="numeric"
            type="number"
            min="1"
            step="1"
            value={row.qty}
            onChange={(event) => updateRow(row.key, 'qty', event.target.value)}
          />
          <input
            className="orderInput"
            aria-label={`第${index + 1}行价格`}
            inputMode="decimal"
            type="number"
            min="0"
            step="0.01"
            placeholder="28"
            value={row.price}
            onChange={(event) => updateRow(row.key, 'price', event.target.value)}
          />
          <button
            type="button"
            className="rowRemove"
            aria-label={`删除第${index + 1}行`}
            onClick={() => removeRow(row.key)}
          >
            ×
          </button>
        </div>
      ))}

      <div className="orderActions">
        <button type="button" className="btnGhost" onClick={addRow}>
          ＋ 加一行
        </button>
        {!('error' in estimated) && (
          <span className="orderTotal">合计 {formatMoney(totalOf(estimated.items))} 元</span>
        )}
      </div>

      {formError !== null && (
        <p className="formError" role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className="btnPrimary btnBlock" disabled={pending}>
        {pending ? '提交中…' : '提交'}
      </button>

      {done !== null && (
        <p className="orderDone" role="status">
          {done}
        </p>
      )}
    </form>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

type DetailState =
  | { status: 'loading' }
  | { status: 'ready'; store: Store }
  | { status: 'error'; message: string }

// 门店详情：只留顾客下单前真会看的几行事实，剩下的屏幅给表单
export default function StoreDetail() {
  const { id = '' } = useParams()
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    getStore(id)
      .then((store) => {
        if (alive) {
          setState({ status: 'ready', store })
        }
      })
      .catch((reason: unknown) => {
        if (!alive) {
          return
        }
        if (reason instanceof ApiError && reason.status === 404) {
          setState({ status: 'error', message: '这家店没找到' })
          return
        }
        setState({ status: 'error', message: errorMessage(reason, '门店没加载出来，请稍后重试') })
      })
    return () => {
      alive = false
    }
  }, [id, attempt])

  function reload() {
    setState({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  // 从一家店切到另一家店时组件不重挂：旧店的数据不能当成新店来显示
  const view: DetailState = state.status === 'ready' && state.store.id !== id ? { status: 'loading' } : state

  return (
    <div className="page">
      <Link className="backLink" to={ROUTE_PATHS.stores}>
        ← 门店
      </Link>

      {view.status === 'error' && (
        <div className="notice" role="alert">
          <p>{view.message}</p>
          <button type="button" className="btnPrimary" onClick={reload}>
            重新加载
          </button>
        </div>
      )}

      {view.status === 'loading' && <p className="hint">正在加载门店…</p>}

      {view.status === 'ready' && (
        <>
          <header className="pageHead pageHeadTight">
            <h1>{storeTitle(view.store)}</h1>
            {view.store.category !== undefined && <p className="pageLead">{view.store.category}</p>}
          </header>

          <dl className="facts">
            <Fact label="营业" value={view.store.hours?.trim() || PENDING_LABEL} />
            <Fact label="地址" value={view.store.address ?? PENDING_LABEL} />
            {view.store.phone !== undefined && <Fact label="电话" value={view.store.phone} />}
            {view.store.priceRange !== undefined && (
              <Fact label="人均" value={view.store.priceRange.replace(/^人均/, '').trim() || view.store.priceRange} />
            )}
          </dl>

          {view.store.menuTags !== undefined && view.store.menuTags.length > 0 && (
            <p className="chips">
              {view.store.menuTags.map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </p>
          )}

          <OrderForm storeId={view.store.id} />
        </>
      )}
    </div>
  )
}
