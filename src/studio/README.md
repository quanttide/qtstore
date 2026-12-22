# 门店工作台（qtstore studio）

量潮门店工作台：店员上班第一眼看的页面。只有一页「今日看板」，三个数上下排——今天卖出多少份、卖得最多的是什么、哪个时段最忙；最上面一行是今天几号，右下角一个刷新按钮。数据为空时写「今天还没有订单」。

## 依赖的接口

```http
GET {base}/orders/summary
```

返回：

```json
{ "storeId": "store-sofa", "count": 128, "topItem": "冰美式", "busiestHour": 15 }
```

- `count`：今天的份数；`0` 就是空态。
- `topItem` / `busiestHour`：没订单时是 `null`；`busiestHour` 是 0–23 的整点。

接口失败由 `BoardApi` 翻成中文一句话（连不上、超时、HTTP 码、数据格式不对），页面直接显示，不露异常堆栈。

## 怎么跑

基址通过 `--dart-define` 注入，缺省 `http://localhost:8080`：

```bash
flutter run --dart-define=QTSTORE_API_BASE_URL=http://localhost:8080
```

打包同理，把变量带在 `flutter build` 后面即可。

## 目录

```
src/studio/
├── lib/main.dart                 # QtStoreApp + BoardPage（今日看板，唯一一页）
├── lib/models/board_summary.dart # 看板数据与解析
├── lib/services/board_api.dart   # GET /orders/summary，错误映射成人话
└── test/                         # model 单测 + BoardPage 空态/有数据/报错 widget test
```

## 校验

```bash
flutter pub get
flutter analyze
flutter test
```

## 版本

`0.1.0-alpha.1`，首次成端只此一次写入 `pubspec.yaml`；之后按发版流程走。
