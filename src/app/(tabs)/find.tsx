import { LocationPickerModal, SelectedLocation } from '@/components/ui/location-picker-modal';
import { SportIcon } from '@/components/ui/sport-icon';
import { useLocation } from '@/context/location-context';
import { DataService, Room } from '@/services/data.service';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DISTANCES = ['5 km', '10 km', '15 km', '20 km', '30 km'];

export default function FindRoomsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { location, setUserLocation: setGlobalLocation } = useLocation();

  const [selectedDistance, setSelectedDistance] = useState('5 km');
  const [rooms, setRooms] = useState<(Room & { distanceKm?: number })[]>([]);

  // Location states: manual override if user chooses a specific area or address
  const [manualLocation, setManualLocation] = useState<{
    name: string;
    lat: number;
    lng: number;
  } | null>(null);

  const activeLocation = manualLocation || {
    name: location.name,
    lat: location.latitude,
    lng: location.longitude,
  };

  const [showLocationModal, setShowLocationModal] = useState(false);

  const maxKm = parseInt(selectedDistance, 10) || 5;
  const loadRooms = useCallback(async () => {
    const list = await DataService.getRooms({
      maxDistanceKm: maxKm,
      userLat: activeLocation.lat,
      userLng: activeLocation.lng,
    });
    setRooms(list.filter((r) => !r.completed && r.status !== 'completed'));
  }, [maxKm, activeLocation.lat, activeLocation.lng]);

  useFocusEffect(
    useCallback(() => {
      loadRooms();
    }, [loadRooms])
  );

  const handleLocationSelect = (selected: SelectedLocation) => {
    const newLoc = {
      name: selected.title,
      lat: selected.latitude,
      lng: selected.longitude,
    };
    setManualLocation(newLoc);
    setGlobalLocation({
      name: selected.title,
      latitude: selected.latitude,
      longitude: selected.longitude,
    });
  };


  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* TOP HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Find a room</Text>
        <TouchableOpacity style={styles.filterButton} activeOpacity={0.7}>
          <Ionicons name="options-outline" size={22} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* LOCATION SELECTOR BAR */}
        <TouchableOpacity
          style={styles.locationBar}
          activeOpacity={0.8}
          onPress={() => setShowLocationModal(true)}
        >
          <View style={styles.locationLeft}>
            <Ionicons name="location" size={18} color="#1E60F4" />
            <Text style={styles.locationText} numberOfLines={1}>
              Near {activeLocation.name}
            </Text>
          </View>
          <Text style={styles.changeText}>Change</Text>
        </TouchableOpacity>

        {/* DISTANCE SECTION */}
        <View style={styles.distanceHeaderRow}>
          <Text style={styles.distanceLabel}>DISTANCE</Text>
          <Text style={styles.distanceValue}>{selectedDistance}</Text>
        </View>

        {/* DISTANCE PILLS (5, 10, 15, 20, 30 km) */}
        <View style={styles.distancePillsRow}>
          {DISTANCES.map((dist) => {
            const isSelected = selectedDistance === dist;
            return (
              <TouchableOpacity
                key={dist}
                style={[styles.distancePill, isSelected && styles.distancePillActive]}
                activeOpacity={0.8}
                onPress={() => setSelectedDistance(dist)}
              >
                <Text
                  style={[
                    styles.distancePillText,
                    isSelected && styles.distancePillTextActive,
                  ]}
                >
                  {dist}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* RESULTS HEADER */}
        <View style={styles.resultsHeaderRow}>
          <Text style={styles.resultsCount}>
            {rooms.length} {rooms.length === 1 ? 'room' : 'rooms'} within {selectedDistance}
          </Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.sortText}>Nearest first</Text>
          </TouchableOpacity>
        </View>

        {/* ROOM CARDS */}
        <View style={styles.roomsList}>
          {rooms.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={44} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No games within {selectedDistance}</Text>
              <Text style={styles.emptySub}>
                Try widening your distance filter or host your own game!
              </Text>
              <TouchableOpacity
                style={styles.hostGameBtn}
                activeOpacity={0.8}
                onPress={() => router.push('/rooms/create')}
              >
                <Text style={styles.hostGameBtnText}>Host a game</Text>
              </TouchableOpacity>
            </View>
          ) : (
            rooms.map((room) => {
              const spotsLeft = Math.max(0, room.players_needed - room.spots_filled);
              return (
                <TouchableOpacity
                  key={room.id}
                  style={styles.roomCard}
                  activeOpacity={0.88}
                  onPress={() => router.push(`/rooms/${room.id}`)}
                >
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.sportBadge}>
                      <SportIcon sport={room.sport} size={16} />
                      <Text style={styles.sportBadgeText}>{room.sport_name}</Text>
                    </View>
                    <Text style={styles.distanceText}>
                      {room.distanceKm !== undefined ? `${room.distanceKm} km away` : 'Nearby'}
                    </Text>
                  </View>

                  {/* Card Title */}
                  <Text style={styles.roomTitle}>{room.title}</Text>

                  {/* Card Footer */}
                  <View style={styles.cardFooter}>
                    <Text style={styles.timeLevelText}>
                      {room.date_text} · {room.time_text} · {room.skill_level}
                    </Text>
                    <View style={styles.spotsBadge}>
                      <Text style={styles.spotsBadgeText}>
                        {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* HELPER FOOTER TEXT */}
        <Text style={styles.helperFooterText}>
          Want more games? Try a wider distance.
        </Text>
      </ScrollView>

      {/* LOCATION SELECTION MODAL */}
      <LocationPickerModal
        visible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelect={handleLocationSelect}
        title="Find Games Near"
        placeholder="Search area, turf, or sports complex..."
        showCurrentLocationOption={true}
        allowCustomEntry={true}
      />

    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
  },
  locationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  locationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  changeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E60F4',
  },
  distanceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  distanceLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#64748B',
  },
  distanceValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E60F4',
  },
  distancePillsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  distancePill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginHorizontal: 3,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  distancePillActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  distancePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  distancePillTextActive: {
    color: '#FFFFFF',
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  sortText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  roomsList: {
    gap: 14,
    marginBottom: 24,
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  hostGameBtn: {
    marginTop: 18,
    backgroundColor: '#1E60F4',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 9999,
  },
  hostGameBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  roomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    padding: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: '#EFF6FF',
  },
  sportBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  roomTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeLevelText: {
    fontSize: 13,
    color: '#64748B',
  },
  spotsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: '#EFF6FF',
  },
  spotsBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
  helperFooterText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },
});
