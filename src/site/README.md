# 站点源码

量潮门店中心的正式站点：`index.html` 是一页宣传页，讲清门店中心做什么、给谁用、已经收录了哪家店。

## 目录

```
src/site/
├── index.html        # 宣传页（静态，不读数据）
├── 404.html
└── data/
    ├── stores.json   # 门店数据（唯一事实源，预留：门店列表页上线后读它）
    └── schema.md     # 字段定义与业务约定
```

门店主页的生成（数据 + 模板 → 页面）暂放实验室 `quanttide-store-lab` 的 `src/lite/`，待独立仓建立后再迁。

## 发版

提交并推送 `site/vX.Y.Z` tag（qtcloud-devops release publish），流水线自动上传 OSS 并刷新 CDN。
