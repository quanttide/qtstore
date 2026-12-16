# 站点源码

量潮门店中心的正式站点：`index.html` 是一页宣传页，讲清门店中心做什么、给谁用、已经收录了哪家店；每家门店一页，放在 `stores/`。

## 目录

```
src/site/
├── index.html            # 宣传页（静态，不读数据）
├── 404.html
├── stores/               # 门店宣传页（每店一页，手写单文件 HTML）
│   └── jin-gallery.html  # 槿·画廊·咖啡
└── data/
    ├── stores.json       # 门店数据（唯一事实源）
    └── schema.md         # 字段定义与业务约定
```

SOFA COFFEE 的门店宣传站暂放实验室 `quanttide-store-lab` 的 `src/lite/`，待独立仓建立后再迁。

## 收录一家新店

1. 按 `data/schema.md` 在 `data/stores.json` 追加对象（没核实的字段不写）。
2. 门店宣传页写到 `stores/{id}.html`，并在 `index.html` 的「已经收录」里加一张卡片。
3. 提交并推送 `site/vX.Y.Z` tag（qtcloud-devops release publish），流水线自动上传 OSS 并刷新 CDN。
