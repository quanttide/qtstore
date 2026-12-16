# CHANGELOG

所有显著变更都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

版本遵循语义化版本规范：0.0.x（探索期）→ 0.x.y（验证期）→ x.y.z（正式期）

---

## [Unreleased]

### 变更

- 首页定位为门店发现入口：品牌行「量潮门店 / STORE BY QUANTTIDE」＋「发现值得去的地方。」＋门店列表（视觉、名称、类型·地域、一句特色），去掉人均与长描述
- SOFA 门店页改为以空间氛围为中心：主视觉＋「咖啡与甜品」「音乐与夜晚」两块＋到店，菜单退为次级入口
- 槿门店页改为以空间与参与体验为中心：主视觉＋「看展览」「做手作」两块＋近期活动与预约方式＋到店

### 变更

- 首页改为门店目录：一句「发现身边值得去的地方」＋两张门店卡片（视觉、分类、城市、人均、一句话、详情入口）；平台原则不再占首页版面
- 新增 `about.html` 平台说明：没核实就不写、信息来源、怎么更新

## [0.1.7] - 2026-12-17

### 变更

- 两家门店页重新分四段：主视觉 / 核心体验（三个入口）/ 值得关注 / 到店
- 新增 `stores/sofa-coffee-detail.html`、`stores/jin-gallery-detail.html`：完整菜单、活动、来历、到店贴士移至详情页，首页只留入口

## [0.1.6] - 2026-12-17

### 移除

- SOFA COFFEE 门店页删去「平台评分 4.3」


## [0.1.5] - 2026-12-17

### 移除

- 槿·画廊·咖啡门店页删去「口碑」折叠块，页面上不出现负面评价（读者是门店店主及其核心圈子）


## [0.1.4] - 2026-12-17

### 变更

- 两家门店页改为短首页：首屏主视觉（HTML 绘制概念图）＋一句定位＋三个可展开的体验入口＋到店信息，完整菜单、活动、故事、口碑折叠到按需查看

## [0.1.3] - 2026-12-17

### 变更

- `index.html` 改为门店中心宣传页：做什么、没核实就不写、已收录两家店
- 新增两家门店宣传页：`stores/sofa-coffee.html`（SOFA COFFEE 沙发咖啡 · 复古美式 · 日咖夜酒）、`stores/jin-gallery.html`（槿·画廊·咖啡）
- `data/stores.json` 收录这两家店；`stores/` 改为入库的手写页面，流水线上传它
- 删去 `build.py`、`templates/store.html`、`src/site/.gitignore`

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
