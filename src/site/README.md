# 站点源码

量潮街遇（JIEYU，量潮旗下品牌）的正式站点，三个页面：`index.html` 是杂志式封面与本期发现，`stores/{id}.html` 是门店专题页，`about.html` 是品牌介绍与联系方式。

## 目录

```
src/site/
├── index.html            # 街遇首页：封面 / 本期发现 / 页脚
├── about.html            # 关于街遇：品牌、记录原则、联系
├── 404.html
├── stores/               # 门店专题页（手写单文件 HTML）
│   ├── sofa-coffee.html  # SOFA COFFEE：首屏 / 空间体验 / 精选照片 / 菜单 / 入夜之后 / 到店
│   ├── jin-gallery.html  # 槿 · 画廊 · 咖啡：首屏 / 空间介绍 / 空间体验 / 展览与活动 / 贴士 / 到店
│   └── zhujia-beef-soup.html  # 朱家牛肉汤馆：首屏 / 图文四段 / 结尾信 / 到店
├── assets/               # 门店图片（WebP）
└── data/
    ├── stores.json       # 门店数据（唯一事实源）
    └── schema.md         # 字段定义与业务约定
```

## 视觉约定

- 品牌色群青蓝 `#3730A3`，深群青 `#25206F` 做页脚，冷白 `#F7F8FA` 做底，浅灰 `#DDE1E8` 做分隔线。
- 版式是杂志式编辑排版：小型英文栏目名加编号（`01 / CAFE`）、细线、宽网格；不用卡片、阴影、渐变、圆角胶囊。
- 门店页可以有自己的强调色（SOFA 暖砖红，槿 群青），共享的是信息组件，不是版面编排。
- 视觉素材：早期门店页用内联 SVG 概念场景；新店用真实照片，压缩为 WebP 放 `assets/`，页面用相对路径引用。

## 收录一家新店

1. 按 `data/schema.md` 在 `data/stores.json` 追加对象（没核实的字段不写）。
2. 写 `stores/{id}.html`，按门店实际内容决定模块，不套模板；在 `index.html` 的「本期发现」里加一个专题块并更新编号。
3. 提交并推送 `site/vX.Y.Z` tag（qtcloud-devops release publish），流水线自动上传 OSS 并刷新 CDN。
