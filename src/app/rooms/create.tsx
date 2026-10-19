import { LocationPickerModal, SelectedLocation } from '@/components/ui/location-picker-modal';
import { SportIcon } from '@/components/ui/sport-icon';
import { useLocation } from '@/context/location-context';
import { DataService } from '@/services/data.service';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


interface SportOption {
  id: string;
  name: string;
  icon: string;
  defaultPlayers: number;
  defaultTitle: string;
}

const SPORTS: SportOption[] = [
  { id: 'football', name: 'Football', icon: 'football', defaultPlayers: 10, defaultTitle: 'Football, 5-a-side' },
  { id: 'cricket', name: 'Cricket', icon: 'cricket', defaultPlayers: 16, defaultTitle: 'Cricket, 8 a side' },
  { id: 'badminton', name: 'Badminton', icon: 'badminton', defaultPlayers: 4, defaultTitle: 'Badminton doubles' },
  { id: 'tennis', name: 'Tennis', icon: 'tennis', defaultPlayers: 4, defaultTitle: 'Tennis doubles' },
  { id: 'basketball', name: 'Basketball', icon: 'basketball', defaultPlayers: 10, defaultTitle: 'Basketball, 5v5' },
  { id: 'table-tennis', name: 'Table tennis', icon: 'table-tennis', defaultPlayers: 4, defaultTitle: 'Table tennis doubles' },
];

const SKILL_LEVELS = ['All levels', 'Beginner', 'Intermediate', 'Advanced'] as const;



