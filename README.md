# qtstore

量潮门店中心 — 门店信息与顾客入口的站点。

## 概述

对外呈现门店中心：顾客从这里进入，按片区浏览门店列表。线上地址 [store.quanttide.com](https://store.quanttide.com)。

## 目录结构

```
qtstore/
├── src/site/              # 站点源码（门店列表与门店数据，见其 README）
├── manifests/terraform/   # 部署基础设施（OSS 桶 + CDN，见其 README）
├── scripts/               # CDN 证书绑定等运维脚本
└── .github/workflows/     # 部署流水线（site/* tag 触发，构建后发 OSS + CDN）
```

## 加一家新店

改 `src/site/data/stores.json`，发 `site/*` tag 走流水线，流程见 `src/site/README.md`。门店主页的生成暂放在实验室 `quanttide-store-lab` 的 `src/lite/`。

## 许可

[CC BY 4.0](LICENSE)
