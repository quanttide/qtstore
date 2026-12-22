# qtstore

量潮街遇（JIEYU）— 独立城市指南式的门店展示与发现站点，兼制造业与门店课程的示范仓。

## 概述

对外呈现门店中心：一页宣传页讲清门店中心做什么、给谁用、已收录哪家店。线上地址 [store.quanttide.com](https://store.quanttide.com)。

## 端位

| 端位 | 路径 | 干什么 | 怎么起 |
|------|------|--------|--------|
| site | `src/site/` | 宣传页与门店数据规范（`data/stores.json` + `schema.md`） | 见其 README |
| lite | `src/lite/` | 手机上看的门店清单、门店详情下单、今日看板三数 | `npm install && npm run dev` |
| studio | `src/studio/` | 门店工作台：一页经营看板（三个数大字） | `flutter run --dart-define=QTSTORE_API_BASE_URL=…` |
| provider | `src/provider/` | 接口端：门店只读、订单写入、经营汇总（Go，只用标准库） | `go run ./cmd/server` |
| cli | `src/cli/` | 命令行：`qtstore health`、`qtstore store list`、`qtstore store get <id>` | `cargo install --path .` |

四个代码端共用一份接口契约：`GET /healthz`、`GET /version`、`GET /stores`、`GET /stores/{id}`、`POST /orders`、`GET /orders?storeId=`、`GET /orders/summary?storeId=`；错误体统一 `{"error":"…"}`。lite 缺省打 `http://localhost:8080`，studio 与 cli 各自用 `--dart-define` 与 `QTSTORE_API_BASE_URL` 覆盖。

## 线上地址

| 形态 | 地址 | 内容 |
|------|------|------|
| 宣传站 | <https://store.quanttide.com> | 门店中心宣传页与门店页 |
| Lite | <https://lite.store.quanttide.com> | 手机上看的门店清单、门店详情下单、今日看板 |
| Studio（Web） | <https://studio.store.quanttide.com> | Flutter 工作台的 Web 版（桌面端不发布） |
| 接口 | <https://api.quanttide.com/qtstore> | provider 经**标准 API 网关**暴露（七条路由登记在 `quanttide-platform` 的 `scripts/api-gateway/deploy.sh` 的 `/qtstore/*` 段）；前端与课程示例一律走网关地址，不直连 FC 域名 |

三个 CDN 域名各有一张证书（`*.quanttide.com` 只覆盖一级子域，`lite.store` / `studio.store` 是二级子域，必须单签）：续期后跑 `bash scripts/configure-cdn-cert.sh`。


## 目录结构

```
qtstore/
├── src/site/              # 站点源码（宣传页与门店数据规范，见其 README）
├── src/lite/              # 门店 Lite（React + Vite + TS）
├── src/studio/            # 门店工作台（Flutter）
├── src/provider/          # 接口端（Go，标准库 only）
├── src/cli/               # 命令行（Rust，clap）
├── manifests/terraform/   # 部署基础设施（OSS 桶 + CDN，见其 README）
├── scripts/               # CDN 证书绑定等运维脚本
└── .github/workflows/     # 流水线：deploy-site.yml 按 site/* 发版，其余四份按路径与 */v* 构建与测试
```

## 收录一家新店

按 `src/site/data/schema.md` 写进 `src/site/data/stores.json`；provider 直接读这份文件，改完重启接口即可见。发版见 `src/site/README.md`。

## 许可

[Apache-2.0](LICENSE)
