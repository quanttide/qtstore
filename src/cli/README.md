# qtstore-cli

量潮街遇门店命令行工具：查接口活没活、列门店、看单店详情。输出面向人读，不打印原始 JSON。

## 安装

```bash
cargo install --path .
```

装完的二进制叫 `qtstore`。

## 命令

```bash
qtstore health                 # GET /healthz，输出 ok 与版本，如 "ok 0.2.2"
qtstore store list             # GET /stores，两列表格：店名、营业时间
qtstore store get sofa-coffee  # GET /stores/sofa-coffee，输出该店详情
```

`store list` 是短表格，末行带总数；没写营业时间的店显示「待确认」。
`store get` 按 `src/site/data/schema.md` 的字段逐项印，空着的文本不印，布尔按三态印（有 / 无 / 待确认）。
`store get` 碰到 404 说「没这家店」并以退出码 3 收尾。

### 基址

```bash
export QTSTORE_API_BASE_URL=http://localhost:8080   # 缺省就是这个
qtstore store list --base-url https://store.example.com
```

`--base-url` 优先于环境变量 `QTSTORE_API_BASE_URL`。

## 依赖的接口

| 命令 | 方法 | 路径 | 期望返回 |
|------|------|------|----------|
| `health` | GET | `/healthz` | JSON 对象，`{"status":"ok","version":"0.2.2"}` |
| `store list` | GET | `/stores` | 门店数组（或 `{"stores": [...]}`），字段同 `src/site/data/schema.md` |
| `store get` | GET | `/stores/{id}` | 单个门店对象；不存在时 404 |

## 退出码

| 码 | 含义 |
|:--:|------|
| 0 | 跑通 |
| 2 | 用法或环境错：连不上、HTTP 非 404 失败、返回体不是 JSON |
| 3 | 目标缺席：没这家店（404） |

## 开发

```bash
cargo build
cargo test          # 解析与格式化的单测 + 假接口的端到端用例
cargo clippy -- -D warnings
cargo fmt --check
```
