# 站点源码

街遇（JIEYU，量潮旗下品牌）的正式站点，分三层：`index.html` 是门店发现页，`stores/{id}.html` 是门店详情页，`about.html` 是关于街遇与信息规范。

## 目录

```
src/site/
├── index.html            # 街遇首页：发现门店
├── about.html            # 关于街遇：品牌、价值、信息状态
├── 404.html
├── stores/                    # 门店页（手写单文件 HTML）
│   ├── sofa-coffee.html       # SOFA COFFEE 首页：主视觉 / 核心体验 / 值得关注 / 到店
│   ├── sofa-coffee-detail.html  # 完整菜单、活动、来历
│   ├── jin-gallery.html       # 槿·画廊·咖啡 首页
│   └── jin-gallery-detail.html  # 全部出品、活动、贴士
└── data/
    ├── stores.json       # 门店数据（唯一事实源）
    └── schema.md         # 字段定义与业务约定
```

## 收录一家新店

1. 按 `data/schema.md` 在 `data/stores.json` 追加对象（没核实的字段不写）。
2. 门店首页写到 `stores/{id}.html`（四段：主视觉 / 核心体验 / 值得关注 / 到店），细节写到 `stores/{id}-detail.html`，并在 `index.html` 的「已经收录」里加一张卡片。
3. 提交并推送 `site/vX.Y.Z` tag（qtcloud-devops release publish），流水线自动上传 OSS 并刷新 CDN。
