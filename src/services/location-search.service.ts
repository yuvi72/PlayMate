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

export class LocationSearchService {
  /**
   * Search places using Photon OpenStreetMap API with local fallback
   */
  static async searchPlaces(
    query: string,
    userLat?: number,
    userLng?: number
  ): Promise<LocationSuggestion[]> {
    const trimmed = query.trim();

    // 1. If empty query, return popular venues sorted by distance if user coordinates provided
    if (!trimmed) {
      if (userLat !== undefined && userLng !== undefined) {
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

    // 2. Query Photon autocomplete API
    const apiResults: LocationSuggestion[] = [];
    try {
      let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=8`;
      if (userLat !== undefined && userLng !== undefined) {
        url += `&lat=${userLat}&lon=${userLng}`;
      }

      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        if (data.features && Array.isArray(data.features)) {
          for (let i = 0; i < data.features.length; i++) {
            const f = data.features[i];
            const p = f.properties || {};
            const coords = f.geometry?.coordinates; // [lng, lat]
            if (!coords || coords.length < 2) continue;

            const lon = coords[0];
            const lat = coords[1];

            const name = p.name || p.street || trimmed;
            const subtitleParts = [
              p.street,
              p.district,
              p.city,
              p.state,
              p.country,
            ].filter(Boolean);

            // Deduplicate if subtitle begins with name
            const subtitle = subtitleParts
              .filter((part) => part && part.toLowerCase() !== name.toLowerCase())
              .slice(0, 3)
              .join(', ');

            const isSports =
              p.osm_value === 'sports' ||
              p.osm_value === 'pitch' ||
              p.osm_value === 'stadium' ||
              p.osm_key === 'sport' ||
              name.toLowerCase().includes('stadium') ||
              name.toLowerCase().includes('ground') ||
              name.toLowerCase().includes('turf') ||
              name.toLowerCase().includes('arena') ||
              name.toLowerCase().includes('sports') ||
              name.toLowerCase().includes('club');

            apiResults.push({
              id: `photon-${p.osm_id || i}`,
              title: name,
              subtitle: subtitle || p.country || 'Location',
              latitude: lat,
              longitude: lon,
              isVenue: isSports,
              distanceKm:
                userLat !== undefined && userLng !== undefined
                  ? calculateDistanceKm(userLat, userLng, lat, lon)
                  : undefined,
            });
          }
        }
      }
    } catch (apiErr) {
      console.log('[LocationSearch] Photon API error, using geocode fallback:', apiErr);
    }

    // 3. Fallback: If Photon had no results, use Expo Location geocodeAsync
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

    // 4. Combine curated + API results, deduplicate by proximity
    const combined: LocationSuggestion[] = [...matchedCurated];

    for (const item of apiResults) {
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

    // Sort: items matching sports venues or nearer first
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
