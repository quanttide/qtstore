# qtstore-provider

qtstore 的数据面。两块，口径刻意分得很清：

- **门店只读**：启动时把 `src/site/data/stores.json` 读进内存，字段名与 JSON 标签跟 `schema.md` 完全一致（可选字段缺省即省略，对应站点的「待确认」）。事实源只有那一份文件，provider 不回写、不另存一份。
- **订单只写内存**：`POST /orders` 追加一条，进程内有效，**重启即清空**。不落盘、不对账、不接支付——真单据以门店收银系统为准，这里只是「这一趟点了什么」的聚合视图，供教学与演示。

只依赖 Go 标准库（`net/http`、`encoding/json`、`sync`），无第三方模块，无 `go.sum`。

## 运行

```bash
cd src/provider

# 缺省：监听 8080，门店数据取 ../site/data/stores.json
go run ./cmd/server

# 指定端口与数据文件（从别的目录启动时必须给绝对路径）
QTSTORE_PORT=8099 \
QTSTORE_STORES_FILE="$(pwd)/../site/data/stores.json" \
go run ./cmd/server
```

### 环境变量

| 变量 | 默认 | 说明 |
|------|------|------|
| `QTSTORE_PORT` | `8080` | 监听端口；值里已带冒号（如 `:8080`）则原样使用 |
| `QTSTORE_STORES_FILE` | `../site/data/stores.json` | 门店数据文件，按进程工作目录解析；缺省值指望在 `src/provider` 下启动 |

启动即校验数据：文件缺失、JSON 非法、`id` 缺失或重复都直接退出，不带半份数据上线。

## 路由

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/healthz` | `{"status":"ok","version":"0.1.0-alpha.1"}` |
| GET | `/version` | `{"version":"0.1.0-alpha.1"}` |
| GET | `/stores` | `{"stores":[…]}`，门店数组，字段与 `stores.json` 原文一致 |
| GET | `/stores/{id}` | 单个门店；不存在回 404 |
| POST | `/orders` | 下单，201 回 `{"order":{…,"id":"ord-1","createdAt":"…"}}` |
| GET | `/orders?storeId=` | `{"orders":[…]}`；不带 `storeId` 给全量 |
| GET | `/orders/summary?storeId=` | 该店聚合：`{"storeId":…,"count":份数,"topItem":"…","busiestHour":"HH"}` |

错误体统一是 `{"error":"…"}`。

### 下单

```bash
curl -sS -X POST localhost:8080/orders \
  -H 'Content-Type: application/json' \
  -d '{"storeId":"sofa-coffee","items":[{"name":"咖啡","qty":2,"price":12}],"dineIn":true}'
```

- `id` 进程内自增，形如 `ord-1`；`createdAt` 是 RFC3339（本地时区带偏移）。
- 缺 `storeId`、`items` 为空、某行没有菜名或份数不是正数，都回 400。
- `POST /orders` 不校验门店是否存在：门店目录是只读事实源，订单表只关心 `storeId` 这个键。

### 聚合口径

- `count`：该店所有订单的 `qty` 之和（份数，不是单数）。
- `topItem`：按 `qty` 合计最多的菜名；并列取字典序更小者。
- `busiestHour`：单量最多的整点（`CreatedAt` 的本地小时，两位 `HH`，如 `09`）；并列取更早的钟点。
- 该店没有订单时：`count` 为 `0`，`topItem`、`busiestHour` 为空串。

## 测试

```bash
go build ./... && go vet ./... && go test ./...
```

- `internal/store`：读文件 / 读内存字节、字段名与缺省字段保持、`id` 校验、`List` 返回副本。
- `internal/order`：`id` 与 `createdAt`、入参校验、深拷贝、按店过滤、summary 的份数 / 头名 / 高峰小时与并列规则、8×25 并发下单。
- `cmd/server`：端到端 httptest，读**真** `stores.json`，比对 `/stores` 条数与文件一致、下单后 summary 的 `count` 与 `topItem` 对得上。

## 镜像

`Dockerfile` 多阶段构建，`CGO_ENABLED=0`，最终镜像只带二进制（不带门店数据）：

```bash
docker build -t qtstore-provider .
docker run --rm -p 8080:8080 -v "$PWD/../site/data/stores.json:/data/stores.json:ro" qtstore-provider
```

镜像里 `QTSTORE_STORES_FILE` 默认 `/data/stores.json`，把门店数据挂到那里即可；换端口用 `-e QTSTORE_PORT=…`。
