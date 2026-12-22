import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:qtstore_studio/main.dart';
import 'package:qtstore_studio/services/board_api.dart';

Widget appWith(http.Client client) => MaterialApp(
  home: BoardPage(api: BoardApi(client: client, baseUrl: 'http://gw/qtstore')),
);

MockClient jsonClient(Object body) =>
    MockClient((_) async => http.Response(jsonEncode(body), 200,
        headers: {'content-type': 'application/json; charset=utf-8'}));

void main() {
  testWidgets('空数据时页面写一句人话', (tester) async {
    await tester.pumpWidget(
      appWith(
        jsonClient({
          'storeId': 'store-sofa',
          'count': 0,
          'topItem': null,
          'busiestHour': null,
        }),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('今天还没有订单'), findsOneWidget);
    expect(find.text('0'), findsNothing);
    expect(find.byIcon(Icons.refresh), findsOneWidget);
  });

  testWidgets('有数据时三个数上下排', (tester) async {
    await tester.pumpWidget(
      appWith(
        jsonClient({
          'storeId': 'store-sofa',
          'count': 128,
          'topItem': '冰美式',
          'busiestHour': 15,
        }),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('卖出份数'), findsOneWidget);
    expect(find.text('128'), findsOneWidget);
    expect(find.text('卖得最多'), findsOneWidget);
    expect(find.text('冰美式'), findsOneWidget);
    expect(find.text('最忙时段'), findsOneWidget);
    expect(find.text('15–16 点'), findsOneWidget);
    expect(find.text('今天还没有订单'), findsNothing);
  });

  testWidgets('接口挂了显示人话，不是异常堆栈', (tester) async {
    final client = MockClient(
      (_) async => http.Response('oops', 502),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: BoardPage(
          api: BoardApi(client: client, baseUrl: 'http://gw/qtstore'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('看板数据加载失败（HTTP 502）'), findsOneWidget);
    expect(find.textContaining('Exception'), findsNothing);
  });
}
