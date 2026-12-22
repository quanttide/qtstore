import 'package:flutter_test/flutter_test.dart';
import 'package:qtstore_studio/models/board_summary.dart';

void main() {
  group('BoardSummary.fromJson', () {
    test('四个字段齐全时原样解析', () {
      final summary = BoardSummary.fromJson({
        'storeId': 'store-sofa',
        'count': 128,
        'topItem': '冰美式',
        'busiestHour': 15,
      });

      expect(summary.storeId, 'store-sofa');
      expect(summary.count, 128);
      expect(summary.topItemLabel, '冰美式');
      expect(summary.busiestHourLabel, '15–16 点');
      expect(summary.isEmpty, isFalse);
    });

    test('空数据：count 为 0，topItem 与 busiestHour 都是 null', () {
      final summary = BoardSummary.fromJson({
        'storeId': 'store-sofa',
        'count': 0,
        'topItem': null,
        'busiestHour': null,
      });

      expect(summary.count, 0);
      expect(summary.isEmpty, isTrue);
      expect(summary.topItemLabel, '—');
      expect(summary.busiestHourLabel, '—');
    });

    test('缺 storeId 抛格式错误', () {
      expect(
        () => BoardSummary.fromJson({'count': 3}),
        throwsA(isA<FormatException>()),
      );
    });

    test('count 不是非负整数抛格式错误', () {
      expect(
        () => BoardSummary.fromJson({'storeId': 's', 'count': -1}),
        throwsA(isA<FormatException>()),
      );
      expect(
        () => BoardSummary.fromJson({'storeId': 's', 'count': '3'}),
        throwsA(isA<FormatException>()),
      );
    });

    test('busiestHour 超出 0–23 抛格式错误', () {
      expect(
        () => BoardSummary.fromJson({
          'storeId': 's',
          'count': 1,
          'busiestHour': 24,
        }),
        throwsA(isA<FormatException>()),
      );
    });
  });
}
