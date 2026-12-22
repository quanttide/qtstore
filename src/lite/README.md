# qtstore-lite

街遇门店的手机端：看门店、下单、看今日看板。教学仓的示范端，业务只有这三件事。

## 这端是什么

顾客与店长在手机上打开的一屏应用（React 19 + Vite + TypeScript）：

- **门店清单** —— 收录了哪些店，每张卡一句话说清是家什么店、什么时候开门；
- **门店详情 + 下单** —— 看门店事实，填商品、数量、价格，选堂食或带走，提交拿单号；
- **今日看板** —— 一屏三个数：卖出多少份、卖得最多、哪个时段最忙。

界面上只守一条：手机竖屏一屏看完当前页的主要动作，**一个屏幕只有一个主要按钮**。
底部三个页签（门店 / 看板 / 我的），门店详情是压入页（带返回、隐藏页签）。

`我的` 是占位页，明说「登录与个人设置还没做」，不做假登录。

## 怎么起

```bash
cd src/lite
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build，产物在 dist/
npm run preview    # 预览产物
npm test           # vitest run
npm run lint       # eslint（flat config）
```

接口基址取环境变量 `VITE_QTSTORE_API_BASE_URL`，缺省 `http://localhost:8080`：

```bash
VITE_QTSTORE_API_BASE_URL=https://api.example.com/qtstore npm run build
```

产物按 `es2017` 编译：顾客多用微信内置浏览器打开，老内核解析不了 `?.`、`??` 这类语法，整包不执行就是白屏。

## 依赖哪个接口

qtstore-provider（并行实现中），契约如下，错误体统一 `{"error":"…"}`：

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/healthz` | 健康检查 |
| GET | `/stores` | `{"stores":[{…}]}`，门店清单 |
| GET | `/stores/{id}` | 单店；直接给字段或包一层 `{"store":{…}}` 都认 |
| POST | `/orders` | body `{storeId,items:[{name,qty,price}],dineIn}`，201 回 `{"order":{…}}` |
| GET | `/orders?storeId=` | `{"orders":[…]}`
| GET | `/orders/summary?storeId=` | `{"storeId",count,topItem,busiestHour}`，看板三数 |

门店字段与站点同源：`src/site/data/schema.md`。Lite 只声明自己用得到的字段（id/name/branch/city/category/zone/address/hours/phone/priceRange/menuTags/bestFor/notes），缺字段按规范显示「待确认」，不编值。看板不带 `storeId` 时先拉门店清单、默认看第一家，不做多店切换。

## 工程结构

```
src/lite/
├── index.html               # 手机 viewport，无 JS 时也有「正在加载门店…」兜底
├── vite.config.ts           # React 插件 + es2017 产物
├── vitest.config.ts         # jsdom + jest-dom 断言
├── eslint.config.js         # eslint 9 flat config
├── src/
│   ├── App.tsx              # 壳：内容区 + 底部页签
│   ├── routes.ts            # 路由与页签的唯一来源
│   ├── main.tsx
│   ├── index.css / App.css  # 设计令牌 + 移动端版式
│   ├── pages/
│   │   ├── Stores.tsx       # 门店清单
│   │   ├── StoreDetail.tsx  # 详情 + 下单表单
│   │   ├── Board.tsx        # 今日看板
│   │   └── Mine.tsx         # 占位
│   ├── components/TabBar.tsx
│   ├── services/
│   │   ├── api.ts           # fetch 封装：基址、8 秒超时、错误映射成人话
│   │   ├── stores.ts        # GET /stores、GET /stores/{id}
│   │   └── orders.ts        # POST /orders、GET /orders、GET /orders/summary
│   ├── models/              # 门店与订单的类型、金额、表单行校验
│   └── test/fixtures.ts     # 页面测试夹具
```

## 出错时说什么

服务层只有一种错误：`ApiError`，`message` 一律是能直接给顾客看的中文。

| 情况 | 界面上的话 |
|------|-----------|
| 网络不通 | 连不上门店服务，请检查网络后重试 |
| 8 秒没回 | 请求超时了，请稍后重试 |
| 4xx / 5xx 带 `{"error"}` | 原样用服务端那句 |
| 5xx 没有错误体 | 门店服务暂时不可用，请稍后重试 |
| 载荷不是 JSON | 服务返回的内容看不懂，请稍后重试 |
| 形状不对（缺 stores 等） | …的数据格式不对 |

浏览器的 `Failed to fetch`、AbortError、原始堆栈都不会漏到界面上。

## 测试

- 服务层：请求地址与载荷、超时、网络断开、错误体映射、载荷校验（`services/*.test.ts`）；
- 表单：行校验与金额（`models/order.test.ts`）；
- 页面：清单渲染与跳转、下单成功显示单号、堂食开关、增删行、看板空态与出错重试（`pages/*.test.tsx`）；
- 壳：三个页签、未知路径回门店、我的占位（`App.test.tsx`）。

`npm test` 共 59 个用例，fetch 全部 mock，不发真请求。

## 约定

- 不 commit、不发版由仓的流水线管；本目录只负责源码。
- 文案与错误一律中文，不用「加载失败」这种没有下文的词。
- 数字大字、不做图表；空数据写一句人话（「今天还没有订单」）。
