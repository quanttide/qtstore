/// 今日看板上的三个数：卖出多少份、卖得最多是什么、哪个时段最忙。
class BoardSummary {
  const BoardSummary({
    required this.storeId,
    required this.count,
    this.topItem,
    this.busiestHour,
  });

  /// 门店标识，原样来自后台。
  final String storeId;

  /// 今天卖出的份数。
  final int count;

  /// 卖得最多的单品；没有订单时为 null。
  final String? topItem;

  /// 最忙的时段（24 小时制的整点）；没有订单时为 null。
  final int? busiestHour;

  /// 今天还没卖出一份。
  bool get isEmpty => count == 0;

  /// 卖得最多的单品怎么给人看。
  String get topItemLabel => topItem ?? '—';

  /// 最忙时段怎么给人看。
  String get busiestHourLabel {
    final hour = busiestHour;
    if (hour == null) return '—';
    final end = (hour + 1) % 24;
    return '$hour–$end 点';
  }

  factory BoardSummary.fromJson(Map<String, dynamic> json) {
    final storeId = json['storeId'];
    if (storeId is! String || storeId.isEmpty) {
      throw const FormatException('看板数据缺 storeId');
    }
    final count = json['count'];
    if (count is! int || count < 0) {
      throw const FormatException('看板数据缺 count，或 count 不是非负整数');
    }
    final topItem = json['topItem'];
    if (topItem != null && topItem is! String) {
      throw const FormatException('看板数据的 topItem 不是文本');
    }
    final busiestHour = json['busiestHour'];
    if (busiestHour != null &&
        (busiestHour is! int || busiestHour < 0 || busiestHour > 23)) {
      throw const FormatException('看板数据的 busiestHour 不是 0–23 的整点');
    }
    return BoardSummary(
      storeId: storeId,
      count: count,
      topItem: topItem as String?,
      busiestHour: busiestHour as int?,
    );
  }
}
