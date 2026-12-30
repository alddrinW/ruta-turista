import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../config/env_config.dart';
import '../models/app_models.dart';
import '../services/api_service.dart';
import 'place_hero_screen.dart';
import 'wallet_screen.dart';

enum _SheetView { explore, detail, routePlan, routeSteps }

class MapHomeScreen extends StatefulWidget {
  const MapHomeScreen({super.key});

  @override
  State<MapHomeScreen> createState() => _MapHomeScreenState();
}

class _MapHomeScreenState extends State<MapHomeScreen> {
  final MapController _mapCtrl = MapController();

  List<SeasonModel> _seasons = [];
  List<PlaceModel> _places = [];
  String? _selectedSeasonId;
  String _selectedCategory = 'ALL';
  String _searchText = '';
  bool _loading = true;

  _SheetView _sheetView = _SheetView.explore;
  PlaceModel? _selectedPlace;
  RoutePlanModel? _routePlan;
  int _selectedModeIdx = 0;
  RouteOptionModel? _activeRouteOption;
  UserModel? _currentUser;

  List<Map<String, String>> _categories = [
    {'key': 'ALL', 'label': 'Todos'},
  ];

  @override
  void initState() {
    super.initState();
    _initData();
  }

  Future<void> _initData() async {
    final user = await ApiService.getMe();
    final seasons = await ApiService.getSeasons();
    final cats = await ApiService.getCategories();
    final places = await ApiService.getPlaces();
    if (!mounted) return;
    setState(() {
      _currentUser = user;
      _seasons = seasons;
      if (cats.isNotEmpty) {
        _categories = [
          {'key': 'ALL', 'label': 'Todos'},
          ...cats,
        ];
      }
      _places = places;
      _loading = false;
    });
  }

  Future<void> _fetchPlaces() async {
    setState(() => _loading = true);
    final places = await ApiService.getPlaces(
      seasonId: _selectedSeasonId,
      category: _selectedCategory,
      search: _searchText,
    );
    if (!mounted) return;
    setState(() {
      _places = places;
      _loading = false;
    });
  }

  void _selectPlace(PlaceModel place) {
    setState(() {
      _selectedPlace = place;
      _routePlan = null;
      _activeRouteOption = null;
      _sheetView = _SheetView.detail;
    });
    _mapCtrl.move(LatLng(place.latitude, place.longitude), 15.0);
  }

