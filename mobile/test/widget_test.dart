import 'package:flutter_test/flutter_test.dart';
import 'package:ruta_turista_app/main.dart';

void main() {
  testWidgets('RutaTuristaApp smoke test', (WidgetTester tester) async {
    expect(const RutaTuristaApp(), isNotNull);
  });
}
