import 'package:flutter_dotenv/flutter_dotenv.dart';

class EnvConfig {
  static String get apiBaseUrl =>
      dotenv.env['API_BASE_URL'] ?? 'http://10.0.2.2:4000/api';

  static String get osmTileUrl =>
      dotenv.env['OSM_TILE_URL'] ??
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  static String get osmUserAgent =>
      dotenv.env['OSM_USER_AGENT'] ?? 'com.lojarutaturista.app';

  static double get defaultLat =>
      double.tryParse(dotenv.env['DEFAULT_LAT'] ?? '') ?? -3.99313;

  static double get defaultLng =>
      double.tryParse(dotenv.env['DEFAULT_LNG'] ?? '') ?? -79.20422;
}