  Future<void> _openRoutePlanner(PlaceModel place) async {
    setState(() => _loading = true);
    try {
      final plan = await ApiService.getRoutePlan(
        fromLat: EnvConfig.defaultLat,
        fromLng: EnvConfig.defaultLng,
        toLat: place.latitude,
        toLng: place.longitude,
      );
      if (!mounted) return;
      setState(() {
        _routePlan = plan;
        _selectedModeIdx = 0;
        _sheetView = _SheetView.routePlan;
        _loading = false;
      });
      _mapCtrl.move(LatLng(place.latitude, place.longitude), 13.0);
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<LatLng> _currentPolyline() {
    if (_routePlan != null && _routePlan!.geometry.isNotEmpty) {
      return _routePlan!.geometry.map((e) => LatLng(e.lat, e.lng)).toList();
    }
    if (_selectedSeasonId != null) {
      final season = _seasons.where((s) => s.id == _selectedSeasonId).firstOrNull;
      if (season != null && season.primaryPolyline.isNotEmpty) {
        return season.primaryPolyline.map((e) => LatLng(e.lat, e.lng)).toList();
      }
    }
    return [];
  }

  void _showSearchDialog() {
    showDialog(
      context: context,
      builder: (ctx) {
        final ctrl = TextEditingController(text: _searchText);
        return AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Buscar en Loja'),
          content: TextField(
            controller: ctrl,
            autofocus: true,
            decoration: const InputDecoration(
              hintText: 'Ej. Café, El Cisne, Hotel...',
            ),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(ctx);
                setState(() => _searchText = '');
                _fetchPlaces();
              },
              child: const Text('Limpiar'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                setState(() => _searchText = ctrl.text);
                _fetchPlaces();
              },
              child: const Text('Buscar'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final polylinePoints = _currentPolyline();

    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          // 1. OpenStreetMap a pantalla completa
          FlutterMap(
            mapController: _mapCtrl,
            options: MapOptions(
              initialCenter: LatLng(EnvConfig.defaultLat, EnvConfig.defaultLng),
              initialZoom: 13.0,
              onTap: (_, __) {
                if (_sheetView == _SheetView.detail) {
                  setState(() {
                    _selectedPlace = null;
                    _sheetView = _SheetView.explore;
                  });
                }
              },
            ),
            children: [
              TileLayer(
                urlTemplate: EnvConfig.osmTileUrl,
                userAgentPackageName: EnvConfig.osmUserAgent,
              ),
              if (polylinePoints.length > 1)
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: polylinePoints,
                      color: const Color(0xFF2563EB),
                      strokeWidth: 4.5,
                    ),
                  ],
                ),
              MarkerLayer(
                markers: _places.map((p) {
                  final isSelected = _selectedPlace?.id == p.id;
                  return Marker(
                    point: LatLng(p.latitude, p.longitude),
                    width: 120,
                    height: 78,
                    alignment: Alignment.topCenter,
                    child: GestureDetector(
                      onTap: () => _selectPlace(p),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 48,
                            height: 48,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isSelected
                                    ? const Color(0xFF2563EB)
                                    : Colors.white,
                                width: isSelected ? 3 : 2.5,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.22),
                                  blurRadius: 10,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(11),
                              child: Image.network(
                                p.coverImageUrl,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) =>
                                    Container(color: const Color(0xFFE2E8F0)),
                              ),
                            ),
                          ),
                          const SizedBox(height: 3),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.94),
                              borderRadius: BorderRadius.circular(8),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.1),
                                  blurRadius: 4,
                                ),
                              ],
                            ),
                            child: Text(
                              p.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF09090B),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          ),

