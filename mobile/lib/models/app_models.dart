class UserModel {
  final String id;
  final String email;
  final String fullName;
  final String role;
  final String? avatarUrl;
  final ActiveMembershipModel? activeMembership;

  UserModel({
    required this.id,
    required this.email,
    required this.fullName,
    required this.role,
    this.avatarUrl,
    this.activeMembership,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? '',
      email: json['email'] ?? '',
      fullName: json['fullName'] ?? '',
      role: json['role'] ?? 'TOURIST',
      avatarUrl: json['avatarUrl'],
      activeMembership: json['activeMembership'] != null
          ? ActiveMembershipModel.fromJson(json['activeMembership'])
          : null,
    );
  }
}

class ActiveMembershipModel {
  final String id;
  final String passCode;
  final String status;
  final String expiresAt;
  final String planName;

  ActiveMembershipModel({
    required this.id,
    required this.passCode,
    required this.status,
    required this.expiresAt,
    required this.planName,
  });

  factory ActiveMembershipModel.fromJson(Map<String, dynamic> json) {
    return ActiveMembershipModel(
      id: json['id'] ?? '',
      passCode: json['passCode'] ?? '',
      status: json['status'] ?? 'ACTIVE',
      expiresAt: json['expiresAt'] ?? '',
      planName: json['plan']?['name'] ?? 'Pase Turista',
    );
  }
}

class LatLngPoint {
  final double lat;
  final double lng;

  LatLngPoint({required this.lat, required this.lng});

  factory LatLngPoint.fromJson(Map<String, dynamic> json) {
    return LatLngPoint(
      lat: (json['lat'] as num).toDouble(),
      lng: (json['lng'] as num).toDouble(),
    );
  }
}

class SeasonModel {
  final String id;
  final String slug;
  final String name;
  final String subtitle;
  final List<LatLngPoint> primaryPolyline;

  SeasonModel({
    required this.id,
    required this.slug,
    required this.name,
    required this.subtitle,
    required this.primaryPolyline,
  });

  factory SeasonModel.fromJson(Map<String, dynamic> json) {
    final routes = (json['routes'] as List<dynamic>? ?? []);
    final poly = routes.isNotEmpty
        ? ((routes.first['polyline'] as List<dynamic>? ?? [])
            .map((e) => LatLngPoint.fromJson(e as Map<String, dynamic>))
            .toList())
        : <LatLngPoint>[];
    return SeasonModel(
      id: json['id'] ?? '',
      slug: json['slug'] ?? '',
      name: json['name'] ?? '',
      subtitle: json['subtitle'] ?? '',
      primaryPolyline: poly,
    );
  }
}

class PromotionModel {
  final String id;
  final String title;
  final String description;
  final String discountLabel;

  PromotionModel({
    required this.id,
    required this.title,
    required this.description,
    required this.discountLabel,
  });

  factory PromotionModel.fromJson(Map<String, dynamic> json) {
    return PromotionModel(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      discountLabel: json['discountLabel'] ?? '',
    );
  }
}

class HotelRoomModel {
  final String id;
  final String name;
  final String description;
  final int capacity;
  final double basePriceUsd;
  final double memberPriceUsd;
  final String imageUrl;

  HotelRoomModel({
    required this.id,
    required this.name,
    required this.description,
    required this.capacity,
    required this.basePriceUsd,
    required this.memberPriceUsd,
    required this.imageUrl,
  });

  factory HotelRoomModel.fromJson(Map<String, dynamic> json) {
    return HotelRoomModel(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      capacity: (json['capacity'] as num?)?.toInt() ?? 2,
      basePriceUsd: (json['basePriceUsd'] as num?)?.toDouble() ?? 0,
      memberPriceUsd: (json['memberPriceUsd'] as num?)?.toDouble() ?? 0,
      imageUrl: json['imageUrl'] ?? '',
    );
  }
}

class PlaceModel {
  final String id;
  final String name;
  final String slug;
  final String category;
  final String locality;
  final String description;
  final String address;
  final double latitude;
  final double longitude;
  final String openHours;
  final bool isOpenNow;
  final double rating;
  final int reviewCount;
  final String coverImageUrl;
  final List<String> galleryUrls;
  final int memberDiscountPct;
  final List<PromotionModel> promotions;
  final List<HotelRoomModel> rooms;

  PlaceModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.category,
    required this.locality,
    required this.description,
    required this.address,
    required this.latitude,
    required this.longitude,
    required this.openHours,
    required this.isOpenNow,
    required this.rating,
    required this.reviewCount,
    required this.coverImageUrl,
    required this.galleryUrls,
    required this.memberDiscountPct,
    required this.promotions,
    required this.rooms,
  });

  factory PlaceModel.fromJson(Map<String, dynamic> json) {
    return PlaceModel(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      slug: json['slug'] ?? '',
      category: json['category'] ?? '',
      locality: json['locality'] ?? '',
      description: json['description'] ?? '',
      address: json['address'] ?? '',
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      openHours: json['openHours'] ?? '',
      isOpenNow: json['isOpenNow'] ?? true,
      rating: (json['rating'] as num?)?.toDouble() ?? 4.5,
      reviewCount: (json['reviewCount'] as num?)?.toInt() ?? 0,
      coverImageUrl: json['coverImageUrl'] ?? '',
      galleryUrls: (json['galleryUrls'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toList(),
      memberDiscountPct: (json['memberDiscountPct'] as num?)?.toInt() ?? 0,
      promotions: (json['promotions'] as List<dynamic>? ?? [])
          .map((e) => PromotionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
      rooms: (json['rooms'] as List<dynamic>? ?? [])
          .map((e) => HotelRoomModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class RouteStepModel {
  final String type;
  final String title;
  final String detail;

  RouteStepModel({
    required this.type,
    required this.title,
    required this.detail,
  });

  factory RouteStepModel.fromJson(Map<String, dynamic> json) {
    return RouteStepModel(
      type: json['type'] ?? 'WALK',
      title: json['title'] ?? '',
      detail: json['detail'] ?? '',
    );
  }
}

class RouteOptionModel {
  final String id;
  final String tag;
  final int durationMinutes;
  final double distanceKm;
  final double costUsd;
  final List<String> lines;
  final List<RouteStepModel> steps;

  RouteOptionModel({
    required this.id,
    required this.tag,
    required this.durationMinutes,
    required this.distanceKm,
    required this.costUsd,
    required this.lines,
    required this.steps,
  });

  factory RouteOptionModel.fromJson(Map<String, dynamic> json) {
    return RouteOptionModel(
      id: json['id'] ?? '',
      tag: json['tag'] ?? '',
      durationMinutes: (json['durationMinutes'] as num?)?.toInt() ?? 0,
      distanceKm: (json['distanceKm'] as num?)?.toDouble() ?? 0,
      costUsd: (json['costUsd'] as num?)?.toDouble() ?? 0,
      lines: (json['lines'] as List<dynamic>? ?? []).map((e) => e.toString()).toList(),
      steps: (json['steps'] as List<dynamic>? ?? [])
          .map((e) => RouteStepModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class RouteModeModel {
  final String mode;
  final String label;
  final int durationMinutes;
  final double costUsd;
  final List<RouteOptionModel> options;

  RouteModeModel({
    required this.mode,
    required this.label,
    required this.durationMinutes,
    required this.costUsd,
    required this.options,
  });

  factory RouteModeModel.fromJson(Map<String, dynamic> json) {
    return RouteModeModel(
      mode: json['mode'] ?? '',
      label: json['label'] ?? '',
      durationMinutes: (json['durationMinutes'] as num?)?.toInt() ?? 0,
      costUsd: (json['costUsd'] as num?)?.toDouble() ?? 0,
      options: (json['options'] as List<dynamic>? ?? [])
          .map((e) => RouteOptionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class RoutePlanModel {
  final double distanceKm;
  final List<LatLngPoint> geometry;
  final List<RouteModeModel> modes;

  RoutePlanModel({
    required this.distanceKm,
    required this.geometry,
    required this.modes,
  });

  factory RoutePlanModel.fromJson(Map<String, dynamic> json) {
    return RoutePlanModel(
      distanceKm: (json['distanceKm'] as num?)?.toDouble() ?? 0,
      geometry: (json['geometry'] as List<dynamic>? ?? [])
          .map((e) => LatLngPoint.fromJson(e as Map<String, dynamic>))
          .toList(),
      modes: (json['modes'] as List<dynamic>? ?? [])
          .map((e) => RouteModeModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class CouponQrModel {
  final String id;
  final String code;
  final String status;
  final String placeName;
  final String promoTitle;

  CouponQrModel({
    required this.id,
    required this.code,
    required this.status,
    required this.placeName,
    required this.promoTitle,
  });

  factory CouponQrModel.fromJson(Map<String, dynamic> json) {
    return CouponQrModel(
      id: json['id'] ?? '',
      code: json['code'] ?? '',
      status: json['status'] ?? 'ACTIVE',
      placeName: json['place']?['name'] ?? '',
      promoTitle: json['promotion']?['title'] ?? '',
    );
  }
}

class HotelBookingModel {
  final String id;
  final String bookingCode;
  final String placeName;
  final String roomName;
  final int nights;
  final double totalUsd;
  final double discountAppliedUsd;
  final String status;

  HotelBookingModel({
    required this.id,
    required this.bookingCode,
    required this.placeName,
    required this.roomName,
    required this.nights,
    required this.totalUsd,
    required this.discountAppliedUsd,
    required this.status,
  });

  factory HotelBookingModel.fromJson(Map<String, dynamic> json) {
    return HotelBookingModel(
      id: json['id'] ?? '',
      bookingCode: json['bookingCode'] ?? '',
      placeName: json['place']?['name'] ?? '',
      roomName: json['room']?['name'] ?? '',
      nights: (json['nights'] as num?)?.toInt() ?? 1,
      totalUsd: (json['totalUsd'] as num?)?.toDouble() ?? 0,
      discountAppliedUsd: (json['discountAppliedUsd'] as num?)?.toDouble() ?? 0,
      status: json['status'] ?? 'CONFIRMED',
    );
  }
}
