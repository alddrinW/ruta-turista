import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../models/app_models.dart';
import '../services/api_service.dart';
import 'auth_screen.dart';

class WalletScreen extends StatefulWidget {
  final UserModel? initialUser;
  const WalletScreen({super.key, this.initialUser});

  @override
  State<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends State<WalletScreen> {
  UserModel? _user;
  List<dynamic> _plans = [];
  List<CouponQrModel> _coupons = [];
  List<HotelBookingModel> _bookings = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _user = widget.initialUser;
    _loadAll();
  }

  Future<void> _loadAll() async {
    setState(() => _loading = true);
    final me = await ApiService.getMe();
    final plans = await ApiService.getMembershipPlans();
    List<CouponQrModel> coupons = [];
    List<HotelBookingModel> bookings = [];
    if (me != null) {
      coupons = await ApiService.getMyCoupons();
      bookings = await ApiService.getMyBookings();
    }
    if (!mounted) return;
    setState(() {
      _user = me;
      _plans = plans;
      _coupons = coupons;
      _bookings = bookings;
      _loading = false;
    });
  }

  Future<void> _subscribe(String planId) async {
    try {
      await ApiService.subscribeMembership(planId);
      await _loadAll();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Membresía activada correctamente')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: const Color(0xFF09090B),
        title: const Text(
          'Pase y Cupones QR',
          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 18),
        ),
        actions: [
          if (_user != null)
            IconButton(
              icon: const Icon(Icons.logout_rounded),
              onPressed: () async {
                await ApiService.clearToken();
                if (!mounted) return;
                setState(() {
                  _user = null;
                  _coupons = [];
                  _bookings = [];
                });
              },
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _user == null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.qr_code_2_rounded,
                            size: 64, color: Color(0xFF2563EB)),
                        const SizedBox(height: 16),
                        const Text(
                          'Inicia sesión para ver tu pase y cupones QR',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 16),
                        ElevatedButton(
                          onPressed: () async {
                            final u = await Navigator.push<UserModel>(
                              context,
                              MaterialPageRoute(
                                  builder: (_) => const AuthScreen()),
                            );
                            if (u != null) _loadAll();
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF09090B),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          child: const Text('Ingresar o Registrarme'),
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadAll,
                  child: ListView(
                    padding: const EdgeInsets.all(20),
                    children: [
                      // Tarjeta de Membresía
                      Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(22),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _user!.fullName,
                              style: const TextStyle(
                                  fontSize: 18, fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _user!.activeMembership != null
                                  ? 'Pase Activo: ${_user!.activeMembership!.passCode}'
                                  : 'Sin membresía activa',
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: _user!.activeMembership != null
                                    ? const Color(0xFF047857)
                                    : const Color(0xFF64748B),
                              ),
                            ),
                            if (_plans.isNotEmpty) ...[
                              const SizedBox(height: 16),
                              for (final p in _plans)
                                Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              p['name'],
                                              style: const TextStyle(
                                                  fontWeight: FontWeight.w600),
                                            ),
                                            Text(
                                              '\$${(p['priceUsd'] as num).toStringAsFixed(2)} USD',
                                              style: const TextStyle(
                                                  fontSize: 12,
                                                  color: Color(0xFF64748B)),
                                            ),
                                          ],
                                        ),
                                      ),
                                      ElevatedButton(
                                        onPressed: () => _subscribe(p['id']),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor:
                                              const Color(0xFF2563EB),
                                          foregroundColor: Colors.white,
                                          shape: RoundedRectangleBorder(
                                            borderRadius:
                                                BorderRadius.circular(12),
                                          ),
                                        ),
                                        child: const Text('Activar'),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ],
                        ),
                      ),

                      const SizedBox(height: 24),
                      const Text(
                        'Mis Cupones QR',
                        style: TextStyle(
                            fontSize: 17, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 12),
                      if (_coupons.isEmpty)
                        const Text(
                          'Aún no generas cupones QR. Selecciona un comercio en el mapa.',
                          style: TextStyle(color: Color(0xFF64748B)),
                        )
                      else
                        for (final c in _coupons)
                          Container(
                            margin: const EdgeInsets.only(bottom: 12),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(20),
                              border:
                                  Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Row(
                              children: [
                                QrImageView(
                                  data: c.code,
                                  size: 84,
                                  backgroundColor: Colors.white,
                                ),
                                const SizedBox(width: 14),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        c.placeName,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                            fontSize: 15),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        c.promoTitle,
                                        style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF475569)),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        c.code,
                                        style: const TextStyle(
                                            fontFamily: 'monospace',
                                            fontSize: 12,
                                            fontWeight: FontWeight.w600),
                                      ),
                                      Text(
                                        c.status == 'ACTIVE'
                                            ? 'Disponible para canje'
                                            : 'Canjeado',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: c.status == 'ACTIVE'
                                              ? const Color(0xFF047857)
                                              : const Color(0xFF94A3B8),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),

                      const SizedBox(height: 24),
                      const Text(
                        'Mis Reservas Hoteleras',
                        style: TextStyle(
                            fontSize: 17, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 12),
                      if (_bookings.isEmpty)
                        const Text(
                          'No tienes reservas activas.',
                          style: TextStyle(color: Color(0xFF64748B)),
                        )
                      else
                        for (final b in _bookings)
                          Container(
                            margin: const EdgeInsets.only(bottom: 12),
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(18),
                              border:
                                  Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        b.placeName,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700),
                                      ),
                                      Text(
                                        '${b.roomName} • ${b.nights} noches',
                                        style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF64748B)),
                                      ),
                                      Text(
                                        b.bookingCode,
                                        style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF2563EB),
                                            fontWeight: FontWeight.w600),
                                      ),
                                    ],
                                  ),
                                ),
                                Text(
                                  '\$${b.totalUsd.toStringAsFixed(2)}',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16),
                                ),
                              ],
                            ),
                          ),
                    ],
                  ),
                ),
    );
  }
}
