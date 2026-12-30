import 'package:flutter/material.dart';
import '../models/app_models.dart';
import '../services/api_service.dart';
import 'auth_screen.dart';
import 'wallet_screen.dart';

class PlaceHeroScreen extends StatefulWidget {
  final PlaceModel place;
  final VoidCallback onDirectionsTap;

  const PlaceHeroScreen({
    super.key,
    required this.place,
    required this.onDirectionsTap,
  });

  @override
  State<PlaceHeroScreen> createState() => _PlaceHeroScreenState();
}

class _PlaceHeroScreenState extends State<PlaceHeroScreen> {
  String? _feedback;
  bool _busy = false;
  int _photoIndex = 0;

  Future<void> _generateCoupon(String promoId) async {
    if (!ApiService.hasToken) {
      await Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const AuthScreen()),
      );
      if (!ApiService.hasToken) return;
    }
    setState(() => _busy = true);
    try {
      final coupon = await ApiService.generateCoupon(promoId);
      if (!mounted) return;
      setState(() {
        _feedback = 'Cupón ${coupon.code} generado. Revisa tu billetera QR.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _feedback = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _reserveRoom(String roomId) async {
    if (!ApiService.hasToken) {
      await Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const AuthScreen()),
      );
      if (!ApiService.hasToken) return;
    }
    setState(() => _busy = true);
    try {
      final booking = await ApiService.createBooking(roomId);
      if (!mounted) return;
      setState(() {
        _feedback =
            'Reserva ${booking.bookingCode} confirmada por \$${booking.totalUsd.toStringAsFixed(2)} USD.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _feedback = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.place;
    final photos = (p.galleryUrls.isNotEmpty ? p.galleryUrls : [p.coverImageUrl])
        .take(4)
        .toList();
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: 360,
            child: Stack(
              children: [
                PageView.builder(
                  itemCount: photos.length,
                  onPageChanged: (idx) => setState(() => _photoIndex = idx),
                  itemBuilder: (_, idx) => Image.network(
                    photos[idx],
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) =>
                        Container(color: const Color(0xFFE2E8F0)),
                  ),
                ),
                if (photos.length > 1)
                  Positioned(
                    bottom: 42,
                    left: 0,
                    right: 0,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(
                        photos.length,
                        (idx) => Container(
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: idx == _photoIndex ? 18 : 6,
                          height: 6,
                          decoration: BoxDecoration(
                            color: idx == _photoIndex
                                ? Colors.white
                                : Colors.white.withValues(alpha: 0.55),
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  CircleAvatar(
                    backgroundColor: Colors.black.withValues(alpha: 0.35),
                    child: IconButton(
                      icon: const Icon(Icons.close, color: Colors.white),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ),
                  CircleAvatar(
                    backgroundColor: Colors.black.withValues(alpha: 0.35),
                    child: IconButton(
                      icon: const Icon(Icons.qr_code_2, color: Colors.white),
                      onPressed: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const WalletScreen()),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          DraggableScrollableSheet(
            initialChildSize: 0.62,
            minChildSize: 0.58,
            maxChildSize: 0.92,
            builder: (context, scrollCtrl) {
              return Container(
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                ),
                child: ListView(
                  controller: scrollCtrl,
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 32),
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: const Color(0xFFE2E8F0),
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                p.name,
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF09090B),
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '${p.locality} • ${p.address}',
                                style: const TextStyle(
                                    fontSize: 13, color: Color(0xFF64748B)),
                              ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.star_rounded,
                                    color: Color(0xFFF59E0B), size: 20),
                                const SizedBox(width: 4),
                                Text(
                                  p.rating.toStringAsFixed(1),
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16),
                                ),
                              ],
                            ),
                            Text(
                              '${p.reviewCount} reseñas',
                              style: const TextStyle(
                                  fontSize: 12, color: Color(0xFF64748B)),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: Color(0xFF16A34A),
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          'Abierto ahora • ${p.openHours}',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF15803D),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () {
                              Navigator.pop(context);
                              widget.onDirectionsTap();
                            },
                            icon: const Icon(Icons.directions_rounded, size: 18),
                            label: const Text('Cómo llegar'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: const Color(0xFF09090B),
                              side: const BorderSide(color: Color(0xFFE2E8F0)),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                  builder: (_) => const WalletScreen()),
                            ),
                            icon: const Icon(Icons.confirmation_number_outlined,
                                size: 18),
                            label: const Text('Mi Pase QR'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: const Color(0xFF09090B),
                              side: const BorderSide(color: Color(0xFFE2E8F0)),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (_feedback != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          _feedback!,
                          style: const TextStyle(
                              color: Color(0xFF065F46),
                              fontSize: 13,
                              fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                    const SizedBox(height: 18),
                    const Text(
                      'Información detallada',
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      p.description,
                      style: const TextStyle(
                          fontSize: 14, height: 1.5, color: Color(0xFF475569)),
                    ),
                    if (p.promotions.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      const Text(
                        'Cupones QR disponibles',
                        style: TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 10),
                      for (final promo in p.promotions)
                        Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(promo.title,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700)),
                                    const SizedBox(height: 2),
                                    Text(promo.description,
                                        style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xFF64748B))),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              ElevatedButton(
                                onPressed: _busy
                                    ? null
                                    : () => _generateCoupon(promo.id),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF2563EB),
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                child: const Text('Generar QR'),
                              ),
                            ],
                          ),
                        ),
                    ],
                    if (p.rooms.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      const Text(
                        'Habitaciones disponibles',
                        style: TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 10),
                      for (final room in p.rooms)
                        Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(room.name,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700)),
                                    const SizedBox(height: 2),
                                    Text(
                                      'Tarifa miembro: \$${room.memberPriceUsd.toStringAsFixed(2)} / noche',
                                      style: const TextStyle(
                                          fontSize: 12,
                                          color: Color(0xFF2563EB),
                                          fontWeight: FontWeight.w600),
                                    ),
                                  ],
                                ),
                              ),
                              ElevatedButton(
                                onPressed:
                                    _busy ? null : () => _reserveRoom(room.id),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF09090B),
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                child: const Text('Reservar'),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