          // 2. Tarjeta superior de Origen / Destino en modo Ruta (como en imagen adjunta)
          if (_sheetView == _SheetView.routePlan && _selectedPlace != null)
            SafeArea(
              child: Container(
                margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.12),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.my_location,
                            color: Color(0xFF2563EB), size: 18),
                        const SizedBox(width: 10),
                        const Expanded(
                          child: Text(
                            'Tu ubicación (Centro de Loja)',
                            style: TextStyle(
                                fontWeight: FontWeight.w600, fontSize: 13),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close, size: 18),
                          onPressed: () => setState(() {
                            _routePlan = null;
                            _sheetView = _SheetView.detail;
                          }),
                        ),
                      ],
                    ),
                    const Divider(height: 12),
                    Row(
                      children: [
                        const Icon(Icons.place,
                            color: Color(0xFFDC2626), size: 18),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            _selectedPlace!.name,
                            style: const TextStyle(
                                fontWeight: FontWeight.w700, fontSize: 14),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),

          // 3. Columna flotante derecha (Avatar, Buscar, Capas/Temporadas, GPS)
          if (_sheetView != _SheetView.routePlan)
            Positioned(
              right: 14,
              top: MediaQuery.of(context).padding.top + 16,
              child: Column(
                children: [
                  _FloatingCircleBtn(
                    onTap: () async {
                      await Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => WalletScreen(initialUser: _currentUser),
                        ),
                      );
                      final me = await ApiService.getMe();
                      if (mounted) setState(() => _currentUser = me);
                    },
                    child: _currentUser?.avatarUrl != null
                        ? ClipOval(
                            child: Image.network(
                              _currentUser!.avatarUrl!,
                              width: 38,
                              height: 38,
                              fit: BoxFit.cover,
                            ),
                          )
                        : const Icon(Icons.person_outline_rounded,
                            color: Color(0xFF09090B), size: 22),
                  ),
                  const SizedBox(height: 10),
                  _FloatingCircleBtn(
                    onTap: _showSearchDialog,
                    child: const Icon(Icons.search_rounded,
                        color: Color(0xFF09090B), size: 22),
                  ),
                  const SizedBox(height: 10),
                  _FloatingCircleBtn(
                    onTap: () {
                      setState(() {
                        if (_selectedSeasonId == null && _seasons.isNotEmpty) {
                          _selectedSeasonId = _seasons.first.id;
                          _mapCtrl.move(
                              LatLng(-3.93, -79.33), 10.8);
                        } else if (_seasons.length > 1 &&
                            _selectedSeasonId == _seasons.first.id) {
                          _selectedSeasonId = _seasons[1].id;
                          _mapCtrl.move(
                              LatLng(EnvConfig.defaultLat, EnvConfig.defaultLng),
                              14.0);
                        } else {
                          _selectedSeasonId = null;
                          _mapCtrl.move(
                              LatLng(EnvConfig.defaultLat, EnvConfig.defaultLng),
                              13.0);
                        }
                      });
                      _fetchPlaces();
                    },
                    child: Icon(
                      Icons.alt_route_rounded,
                      color: _selectedSeasonId != null
                          ? const Color(0xFF2563EB)
                          : const Color(0xFF09090B),
                      size: 22,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _FloatingCircleBtn(
                    onTap: () => _mapCtrl.move(
                        LatLng(EnvConfig.defaultLat, EnvConfig.defaultLng), 13.0),
                    child: const Icon(Icons.near_me_rounded,
                        color: Color(0xFF09090B), size: 20),
                  ),
                ],
              ),
            ),

          // 4. Bottom Sheet blanco redondeado
          Align(
            alignment: Alignment.bottomCenter,
            child: _buildBottomSheet(),
          ),
        ],
      ),
    );
  }

  Widget _buildBottomSheet() {
    return Container(
      width: double.infinity,
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height *
            (_sheetView == _SheetView.explore ? 0.34 : 0.50),
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.14),
            blurRadius: 24,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
          child: switch (_sheetView) {
            _SheetView.explore => _buildExploreContent(),
            _SheetView.detail => _buildDetailContent(),
            _SheetView.routePlan => _buildRoutePlanContent(),
            _SheetView.routeSteps => _buildRouteStepsContent(),
          },
        ),
      ),
    );
  }

  Widget _buildExploreContent() {
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Center(
            child: Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFE2E8F0),
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            '¿Qué estás buscando?',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: Color(0xFF09090B),
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 42,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, idx) {
                final cat = _categories[idx];
                final active = _selectedCategory == cat['key'];
                return GestureDetector(
                  onTap: () {
                    setState(() => _selectedCategory = cat['key']!);
                    _fetchPlaces();
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: active
                          ? const Color(0xFF09090B)
                          : const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Text(
                      cat['label']!,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: active ? Colors.white : const Color(0xFF09090B),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          if (_seasons.isNotEmpty)
            SizedBox(
              height: 36,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _seasons.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final s = _seasons[idx];
                  final active = _selectedSeasonId == s.id;
                  return GestureDetector(
                    onTap: () {
                      setState(() =>
                          _selectedSeasonId = active ? null : s.id);
                      _fetchPlaces();
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: active
                            ? const Color(0xFF2563EB)
                            : const Color(0xFFEFF6FF),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        s.name,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: active ? Colors.white : const Color(0xFF1D4ED8),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          if (_loading)
            const Padding(
              padding: EdgeInsets.only(top: 12),
              child: LinearProgressIndicator(minHeight: 2),
            ),
        ],
      ),
    );
  }

  Widget _buildDetailContent() {
    final p = _selectedPlace;
    if (p == null) return const SizedBox.shrink();
    final gallery = p.galleryUrls.isNotEmpty ? p.galleryUrls : [p.coverImageUrl];

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      p.name,
                      style: const TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF09090B),
                      ),
                    ),
                    Text(
                      '${p.locality} • ${p.openHours}',
                      style: const TextStyle(
                          fontSize: 12, color: Color(0xFF64748B)),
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
                          color: Color(0xFFF59E0B), size: 18),
                      const SizedBox(width: 3),
                      Text(
                        p.rating.toStringAsFixed(1),
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15),
                      ),
                    ],
                  ),
                  Text(
                    '${p.reviewCount} reseñas',
                    style:
                        const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 92,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: gallery.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (_, idx) => ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: Image.network(
                  gallery[idx],
                  width: 110,
                  height: 92,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) =>
                      Container(width: 110, color: const Color(0xFFE2E8F0)),
                ),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  onPressed: () => _openRoutePlanner(p),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF2563EB),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12)),
                    padding: const EdgeInsets.symmetric(vertical: 11),
                  ),
                  child: const Text('Cómo llegar',
                      style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => PlaceHeroScreen(
                          place: p,
                          onDirectionsTap: () => _openRoutePlanner(p),
                        ),
                      ),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF09090B),
                    side: const BorderSide(color: Color(0xFFE2E8F0)),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12)),
                    padding: const EdgeInsets.symmetric(vertical: 11),
                  ),
                  child: const Text('Cupones / Reservar',
                      style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRoutePlanContent() {
    final plan = _routePlan;
    if (plan == null || plan.modes.isEmpty) return const SizedBox.shrink();
    final activeMode = plan.modes[_selectedModeIdx];

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Rutas y Transporte',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: plan.modes.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, idx) {
                final m = plan.modes[idx];
                final selected = idx == _selectedModeIdx;
                return GestureDetector(
                  onTap: () => setState(() => _selectedModeIdx = idx),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: selected
                          ? const Color(0xFF2563EB)
                          : const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '${m.label} • ${m.durationMinutes} min',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: selected ? Colors.white : const Color(0xFF09090B),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          for (final opt in activeMode.options)
            InkWell(
              onTap: () {
                setState(() {
                  _activeRouteOption = opt;
                  _sheetView = _SheetView.routeSteps;
                });
              },
              child: Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${opt.durationMinutes} min • ${opt.distanceKm} km',
                          style: const TextStyle(
                              fontWeight: FontWeight.w700, fontSize: 14),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          opt.steps.isNotEmpty ? opt.steps.first.title : opt.tag,
                          style: const TextStyle(
                              fontSize: 12, color: Color(0xFF64748B)),
                        ),
                      ],
                    ),
                    Text(
                      opt.costUsd > 0
                          ? '\$${opt.costUsd.toStringAsFixed(2)}'
                          : 'Gratis',
                      style: const TextStyle(
                          fontWeight: FontWeight.w700, fontSize: 14),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildRouteStepsContent() {
    final opt = _activeRouteOption;
    if (opt == null) return const SizedBox.shrink();

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconButton(
                icon: const Icon(Icons.arrow_back_rounded),
                onPressed: () => setState(() => _sheetView = _SheetView.routePlan),
              ),
              Expanded(
                child: Text(
                  '${opt.durationMinutes} min • ${opt.distanceKm} km',
                  style: const TextStyle(
                      fontSize: 17, fontWeight: FontWeight.w800),
                ),
              ),
              Text(
                opt.costUsd > 0 ? '\$${opt.costUsd.toStringAsFixed(2)}' : 'Gratis',
                style:
                    const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
              ),
            ],
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => WalletScreen(initialUser: _currentUser),
                  ),
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFEFF6FF),
                foregroundColor: const Color(0xFF2563EB),
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              child: const Text('Ver Pase y Cupones QR',
                  style: TextStyle(fontWeight: FontWeight.w700)),
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'Pasos',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          for (final step in opt.steps)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                children: [
                  Icon(
                    step.type == 'WALK'
                        ? Icons.directions_walk_rounded
                        : Icons.directions_bus_rounded,
                    color: const Color(0xFF16A34A),
                    size: 20,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(step.title,
                            style: const TextStyle(
                                fontWeight: FontWeight.w600, fontSize: 13)),
                        Text(step.detail,
                            style: const TextStyle(
                                fontSize: 12, color: Color(0xFF64748B))),
                      ],
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _FloatingCircleBtn extends StatelessWidget {
  final Widget child;
  final VoidCallback onTap;

  const _FloatingCircleBtn({required this.child, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.14),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: child,
      ),
    );
  }
}
