# CHANGELOG

所有显著变更都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

版本遵循语义化版本规范：0.0.x（探索期）→ 0.x.y（验证期）→ x.y.z（正式期）

---

## [Unreleased]

### 变更

- 收录 SOFA COFFEE 门店宣传页 `stores/sofa-coffee.html`（复古美式 · 日咖夜酒），宣传页卡片改链站内页，不再链实验室上线位；`data/stores.json` 按新页信息更新
- 收录第二家门店 槿·画廊·咖啡：`stores/jin-gallery.html` 门店宣传页、`data/stores.json` 条目、宣传页「已经收录」加卡；流水线恢复上传 `stores/`
- `index.html` 重新做成宣传页：量潮门店中心做什么、没核实就不写、已收录 SOFA COFFEE 悦达889店（链到实验室上线位）
- 删去 `src/site/.gitignore`：`stores/` 不再是要忽略的构建产物，改为入库的门店宣传页
- SOFA COFFEE（悦达889店）的信息与门店页模板移至实验室 `quanttide-store-lab` 的 `src/lite/`，重做为门店宣传站
- 删去 `build.py` 与 `templates/store.html`，流水线不再构建、上传 `stores/`

## [0.1.2] - 2026-12-17

### 变更

- 门店列表改为按片区归组的门店卡片（店名、品类、地址、人均），点击进门店主页
- 门店数据删去目测的坐标字段 `x`/`y`（`schema.md` 与 `build.py` 必填检查同步）

### 移除

- 手绘示意地图与点位渲染（既不准也不可维护）

## [0.1.1] - 2026-12-17

### 变更

- 站点简化为两层：门店列表（`index.html`，原 `map.html` 地图页并入首页）与门店主页（`stores/{id}.html`）；删去品牌首页、FAQ 页（模板、生成、`faq` 字段与数据）
- 部署链路由 GitHub Pages 改为阿里云 OSS + CDN（对齐 qtcloud-media 模式）：`manifests/terraform/`（qtstore-site 桶 + store.quanttide.com CDN 私有回源）、`scripts/configure-store-cdn.sh`（泛域名证书绑定）、部署流水线改 site/* tag 触发
- 补充 `.gitignore`，避免 Terraform 本地缓存与 state 被误提交

### 移除

- 误提交的 Terraform 本地缓存与 state 文件

## [0.1.0] - 2026-10-31

首个站点版本，部署至 store.quanttide.com。

### 新增

- `src/site/` 正式站点：首页、滁州老城示意地图、门店页生成脚本
- 门店数据单一事实源 `src/site/data/stores.json` 与字段规范 `schema.md`（三态布尔，宁可空着不编）
- 门店页 / FAQ 页模板，`build.py` 按数据生成 `stores/`，必填字段与 id 唯一性检查
- 部署工作流：main 推送触发构建并发 GitHub Pages（CNAME: store.quanttide.com）
- 首店 SOFA COFFEE 悦达889店：信息卡 + 常见问题；未核实字段（营业时间、电话、停车、容量）按约定留空显示「待确认」

### 移除

- `examples/site/` 四页原型，已收敛进 `src/site/`
