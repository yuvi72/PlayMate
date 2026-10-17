import * as Location from 'expo-location';

export interface LocationSuggestion {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  isVenue?: boolean;
  distanceKm?: number;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export const POPULAR_SPORTS_VENUES: LocationSuggestion[] = [
  // Hisar, Haryana
  {
    id: 'venue-mahavir-stadium-hisar',
    title: 'Mahavir Stadium',
    subtitle: 'Behind Madhuban Park, Prem Nagar, Hisar, Haryana',
    latitude: 29.1502,
    longitude: 75.7175,
    isVenue: true,
  },
  {
    id: 'venue-giri-centre-hisar',
    title: 'Giri Centre Sports Complex',
    subtitle: 'CCS HAU Campus, Hisar, Haryana',
    latitude: 29.1485,
    longitude: 75.7065,
    isVenue: true,
  },
  {
    id: 'venue-vidyut-nagar-badminton',
    title: 'Badminton Hall Vidyut Nagar',
    subtitle: 'Shanti Vihar Colony, Vidyut Nagar, Hisar, Haryana',
    latitude: 29.1358,
    longitude: 75.7515,
    isVenue: true,
  },
  {
    id: 'venue-sophia-cricket-academy',
    title: 'Sophia Cricket Academy',
    subtitle: 'Kaimri-Mangali Rd, near The Aryan School, Hisar, Haryana',
    latitude: 29.1053,
    longitude: 75.7205,
    isVenue: true,
  },
  {
    id: 'venue-shuttle-masters-hisar',
    title: 'Shuttle Masters Badminton Academy',
    subtitle: 'Dabra Chowk Rd, Aarcity Hisar, Haryana',
    latitude: 29.1227,
    longitude: 75.7445,
    isVenue: true,
  },
  {
    id: 'venue-sector-14-hisar',
    title: 'Sector 14 Sports Ground',
    subtitle: 'Sector 14, Hisar, Haryana',
    latitude: 29.1550,
    longitude: 75.7350,
    isVenue: true,
  },

  // Delhi NCR
  {
    id: 'venue-siri-fort',
    title: 'Siri Fort Sports Complex',
    subtitle: 'August Kranti Marg, Siri Fort, New Delhi',
    latitude: 28.5535,
    longitude: 77.2201,
    isVenue: true,
  },
  {
    id: 'venue-jln-stadium',
    title: 'Jawaharlal Nehru Stadium',
    subtitle: 'Pragati Vihar, Bhishma Pitamah Marg, New Delhi',
    latitude: 28.5828,
    longitude: 77.2344,
    isVenue: true,
  },
  {
    id: 'venue-dhyan-chand',
    title: 'Major Dhyan Chand National Stadium',
    subtitle: 'Near India Gate, New Delhi',
    latitude: 28.6129,
    longitude: 77.2371,
    isVenue: true,
  },
  {
    id: 'venue-decathlon-noida',
    title: 'Decathlon Sports Ground',
    subtitle: 'Sector 38A, Noida, Uttar Pradesh',
    latitude: 28.5680,
    longitude: 77.3209,
    isVenue: true,
  },
  {
    id: 'venue-sector-18-arena',
    title: 'Sector 18 Sports Arena',
    subtitle: 'Sector 18, Noida, Uttar Pradesh',
    latitude: 28.5700,
    longitude: 77.3200,
    isVenue: true,
  },
  {
    id: 'venue-cyber-hub-turf',
    title: 'DLF Cyber Hub Sports Turf',
    subtitle: 'DLF Cyber City, Phase 2, Gurugram, Haryana',
    latitude: 28.4952,
    longitude: 77.0892,
    isVenue: true,
  },
  {
    id: 'venue-thyagaraj',
    title: 'Thyagaraj Sports Complex',
    subtitle: 'INA Colony, South Extension, New Delhi',
    latitude: 28.5752,
    longitude: 77.2144,
    isVenue: true,
  },
  {
    id: 'venue-tau-devi-lal',
    title: 'Tau Devi Lal Sports Complex',
    subtitle: 'Sector 38, Gurugram, Haryana',
    latitude: 28.4358,
    longitude: 77.0422,
    isVenue: true,
  },
  {
    id: 'venue-yamuna-sports',
    title: 'Yamuna Sports Complex',
    subtitle: 'Surajmal Vihar, East Delhi',
    latitude: 28.6606,
    longitude: 77.3101,
    isVenue: true,
  },
  {
    id: 'venue-connaught-place',
    title: 'Connaught Place Sports Arena',
    subtitle: 'Central Park, Connaught Place, New Delhi',
    latitude: 28.6315,
    longitude: 77.2167,
    isVenue: true,
  },

  // Bangalore
  {
    id: 'venue-padukone-dravid',
    title: 'Padukone-Dravid Centre for Sports',
    subtitle: 'Bettahalasuru, Yelahanka, Bengaluru',
    latitude: 13.1678,
    longitude: 77.5816,
    isVenue: true,
  },
  {
    id: 'venue-kanteerava',
    title: 'Kanteerava Stadium',
    subtitle: 'Kasturba Road, Sampangi Rama Nagar, Bengaluru',
    latitude: 12.9698,
    longitude: 77.5926,
    isVenue: true,
  },
  {
    id: 'venue-indiranagar-club',
    title: 'Indiranagar Sports Club',
    subtitle: '100 Feet Road, Indiranagar, Bengaluru',
    latitude: 12.9784,
    longitude: 77.6408,
    isVenue: true,
  },
  {
    id: 'venue-play-arena',
    title: 'The Play Arena Sports Complex',
    subtitle: 'Kasavanahalli, Sarjapur Road, Bengaluru',
    latitude: 12.9062,
    longitude: 77.6826,
    isVenue: true,
  },

  // Mumbai
  {
    id: 'venue-bandra-turf',
    title: 'Bandra West Turf Arena',
    subtitle: 'Carter Road, Bandra West, Mumbai',
    latitude: 19.0596,
    longitude: 72.8295,
    isVenue: true,
  },
  {
    id: 'venue-andheri-sports',
    title: 'Andheri Sports Complex',
    subtitle: 'Veera Desai Road, Andheri West, Mumbai',
    latitude: 19.1363,
    longitude: 72.8311,
    isVenue: true,
  },

  // Hyderabad
  {
    id: 'venue-gachibowli',
    title: 'Gachibowli Stadium',
    subtitle: 'Old Mumbai Highway, Gachibowli, Hyderabad',
    latitude: 17.4435,
    longitude: 78.3489,
    isVenue: true,
  },
  {
    id: 'venue-hitec-turf',
    title: 'Hitec City Football & Badminton Turf',
    subtitle: 'Madhapur, Hitec City, Hyderabad',
    latitude: 17.4435,
    longitude: 78.3772,
    isVenue: true,
  },

  // Mountain View (US / Emulator friendly)
  {
    id: 'venue-mountain-view-rengstorff',
    title: 'Rengstorff Park Sports Complex',
    subtitle: '201 S Rengstorff Ave, Mountain View, CA',
    latitude: 37.4042,
    longitude: -122.0967,
    isVenue: true,
  },
  {
    id: 'venue-mountain-view-pavilion',
    title: 'Mountain View Sports Pavilion',
    subtitle: '1600 Amphitheatre Pkwy, Mountain View, CA',
    latitude: 37.4220,
    longitude: -122.0841,
    isVenue: true,
  },
  {
    id: 'venue-shoreline-fields',
    title: 'Shoreline Athletic Fields',
    subtitle: 'North Bayshore, Mountain View, CA',
    latitude: 37.4290,
    longitude: -122.0850,
    isVenue: true,
  },
];

function getGoogleApiKey(): string {
  return (
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    process.env.EXPO_PUBLIC_GOOGLE_MAP_API_KEY ||
    process.env.GOOGLE_MAP_API_KEY ||
    ''
  );
}

interface GooglePlaceLocation {
  latitude: number;
  longitude: number;
}

interface GooglePlaceItem {
  id: string;
  types?: string[];
  formattedAddress?: string;
  location?: GooglePlaceLocation;
  displayName?: {
    text?: string;
    languageCode?: string;
  };
}

function isSportsPlace(types: string[] = [], name = ''): boolean {
  const sportsTypes = [
    'sports_complex',
    'stadium',
    'sports_activity_location',
    'playground',
    'athletic_field',
    'swimming_pool',
    'gym',
    'sports_club',
    'sports_coaching',
    'sports_school',
  ];
  if (types.some((t) => sportsTypes.includes(t))) return true;

  const n = name.toLowerCase();
  return (
    n.includes('stadium') ||
    n.includes('ground') ||
    n.includes('turf') ||
    n.includes('arena') ||
    n.includes('sports') ||
    n.includes('club') ||
    n.includes('academy') ||
    n.includes('complex') ||
    n.includes('court') ||
    n.includes('field') ||
    n.includes('pool') ||
    n.includes('badminton') ||
    n.includes('cricket') ||
    n.includes('football')
  );
}

export class LocationSearchService {
  /**
   * Search nearby sports venues using Google Places API (New)
   */
  static async searchNearbyVenues(
    userLat: number,
    userLng: number,
    radiusMeters = 25000
  ): Promise<LocationSuggestion[]> {
    const apiKey = getGoogleApiKey();
    if (!apiKey) {
      console.log('[LocationSearch] No Google Maps API key found in env');
      return [];
    }

    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.types',
        },
        body: JSON.stringify({
          includedTypes: [
            'sports_complex',
            'stadium',
            'sports_activity_location',
            'playground',
            'athletic_field',
            'sports_club',
            'fitness_center',
            'swimming_pool',
          ],
          maxResultCount: 15,
          locationRestriction: {
            circle: {
              center: { latitude: userLat, longitude: userLng },
              radius: radiusMeters,
            },
          },
        }),
      });

      if (!res.ok) {
        console.log('[LocationSearch] Google Places searchNearby error status:', res.status);
        return [];
      }

      const data: { places?: GooglePlaceItem[] } = await res.json();
      if (!data.places || !Array.isArray(data.places)) return [];

      console.log('[LocationSearch] Google Places found', data.places.length, 'nearby venues');

      return data.places
        .filter((p) => p.location?.latitude && p.location?.longitude)
        .map((p) => {
          const lat = p.location!.latitude;
          const lon = p.location!.longitude;
          const title = p.displayName?.text || 'Sports Venue';
          return {
            id: `google-${p.id}`,
            title,
            subtitle: p.formattedAddress || 'Nearby Venue',
            latitude: lat,
            longitude: lon,
            isVenue: true,
            distanceKm: calculateDistanceKm(userLat, userLng, lat, lon),
          };
        })
        .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } catch (err) {
      console.log('[LocationSearch] Google Places searchNearby exception:', err);
      return [];
    }
  }

  /**
   * Search places by query text using Google Places API (New)
   */
  static async searchText(
    query: string,
    userLat?: number,
    userLng?: number
  ): Promise<LocationSuggestion[]> {
    const apiKey = getGoogleApiKey();
    if (!apiKey) return [];

    try {
      const body: Record<string, any> = {
        textQuery: query,
        pageSize: 10,
      };

      if (userLat !== undefined && userLng !== undefined) {
        body.locationBias = {
          circle: {
            center: { latitude: userLat, longitude: userLng },
            radius: 50000.0,
          },
        };
      }

      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.types',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        console.log('[LocationSearch] Google Places searchText error status:', res.status);
        return [];
      }

      const data: { places?: GooglePlaceItem[] } = await res.json();
      if (!data.places || !Array.isArray(data.places)) return [];

      return data.places
        .filter((p) => p.location?.latitude && p.location?.longitude)
        .map((p) => {
          const lat = p.location!.latitude;
          const lon = p.location!.longitude;
          const title = p.displayName?.text || query;
          const isVenue = isSportsPlace(p.types, title);
          return {
            id: `google-${p.id}`,
            title,
            subtitle: p.formattedAddress || 'Location',
            latitude: lat,
            longitude: lon,
            isVenue,
            distanceKm:
              userLat !== undefined && userLng !== undefined
                ? calculateDistanceKm(userLat, userLng, lat, lon)
                : undefined,
          };
        });
    } catch (err) {
      console.log('[LocationSearch] Google Places searchText exception:', err);
      return [];
    }
  }

  /**
   * Search places using Google Places API with local fallback
   */
  static async searchPlaces(
    query: string,
    userLat?: number,
    userLng?: number
  ): Promise<LocationSuggestion[]> {
    const trimmed = query.trim();

    // 1. If empty query, dynamically fetch nearby sports venues via Google Places
    if (!trimmed) {
      if (userLat !== undefined && userLng !== undefined) {
        const nearby = await LocationSearchService.searchNearbyVenues(userLat, userLng);
        if (nearby.length > 0) {
          return nearby;
        }

        return POPULAR_SPORTS_VENUES.map((v) => ({
          ...v,
          distanceKm: calculateDistanceKm(userLat, userLng, v.latitude, v.longitude),
        })).sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      }
      return POPULAR_SPORTS_VENUES;
    }

    const qLower = trimmed.toLowerCase();
    const matchedCurated = POPULAR_SPORTS_VENUES.filter(
      (v) =>
        v.title.toLowerCase().includes(qLower) ||
        v.subtitle.toLowerCase().includes(qLower)
    ).map((v) => ({
      ...v,
      distanceKm:
        userLat !== undefined && userLng !== undefined
          ? calculateDistanceKm(userLat, userLng, v.latitude, v.longitude)
          : undefined,
    }));

    // 2. Query Google Places API (New)
    let apiResults: LocationSuggestion[] = [];
    if (getGoogleApiKey()) {
      apiResults = await LocationSearchService.searchText(trimmed, userLat, userLng);
    }

    // 3. Fallback: If no results found from Google, use Expo Location geocodeAsync
    if (apiResults.length === 0 && matchedCurated.length === 0) {
      try {
        const geoResults = await Location.geocodeAsync(trimmed);
        if (geoResults && geoResults.length > 0) {
          for (let i = 0; i < Math.min(geoResults.length, 3); i++) {
            const g = geoResults[i];
            apiResults.push({
              id: `geocode-${i}`,
              title: trimmed,
              subtitle: 'Address / Location',
              latitude: g.latitude,
              longitude: g.longitude,
              isVenue: false,
              distanceKm:
                userLat !== undefined && userLng !== undefined
                  ? calculateDistanceKm(userLat, userLng, g.latitude, g.longitude)
                  : undefined,
            });
          }
        }
      } catch (geoErr) {
        console.log('[LocationSearch] geocodeAsync fallback error:', geoErr);
      }
    }

    // 4. Combine API results + curated results, with live API results first
    const combined: LocationSuggestion[] = [...apiResults];

    for (const item of matchedCurated) {
      const alreadyExists = combined.some(
        (c) =>
          c.title.toLowerCase() === item.title.toLowerCase() ||
          (Math.abs(c.latitude - item.latitude) < 0.005 &&
            Math.abs(c.longitude - item.longitude) < 0.005)
      );
      if (!alreadyExists) {
        combined.push(item);
      }
    }

    // Sort: sports venues first, then by distance
    combined.sort((a, b) => {
      if (a.isVenue && !b.isVenue) return -1;
      if (!a.isVenue && b.isVenue) return 1;
      if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });

    return combined;
  }
}
