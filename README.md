# qtstore

街遇（JIEYU，字标「量潮jieyu」）— 独立城市指南式的门店展示与发现站点，量潮旗下品牌。

## 概述

对外呈现门店中心：一页宣传页讲清门店中心做什么、给谁用、已收录哪家店。线上地址 [store.quanttide.com](https://store.quanttide.com)。

## 目录结构

```
qtstore/
├── src/site/              # 站点源码（宣传页与门店数据规范，见其 README）
├── manifests/terraform/   # 部署基础设施（OSS 桶 + CDN，见其 README）
├── scripts/               # CDN 证书绑定等运维脚本
└── .github/workflows/     # 部署流水线（site/* tag 触发，构建后发 OSS + CDN）
```

## 收录一家新店

按 `src/site/data/schema.md` 写进 `src/site/data/stores.json`；门店主页的生成暂放在实验室 `quanttide-store-lab` 的 `src/lite/`。发版见 `src/site/README.md`。

## 许可

[CC BY 4.0](LICENSE)
