# 站点源码

量潮门店中心的正式站点，门店列表 `index.html`（按片区列出门店卡片，运行时读 `data/stores.json`）。

## 目录

```
src/site/
├── index.html        # 门店列表（按片区列门店卡片，运行时读 data/stores.json）
├── data/
│   ├── stores.json   # 门店数据（唯一事实源）
│   └── schema.md     # 字段定义与业务约定
└── 404.html
```

门店主页的生成（数据 + 模板 → 页面）暂放实验室 `quanttide-store-lab` 的 `src/lite/`，待独立仓建立后再迁。

## 加一家新店

1. 按 `data/schema.md` 在 `data/stores.json` 末尾追加对象（没核实的字段不写）。
2. 本地打开 `index.html` 检查。
3. 提交并推送 `site/vX.Y.Z` tag（qtcloud-devops release publish），流水线自动构建上传并刷新 CDN。