export default function CreateRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { location } = useLocation();

  const [selectedSport, setSelectedSport] = useState('football');
  const [roomTitle, setRoomTitle] = useState('Football, 5-a-side');
  const defaultVenue = location.name
    ? `${location.name} Sports Ground`
    : 'Sector 18 Sports Ground, Noida';
  const [customVenue, setCustomVenue] = useState<string | null>(null);
  const venue = customVenue ?? defaultVenue;
  const [venueSubtitle, setVenueSubtitle] = useState<string | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [roomCoordinates, setRoomCoordinates] = useState<{
    latitude: number;
    longitude: number;
  }>({
    latitude: location.latitude,
    longitude: location.longitude,
  });

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d;
  });
  const [selectedTime, setSelectedTime] = useState<Date>(() => {
    const t = new Date();
    t.setHours(7, 0, 0, 0);
    return t;
  });

  const [dateText, setDateText] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDate(d);
  });
  const [timeText, setTimeText] = useState(() => {
    const t = new Date();
    t.setHours(7, 0, 0, 0);
    return formatTime(t);
  });
  const [showIosDatePicker, setShowIosDatePicker] = useState(false);
  const [showIosTimePicker, setShowIosTimePicker] = useState(false);

  const showDatePicker = () => {
    if (Platform.OS === 'android') {
      try {
        DateTimePickerAndroid.open({
          value: selectedDate,
          mode: 'date',
          display: 'calendar',
          minimumDate: new Date(),
          onValueChange: (_event, newDate) => {
            if (newDate) {
              setSelectedDate(newDate);
              setDateText(formatDate(newDate));
            }
          },
          onError: (err) => {
            console.error('[DateTimePickerAndroid Date Error]:', err);
          },
        });
      } catch (err) {
        console.error('[showDatePicker Error]:', err);
      }
    } else {
      setShowIosDatePicker(true);
    }
  };

  const showTimePicker = () => {
    if (Platform.OS === 'android') {
      try {
        DateTimePickerAndroid.open({
          value: selectedTime,
          mode: 'time',
          display: 'clock',
          is24Hour: false,
          onValueChange: (_event, newTime) => {
            if (newTime) {
              setSelectedTime(newTime);
              setTimeText(formatTime(newTime));
            }
          },
          onError: (err) => {
            console.error('[DateTimePickerAndroid Time Error]:', err);
          },
        });
      } catch (err) {
        console.error('[showTimePicker Error]:', err);
      }
    } else {
      setShowIosTimePicker(true);
    }
  };

  const [playersNeeded, setPlayersNeeded] = useState(10);
  const [selectedSkill, setSelectedSkill] = useState<(typeof SKILL_LEVELS)[number]>('Intermediate');
  const [loading, setLoading] = useState(false);

  const handleVenueSelect = (selected: SelectedLocation) => {
    setCustomVenue(selected.title);
    setVenueSubtitle(selected.subtitle || null);
    setRoomCoordinates({
      latitude: selected.latitude,
      longitude: selected.longitude,
    });
  };

  const handleIncrement = () => {
    setPlayersNeeded((prev) => Math.min(prev + 1, 50));
  };

  const handleDecrement = () => {
    setPlayersNeeded((prev) => Math.max(prev - 1, 2));
  };

  const handleCreateRoom = async () => {
    if (!roomTitle.trim()) {
      Alert.alert('Required Field', 'Please enter a room title.');
      return;
    }
    if (!venue.trim()) {
      Alert.alert('Required Field', 'Please specify a venue.');
      return;
    }

    setLoading(true);
    try {
      const sportObj = SPORTS.find((s) => s.id === selectedSport);
      const hostName = user?.firstName || user?.fullName || 'Host';
      const hostId = user?.id || 'me';
      const safeLat =
        typeof roomCoordinates.latitude === 'number' && !Number.isNaN(roomCoordinates.latitude)
          ? roomCoordinates.latitude
          : location.latitude || 28.5700;
      const safeLng =
        typeof roomCoordinates.longitude === 'number' && !Number.isNaN(roomCoordinates.longitude)
          ? roomCoordinates.longitude
          : location.longitude || 77.3200;

      const newRoom = await DataService.createRoom({
        host_id: hostId,
        host_name: hostName,
        sport: selectedSport,
        sport_name: sportObj?.name || 'Sports',
        title: roomTitle.trim(),
        venue_name: venue.trim(),
        date_text: dateText.trim(),
        time_text: timeText.trim(),
        players_needed: playersNeeded,
        skill_level: selectedSkill,
        latitude: safeLat,
        longitude: safeLng,
      });
      Alert.alert('Room Created 🎉', `"${newRoom.title}" has been hosted successfully!`, [
        {
          text: 'View in Games',
          onPress: () => router.replace('/(tabs)'),
        },
      ]);
    } catch (err: any) {
      console.error('[CreateRoom Error]:', err);
      const message =
        err?.message ||
        err?.error_description ||
        'Failed to create room. Please try again.';
      Alert.alert('Error Creating Room', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create a room</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={Platform.OS === 'ios' ? 20 : 40}
        >
          {/* 1. SPORT PICKER */}
          <Text style={styles.fieldLabel}>Sport</Text>
          <View style={styles.sportsGrid}>
            {SPORTS.map((sport) => {
              const isSelected = selectedSport === sport.id;
              return (
                <TouchableOpacity
                  key={sport.id}
                  style={[styles.sportCard, isSelected && styles.sportCardActive]}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedSport(sport.id);
                    setRoomTitle(sport.defaultTitle);
                    setPlayersNeeded(sport.defaultPlayers);
                  }}
                >
                  <SportIcon sport={sport.icon} size={22} />
                  <Text
                    style={[
                      styles.sportCardName,
                      isSelected && styles.sportCardNameActive,
                    ]}
                  >
                    {sport.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 2. ROOM TITLE */}
          <Text style={[styles.fieldLabel, { marginTop: 24 }]}>Room title</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              value={roomTitle}
              onChangeText={setRoomTitle}
              placeholder="e.g. Football, 5-a-side"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* 3. VENUE */}
          <View style={styles.venueHeaderRow}>
            <Text style={[styles.fieldLabel, { marginTop: 0 }]}>Venue</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowLocationModal(true)}
              style={styles.browseVenuesBtn}
            >
              <Ionicons name="search" size={13} color="#1E60F4" />
              <Text style={styles.browseVenuesText}>Search / Browse</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.inputContainer, styles.venueCardContainer]}
            activeOpacity={0.85}
            onPress={() => setShowLocationModal(true)}
          >
            <View style={styles.venueIconCircle}>
              <Ionicons name="location" size={20} color="#1E60F4" />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.venueCardTitle} numberOfLines={1}>
                {venue}
              </Text>
              <Text style={styles.venueCardSubtitle} numberOfLines={1}>
                {venueSubtitle || (customVenue ? 'Custom venue' : `Venues near ${location.city || location.name || 'your area'}`)}
              </Text>
            </View>
            <View style={styles.venueChangePill}>
              <Text style={styles.venueChangeText}>Change</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.helperText}>
            {venueSubtitle
              ? `📍 ${venueSubtitle}`
              : `Venues near ${location.city || location.name || 'your area'}.`}
          </Text>

          {/* 4. DATE & TIME (CALENDAR & CLOCK PICKERS) */}
          <View style={styles.rowTwoCols}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Date</Text>
              <TouchableOpacity
                style={styles.pickerTriggerCard}
                activeOpacity={0.75}
                onPress={showDatePicker}
              >
                <View style={styles.pickerIconWrapper}>
                  <Ionicons name="calendar-outline" size={20} color="#1E60F4" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerValueText}>{dateText}</Text>
                  <Text style={styles.pickerSubText}>Select date</Text>
                </View>
                <Ionicons name="chevron-down" size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Time</Text>
              <TouchableOpacity
                style={styles.pickerTriggerCard}
                activeOpacity={0.75}
                onPress={showTimePicker}
              >
                <View style={styles.pickerIconWrapper}>
                  <Ionicons name="time-outline" size={20} color="#1E60F4" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerValueText}>{timeText}</Text>
                  <Text style={styles.pickerSubText}>Select time</Text>
                </View>
                <Ionicons name="chevron-down" size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* 5. PLAYERS NEEDED */}
          <Text style={[styles.fieldLabel, { marginTop: 24 }]}>Players needed</Text>
          <View style={styles.stepperContainer}>
            <TouchableOpacity
              style={styles.stepperButton}
              onPress={handleDecrement}
              activeOpacity={0.7}
            >
              <Ionicons name="remove" size={20} color="#1E60F4" />
            </TouchableOpacity>

            <Text style={styles.stepperCount}>
              <Text style={{ fontWeight: '800', fontSize: 22, color: '#0F172A' }}>
                {playersNeeded}{' '}
              </Text>
              players
            </Text>

            <TouchableOpacity
              style={[styles.stepperButton, styles.stepperButtonPlus]}
              onPress={handleIncrement}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.helperText}>
            You can change this later, but not below the players already approved.
          </Text>

          {/* 6. SKILL LEVEL */}
          <Text style={[styles.fieldLabel, { marginTop: 24 }]}>Skill level</Text>
          <View style={styles.pillsRow}>
            {SKILL_LEVELS.map((level) => {
              const isSelected = selectedSkill === level;
              return (
                <TouchableOpacity
                  key={level}
                  style={[styles.pill, isSelected && styles.pillActive]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedSkill(level)}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                    {level}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </KeyboardAwareScrollView>

        {/* BOTTOM CTA BAR */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom + 8, 16) },
          ]}
        >
          <TouchableOpacity
            style={styles.createButton}
            activeOpacity={0.85}
            onPress={handleCreateRoom}
            disabled={loading}
          >
            <Text style={styles.createButtonText}>
              {loading ? 'Creating...' : 'Create room'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <LocationPickerModal
        visible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelect={handleVenueSelect}
        title="Select Game Venue"
        placeholder="Search sports ground, turf, or address..."
        showCurrentLocationOption={true}
        allowCustomEntry={true}
      />

      {/* iOS Date Picker Modal */}
      {Platform.OS === 'ios' && showIosDatePicker && (
        <Modal transparent animationType="fade" visible={showIosDatePicker}>
          <View style={styles.iosModalBackdrop}>
            <View style={styles.iosPickerModal}>
              <View style={styles.iosPickerHeader}>
                <Text style={styles.iosPickerTitle}>Select Date</Text>
                <TouchableOpacity onPress={() => setShowIosDatePicker(false)}>
                  <Text style={styles.iosPickerDone}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="inline"
                minimumDate={new Date()}
                onChange={(event, date) => {
                  if (date) {
                    setSelectedDate(date);
                    setDateText(formatDate(date));
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* iOS Time Picker Modal */}
      {Platform.OS === 'ios' && showIosTimePicker && (
        <Modal transparent animationType="fade" visible={showIosTimePicker}>
          <View style={styles.iosModalBackdrop}>
            <View style={styles.iosPickerModal}>
              <View style={styles.iosPickerHeader}>
                <Text style={styles.iosPickerTitle}>Select Time</Text>
                <TouchableOpacity onPress={() => setShowIosTimePicker(false)}>
                  <Text style={styles.iosPickerDone}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedTime}
                mode="time"
                display="spinner"
                is24Hour={false}
                onChange={(event, time) => {
                  if (time) {
                    setSelectedTime(time);
                    setTimeText(formatTime(time));
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  sportCardActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  sportCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  sportCardNameActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputContainer: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  inputContainerActive: {
    borderColor: '#1E60F4',
  },
  textInput: {
    fontSize: 16,
    color: '#0F172A',
  },
  helperText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
    lineHeight: 16,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 24,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  stepperButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonPlus: {
    backgroundColor: '#1E60F4',
  },
  stepperCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  pillActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  pillText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  createButton: {
    backgroundColor: '#1E60F4',
    height: 54,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  venueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 8,
  },
  browseVenuesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  browseVenuesText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
  venueCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderColor: '#1E60F4',
    backgroundColor: '#FAFCFF',
  },
  venueIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  venueCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  venueCardSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  venueChangePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
  },
  venueChangeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
  pickerTriggerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    minHeight: 56,
    gap: 10,
  },
  pickerIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerValueText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  iosModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  iosPickerModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iosPickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  iosPickerDone: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E60F4',
  },
});
