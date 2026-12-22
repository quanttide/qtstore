# CHANGELOG

所有显著变更都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

版本遵循语义化版本规范：0.0.x（探索期）→ 0.x.y（验证期）→ x.y.z（正式期）

---

## [Unreleased]

### Added

- 四端初始化（各自首个 alpha）：`src/provider`（Go，门店只读 + 订单写入 + 经营汇总，标准库 only）、`src/lite`（React + Vite + TS，门店清单／详情下单／看板）、`src/studio`（Flutter，一页经营看板）、`src/cli`（Rust，health／store list／store get）。
- **线上可用**：宣传站 `store.quanttide.com`（原样）、Lite `lite.store.quanttide.com`、Studio Web `studio.store.quanttide.com`、接口 `api.quanttide.com/qtstore`。
- provider 上线：FC 函数 `qtstore-prod`（容器镜像，门店数据随镜像进 `/data/stores.json`）与 RAM 角色；七条 `/qtstore/*` 路由登记在 `quanttide-platform` 的网关脚本里——走**标准 API 网关**，前端与课程示例不直连 FC 域名。
- 基础设施进 IaC：`qtstore-lite` / `qtstore-studio` 两个静态桶、两条 CDN 域名（私有回源 + HTTPS + CNAME）、`fc.tf`（FC + HTTP 触发器）。
- 发布流水线：`deploy-lite.yml`、`deploy-studio.yml`、`deploy-provider.yml`；构建与测试四条 `provider.yml`／`lite.yml`／`studio.yml`／`cli.yml`，按路径与 `*/v*` tag 触发。
- `scripts/configure-cdn-cert.sh`：三个域名各自一张证书（`*.quanttide.com` 覆盖不到 `lite.store`／`studio.store` 这类二级子域）。

### Changed

- 许可从 CC BY 4.0 改为 Apache-2.0（本仓已含代码端；领域仓与简介仓仍 CC BY 4.0）。
- provider 版本由镜像 tag 注入二进制，`/healthz` 报的版本与 tag 同源；镜像装 `tzdata` 并设 `TZ=Asia/Shanghai`——看板的「最忙时段」此前按 UTC 小时算。

## [0.2.2] - 2026-12-17

### 变更

- 首页「本期发现」收录朱家牛肉汤馆，门店数据写入 `data/stores.json`
- 朱家牛肉汤馆门店页与素材改用英文命名，图片压缩为 WebP
- 部署流水线补传 `src/site/assets/` 素材目录

## [0.2.1] - 2026-12-17

### 变更

- 品牌名定为「量潮街遇」，英文标识 JIEYU
- 视觉改为独立城市杂志方向：群青蓝 `#3730A3` / 深群青 `#25206F` / 冷白 `#F7F8FA` / 浅灰 `#DDE1E8`，字标「量潮街遇」＋「JIEYU」，粗黑体大标题、等宽字体编号与英文栏目名
- 首页重做为杂志封面：群青蓝封面（`城市很大，值得去的地方不必很远。` / VOL. 001 / 2026 / 向下探索 ↓）＋「本期发现」两家门店专题 ＋ 群青蓝页脚「街上见。」
- 门店页按杂志专题重排：SOFA 用暖砖红强调色，首屏 / 空间体验 / 精选照片 / 菜单 / 入夜之后 / 到店；槿用群青蓝标签，首屏 / 空间介绍 / 空间体验 / 展览与活动 / 到店贴士 / 到店
- 删除 `stores/*-detail.html` 两个子页，菜单与活动并回各自门店页，站点只保留三个页面（首页 / 门店页 / 关于）
- `about.html` 重写为品牌介绍、记录原则与联系方式

### 移除

- 删除 `stores/sofa-coffee-detail.html`、`stores/jin-gallery-detail.html`

## [0.2.0] - 2026-12-17

### 变更

- 品牌由「量潮门店」改为「街遇 JIEYU」，主张「在街角，遇见有趣的地方。」；配色改为纸白 / 墨黑 / 砖红 / 灰绿，去掉卡片边框与阴影，改用编辑式排版
- 首页改为街遇首页：品牌顶栏、一句话主张、两家门店左右交错的图文条目
- 门店详情页按各自气质重排：SOFA 首屏 / 体验 / 精选 / 到店；槿 首屏 / 空间 / 体验 / 近期活动 / 到店，预约方式写在活动下方
- `about.html` 重写为「关于街遇」：品牌是什么不是什么、四条价值、信息状态（已核实 / 待核实 / 暂无信息）

## [0.1.8] - 2026-12-17

### 变更

- 首页定位为门店发现入口：品牌行「量潮门店 / STORE BY QUANTTIDE」＋「发现值得去的地方。」＋门店列表（视觉、名称、类型·地域、一句特色）
- SOFA 门店页以空间氛围为中心：主视觉＋「咖啡与甜品」「音乐与夜晚」＋到店，菜单退为次级入口
- 槿门店页以空间与参与体验为中心：主视觉＋「看展览」「做手作」＋近期活动与预约方式＋到店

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
