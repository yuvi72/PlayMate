import * as Location from 'expo-location';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface UserLocation {
  name: string;
  city: string;
  district?: string;
  subregion?: string;
  latitude: number;
  longitude: number;
  hasPermission: boolean;
  isLoading: boolean;
}

interface LocationContextType {
  location: UserLocation;
  requestLocation: () => Promise<UserLocation | null>;
  setUserLocation: (loc: Partial<UserLocation>) => void;
}

const DEFAULT_LOCATION: UserLocation = {
  name: 'Sector 18, Noida',
  city: 'Delhi NCR',
  district: 'Gautam Buddha Nagar',
  subregion: 'Noida',
  latitude: 28.5700,
  longitude: 77.3200,
  hasPermission: false,
  isLoading: true,
};

const LocationContext = createContext<LocationContextType>({
  location: DEFAULT_LOCATION,
  requestLocation: async () => null,
  setUserLocation: () => {},
});

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocationState] = useState<UserLocation>(DEFAULT_LOCATION);

  const fetchLocationAsync = useCallback(async (): Promise<UserLocation | null> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('[Location] Foreground permission denied:', status);
        setLocationState((prev) => ({
          ...prev,
          hasPermission: false,
          isLoading: false,
        }));
        return null;
      }

      let pos: Location.LocationObject | null = null;
      try {
        pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      } catch (curErr) {
        console.log('[Location] getCurrentPositionAsync failed, trying getLastKnownPositionAsync:', curErr);
        try {
          pos = await Location.getLastKnownPositionAsync();
        } catch (lastErr) {
          console.log('[Location] getLastKnownPositionAsync failed:', lastErr);
        }
      }

      if (!pos) {
        console.log('[Location] No position fix yet, keeping default location with hasPermission=true');
        setLocationState((prev) => ({
          ...prev,
          hasPermission: true,
          isLoading: false,
        }));
        return null;
      }

      const { latitude, longitude } = pos.coords;
      let city = 'Delhi NCR';
      let name = 'Current Location';
      let district: string | undefined;
      let subregion: string | undefined;

      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (places && places.length > 0) {
          const p = places[0];
          district = p.district || undefined;
          subregion = p.subregion || undefined;
          city = p.city || p.subregion || p.district || '';

          const primaryName = p.name || p.street || p.subregion;
          const secondaryName = p.district || p.city;
          if (primaryName && secondaryName && primaryName !== secondaryName) {
            name = `${primaryName}, ${secondaryName}`;
          } else {
            name = primaryName || secondaryName || city;
          }
        }
      } catch (geoErr) {
        console.warn('[Location] Reverse geocode error:', geoErr);
      }

      // If city couldn't be determined or defaulted, use Google Geocoding API
      const googleKey =
        process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
        process.env.EXPO_PUBLIC_GOOGLE_MAP_API_KEY ||
        process.env.GOOGLE_MAP_API_KEY;

      if ((!city || city === 'Delhi NCR') && googleKey) {
        try {
          const gRes = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${googleKey}`
          );
          if (gRes.ok) {
            const gData = await gRes.json();
            if (gData.results && gData.results.length > 0) {
              const best = gData.results[0];
              name = best.formatted_address?.split(',').slice(0, 2).join(', ').trim() || name;
              const localityComp = best.address_components?.find((c: any) =>
                c.types?.includes('locality')
              );
              const adminComp = best.address_components?.find((c: any) =>
                c.types?.includes('administrative_area_level_2')
              );
              if (localityComp?.long_name) {
                city = localityComp.long_name;
              } else if (adminComp?.long_name) {
                city = adminComp.long_name;
              }
            }
          }
        } catch (gErr) {
          console.warn('[Location] Google reverse geocode fallback error:', gErr);
        }
      }

      if (!city) city = 'Delhi NCR';

      const updatedLocation: UserLocation = {
        name,
        city,
        district,
        subregion,
        latitude,
        longitude,
        hasPermission: true,
        isLoading: false,
      };

      setLocationState(updatedLocation);
      console.log('[Location] User location set:', updatedLocation);
      return updatedLocation;
    } catch (err) {
      console.error('[Location] Error fetching user location:', err);
      setLocationState((prev) => ({
        ...prev,
        hasPermission: false,
        isLoading: false,
      }));
      return null;
    }
  }, []);

  // Request location permission and current position on app start
  useEffect(() => {
    let isMounted = true;
    (async () => {
      const result = await fetchLocationAsync();
      if (!isMounted && result) {
        // cleanup safety
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [fetchLocationAsync]);

  const setUserLocation = (loc: Partial<UserLocation>) => {
    setLocationState((prev) => ({ ...prev, ...loc }));
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        requestLocation: fetchLocationAsync,
        setUserLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);
