import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/env_config.dart';
import '../models/app_models.dart';

class ApiService {
  static const _tokenKey = 'ruta_turista_jwt';
  static String? _token;

  static Future<void> loadToken() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString(_tokenKey);
  }

  static Future<void> saveToken(String token) async {
    _token = token;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
  }

  static Future<void> clearToken() async {
    _token = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
  }

  static bool get hasToken => _token != null && _token!.isNotEmpty;

  static Map<String, String> _headers() {
    final h = <String, String>{'Content-Type': 'application/json'};
    if (_token != null && _token!.isNotEmpty) {
      h['Authorization'] = 'Bearer $_token';
    }
    return h;
  }

  static Future<UserModel> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('${EnvConfig.apiBaseUrl}/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    final body = jsonDecode(res.body);
    if (res.statusCode != 200) {
      throw Exception(body['error'] ?? 'Error al iniciar sesión');
    }
    await saveToken(body['token']);
    return UserModel.fromJson(body['user']);
  }

  static Future<UserModel> register(String fullName, String email, String password) async {
    final res = await http.post(
      Uri.parse('${EnvConfig.apiBaseUrl}/auth/register'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'fullName': fullName, 'email': email, 'password': password}),
    );
    final body = jsonDecode(res.body);
    if (res.statusCode != 201) {
      throw Exception(body['error'] ?? 'Error en el registro');
    }
    await saveToken(body['token']);
    return UserModel.fromJson(body['user']);
  }

  static Future<UserModel?> getMe() async {
    if (!hasToken) return null;
    final res = await http.get(
      Uri.parse('${EnvConfig.apiBaseUrl}/auth/me'),
      headers: _headers(),
    );
    if (res.statusCode != 200) {
      await clearToken();
      return null;
    }
    return UserModel.fromJson(jsonDecode(res.body));
  }

  static Future<List<Map<String, String>>> getCategories() async {
    final res = await http.get(Uri.parse('${EnvConfig.apiBaseUrl}/categories'));
    if (res.statusCode != 200) return [];
    final list = jsonDecode(res.body) as List<dynamic>;
    return list
        .map((e) => {
              'key': (e['slug'] ?? '').toString(),
              'label': (e['name'] ?? '').toString(),
            })
        .toList();
  }

  static Future<List<SeasonModel>> getSeasons() async {
    final res = await http.get(Uri.parse('${EnvConfig.apiBaseUrl}/seasons'));
    if (res.statusCode != 200) return [];
    final list = jsonDecode(res.body) as List<dynamic>;
    return list.map((e) => SeasonModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  static Future<List<PlaceModel>> getPlaces({
    String? seasonId,
    String? category,
    String? search,
  }) async {
    final params = <String, String>{};
    if (seasonId != null && seasonId != 'ALL') params['seasonId'] = seasonId;
    if (category != null && category != 'ALL') params['category'] = category;
    if (search != null && search.trim().isNotEmpty) params['search'] = search.trim();

    final uri = Uri.parse('${EnvConfig.apiBaseUrl}/places').replace(queryParameters: params);
    final res = await http.get(uri);
    if (res.statusCode != 200) return [];
    final list = jsonDecode(res.body) as List<dynamic>;
    return list.map((e) => PlaceModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  static Future<RoutePlanModel> getRoutePlan({
    required double fromLat,
    required double fromLng,
    required double toLat,
    required double toLng,
  }) async {
    final uri = Uri.parse('${EnvConfig.apiBaseUrl}/places/route-plan').replace(
      queryParameters: {
        'fromLat': fromLat.toString(),
        'fromLng': fromLng.toString(),
        'toLat': toLat.toString(),
        'toLng': toLng.toString(),
      },
    );
    final res = await http.get(uri);
    if (res.statusCode != 200) {
      throw Exception('No se pudo calcular la ruta');
    }
    return RoutePlanModel.fromJson(jsonDecode(res.body));
  }

  static Future<List<dynamic>> getMembershipPlans() async {
    final res = await http.get(Uri.parse('${EnvConfig.apiBaseUrl}/memberships/plans'));
    if (res.statusCode != 200) return [];
    return jsonDecode(res.body) as List<dynamic>;
  }

  static Future<void> subscribeMembership(String planId) async {
    final res = await http.post(
      Uri.parse('${EnvConfig.apiBaseUrl}/memberships/subscribe'),
      headers: _headers(),
      body: jsonEncode({'planId': planId, 'paymentMethod': 'PAYPHONE'}),
    );
    if (res.statusCode != 201) {
      final body = jsonDecode(res.body);
      throw Exception(body['error'] ?? 'Error al activar membresía');
    }
  }

  static Future<CouponQrModel> generateCoupon(String promotionId) async {
    final res = await http.post(
      Uri.parse('${EnvConfig.apiBaseUrl}/coupons/generate'),
      headers: _headers(),
      body: jsonEncode({'promotionId': promotionId}),
    );
    final body = jsonDecode(res.body);
    if (res.statusCode != 201) {
      throw Exception(body['error'] ?? 'Error al generar cupón QR');
    }
    return CouponQrModel.fromJson(body);
  }

  static Future<List<CouponQrModel>> getMyCoupons() async {
    final res = await http.get(
      Uri.parse('${EnvConfig.apiBaseUrl}/coupons/my'),
      headers: _headers(),
    );
    if (res.statusCode != 200) return [];
    final list = jsonDecode(res.body) as List<dynamic>;
    return list.map((e) => CouponQrModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  static Future<HotelBookingModel> createBooking(String roomId) async {
    final checkIn = DateTime.now().add(const Duration(days: 2)).toUtc().toIso8601String();
    final checkOut = DateTime.now().add(const Duration(days: 4)).toUtc().toIso8601String();
    final res = await http.post(
      Uri.parse('${EnvConfig.apiBaseUrl}/bookings'),
      headers: _headers(),
      body: jsonEncode({
        'roomId': roomId,
        'checkIn': checkIn,
        'checkOut': checkOut,
        'guests': 2,
      }),
    );
    final body = jsonDecode(res.body);
    if (res.statusCode != 201) {
      throw Exception(body['error'] ?? 'No se pudo completar la reserva');
    }
    return HotelBookingModel.fromJson(body);
  }

  static Future<List<HotelBookingModel>> getMyBookings() async {
    final res = await http.get(
      Uri.parse('${EnvConfig.apiBaseUrl}/bookings/my'),
      headers: _headers(),
    );
    if (res.statusCode != 200) return [];
    final list = jsonDecode(res.body) as List<dynamic>;
    return list.map((e) => HotelBookingModel.fromJson(e as Map<String, dynamic>)).toList();
  }
}
