import { SportIcon } from '@/components/ui/sport-icon';
import { DataService, Room } from '@/services/data.service';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DISTANCES = ['5 km', '10 km', '15 km', '20 km', '30 km'];

const POPULAR_AREAS = [
  { name: 'Sector 18, Noida', lat: 28.5700, lng: 77.3200 },
  { name: 'Connaught Place, Delhi', lat: 28.6315, lng: 77.2167 },
  { name: 'Cyber Hub, Gurgaon', lat: 28.4952, lng: 77.0892 },
  { name: 'South Extension, Delhi', lat: 28.5708, lng: 77.2228 },
  { name: 'Indiranagar, Bangalore', lat: 12.9784, lng: 77.6408 },
  { name: 'Bandra West, Mumbai', lat: 19.0596, lng: 72.8295 },
  { name: 'Hitec City, Hyderabad', lat: 17.4435, lng: 78.3772 },
];


export default function FindRoomsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addressInputRef = useRef<TextInput>(null);

  const [selectedDistance, setSelectedDistance] = useState('5 km');
  const [rooms, setRooms] = useState<(Room & { distanceKm?: number })[]>([]);


  // Location states
  const [userLocation, setUserLocation] = useState({
    name: 'Sector 18, Noida',
    lat: 28.5700,
    lng: 77.3200,
  });
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualAddress, setManualAddress] = useState('');


  const maxKm = parseInt(selectedDistance, 10) || 5;
  const loadRooms = useCallback(async () => {
    const list = await DataService.getRooms({
      maxDistanceKm: maxKm,
      userLat: userLocation.lat,
      userLng: userLocation.lng,
    });
    setRooms(list);
  }, [maxKm, userLocation.lat, userLocation.lng]);

  useFocusEffect(
    useCallback(() => {
      loadRooms();
    }, [loadRooms])
  );

  const handleUseCurrentLocation = async () => {
    try {
      setLocLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        Alert.alert(
          'Location Permission Denied',
          'No problem! You can enter your area, locality, or address manually below.',
          [
            {
              text: 'Enter Address',
              onPress: () => setTimeout(() => addressInputRef.current?.focus(), 300),
            },
          ]
        );
        return;
      }
      setPermissionDenied(false);
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      let name = 'Current Location';
      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (places && places.length > 0) {
          const p = places[0];
          name = p.subregion || p.district || p.city || p.name || 'Current Location';
        }
      } catch (e) {
        console.log('Reverse geocode error:', e);
      }
      setUserLocation({ name, lat: latitude, lng: longitude });
      setShowLocationModal(false);
    } catch {
      Alert.alert('GPS Unavailable', 'Please enter your address manually.');
      setPermissionDenied(true);
    } finally {
      setLocLoading(false);
    }
  };
  // 2. Save manual address entry
  const handleApplyManualAddress = async () => {
    if (!manualAddress.trim()) {
      Alert.alert('Empty Address', 'Please type an area or address name.');
      return;
    }
    try {
      setLocLoading(true);
      const results = await Location.geocodeAsync(manualAddress.trim());
      if (results && results.length > 0) {
        const first = results[0];
        setUserLocation({
          name: manualAddress.trim(),
          lat: first.latitude,
          lng: first.longitude,
        });
        setManualAddress('');
        setShowLocationModal(false);
      } else {
        // Fallback: If geocoding has no internet/service, use entered name with default city center
        setUserLocation((prev) => ({
          ...prev,
          name: manualAddress.trim(),
        }));
        setManualAddress('');
        setShowLocationModal(false);
      }
    } catch {
      setUserLocation((prev) => ({
        ...prev,
        name: manualAddress.trim(),
      }));
      setManualAddress('');
      setShowLocationModal(false);
    } finally {
      setLocLoading(false);
    }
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
              Near {userLocation.name}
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
      <Modal
        visible={showLocationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowLocationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ width: '100%', alignItems: 'center' }}
          >
            <View style={styles.modalContainer}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set Your Location</Text>
              <TouchableOpacity
                onPress={() => setShowLocationModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>

            {/* Permission Denied Banner */}
            {permissionDenied && (
              <View style={styles.deniedBanner}>
                <Ionicons name="information-circle" size={20} color="#B45309" />
                <Text style={styles.deniedBannerText}>
                  Location permission not granted. Enter your address manually below.
                </Text>
              </View>
            )}

            {/* GPS Option */}
            <TouchableOpacity
              style={styles.gpsButton}
              activeOpacity={0.8}
              onPress={handleUseCurrentLocation}
              disabled={locLoading}
            >
              <View style={styles.gpsIconCircle}>
                <Ionicons name="navigate" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gpsButtonTitle}>Use current location</Text>
                <Text style={styles.gpsButtonSub}>Detect automatically via GPS</Text>
              </View>
              {locLoading && <ActivityIndicator size="small" color="#1E60F4" />}
            </TouchableOpacity>

            {/* Manual Address Input */}
            <Text style={styles.sectionHeading}>Or enter address manually</Text>
            <View style={styles.manualInputRow}>
              <View style={styles.manualInputBox}>
                <Ionicons name="search-outline" size={18} color="#94A3B8" />
                <TextInput
                  ref={addressInputRef}
                  style={styles.manualTextInput}
                  placeholder="e.g. Indiranagar, Connaught Place"
                  placeholderTextColor="#94A3B8"
                  value={manualAddress}
                  onChangeText={setManualAddress}
                  onSubmitEditing={handleApplyManualAddress}
                  returnKeyType="done"
                />
              </View>
              <TouchableOpacity
                style={styles.applyBtn}
                activeOpacity={0.8}
                onPress={handleApplyManualAddress}
              >
                <Text style={styles.applyBtnText}>Set</Text>
              </TouchableOpacity>
            </View>

            {/* Popular Areas */}
            <Text style={styles.sectionHeading}>Popular Sports Areas</Text>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 200 }}>
              {POPULAR_AREAS.map((area) => (
                <TouchableOpacity
                  key={area.name}
                  style={styles.areaRow}
                  activeOpacity={0.7}
                  onPress={() => {
                    setUserLocation(area);
                    setShowLocationModal(false);
                  }}
                >
                  <Ionicons name="location-outline" size={18} color="#64748B" />
                  <Text style={styles.areaRowText}>{area.name}</Text>
                  {userLocation.name === area.name && (
                    <Ionicons name="checkmark-circle" size={18} color="#1E60F4" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  deniedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  deniedBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#B45309',
    fontWeight: '600',
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    marginBottom: 18,
  },
  gpsIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E60F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsButtonTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  gpsButtonSub: {
    fontSize: 12,
    color: '#64748B',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  manualInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
  },
  manualTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  applyBtn: {
    backgroundColor: '#1E60F4',
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  areaRowText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },

});
