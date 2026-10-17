import { useLocation } from '@/context/location-context';
import {
  LocationSearchService,
  LocationSuggestion,
  POPULAR_SPORTS_VENUES,
} from '@/services/location-search.service';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface SelectedLocation {
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
  isVenue?: boolean;
}

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: SelectedLocation) => void;
  title?: string;
  placeholder?: string;
  showCurrentLocationOption?: boolean;
  allowCustomEntry?: boolean;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  visible,
  onClose,
  onSelect,
  title = 'Select Venue / Location',
  placeholder = 'Search sports complex, ground, or address...',
  showCurrentLocationOption = true,
  allowCustomEntry = true,
}) => {
  const insets = useSafeAreaInsets();
  const { location: userGpsLocation, requestLocation } = useLocation();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSuggestion[]>(POPULAR_SPORTS_VENUES);
  const [isLoading, setIsLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    let isMounted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (visible) {
      timer = setTimeout(async () => {
        setQuery('');
        inputRef.current?.focus();
        try {
          const initial = await LocationSearchService.searchPlaces(
            '',
            userGpsLocation.latitude,
            userGpsLocation.longitude
          );
          if (isMounted) {
            setResults(initial);
          }
        } catch (err) {
          console.log('[LocationPicker] Error loading initial venues:', err);
        }
      }, 50);
    } else {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    }

    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
    };
  }, [visible, userGpsLocation.latitude, userGpsLocation.longitude]);

  const resetToDefaultVenues = useCallback(async () => {
    setIsLoading(true);
    try {
      const initial = await LocationSearchService.searchPlaces(
        '',
        userGpsLocation.latitude,
        userGpsLocation.longitude
      );
      setResults(initial);
    } catch (err) {
      console.log('[LocationPicker] Error loading initial venues:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userGpsLocation.latitude, userGpsLocation.longitude]);

  // Handle debounced search when user types
  const handleQueryChange = (text: string) => {
    setQuery(text);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!text.trim()) {
      resetToDefaultVenues();
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const found = await LocationSearchService.searchPlaces(
          text,
          userGpsLocation.latitude,
          userGpsLocation.longitude
        );
        setResults(found);
      } catch (err) {
        console.log('[LocationPicker] Search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 280);
  };

  const handleSelectSuggestion = (item: LocationSuggestion) => {
    onSelect({
      title: item.title,
      subtitle: item.subtitle,
      latitude: item.latitude,
      longitude: item.longitude,
      isVenue: item.isVenue,
    });
    onClose();
  };

  const handleUseCurrentLocation = async () => {
    setGpsLoading(true);
    try {
      let activeLoc = userGpsLocation;
      if (!userGpsLocation.hasPermission) {
        const fresh = await requestLocation();
        if (fresh) activeLoc = fresh;
      }
      onSelect({
        title: activeLoc.name || activeLoc.city || 'Current Location',
        subtitle: activeLoc.city || 'Detected via GPS',
        latitude: activeLoc.latitude,
        longitude: activeLoc.longitude,
        isVenue: false,
      });
      onClose();
    } catch (err) {
      console.log('[LocationPicker] Use GPS error:', err);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleUseCustomQuery = () => {
    if (!query.trim()) return;
    const topResult = results[0];
    onSelect({
      title: query.trim(),
      subtitle: 'Custom Venue',
      latitude: topResult?.latitude ?? userGpsLocation.latitude,
      longitude: topResult?.longitude ?? userGpsLocation.longitude,
      isVenue: true,
    });
    onClose();
  };

  const hasCustomQuery =
    allowCustomEntry &&
    query.trim().length > 1 &&
    !results.some((r) => r.title.toLowerCase() === query.trim().toLowerCase());

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          {/* Top Grab Handle */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={22} color="#0F172A" />
            </TouchableOpacity>
          </View>

          {/* Uber-style Search Input Bar */}
          <View style={styles.searchBarContainer}>
            <Ionicons name="search" size={20} color="#1E60F4" style={styles.searchIcon} />
            <TextInput
              ref={inputRef}
              style={styles.searchInput}
              placeholder={placeholder}
              placeholderTextColor="#94A3B8"
              value={query}
              onChangeText={handleQueryChange}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {isLoading && (
              <ActivityIndicator size="small" color="#1E60F4" style={styles.loaderIcon} />
            )}
            {!isLoading && query.length > 0 && (
              <TouchableOpacity
                onPress={() => handleQueryChange('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Results List */}
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View>
                {/* 1. Use Current Location Row */}
                {showCurrentLocationOption && !query && (
                  <TouchableOpacity
                    style={styles.gpsRow}
                    activeOpacity={0.7}
                    onPress={handleUseCurrentLocation}
                    disabled={gpsLoading}
                  >
                    <View style={styles.gpsIconCircle}>
                      {gpsLoading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Ionicons name="navigate" size={16} color="#FFFFFF" />
                      )}
                    </View>
                    <View style={styles.gpsTextContainer}>
                      <Text style={styles.gpsTitle}>Use current location</Text>
                      <Text style={styles.gpsSubtitle} numberOfLines={1}>
                        {userGpsLocation.name || userGpsLocation.city || 'Detect automatically'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                )}

                {/* 2. Custom Venue Entry Option */}
                {hasCustomQuery && (
                  <TouchableOpacity
                    style={styles.customQueryRow}
                    activeOpacity={0.7}
                    onPress={handleUseCustomQuery}
                  >
                    <View style={styles.customIconCircle}>
                      <Ionicons name="add-circle" size={18} color="#1E60F4" />
                    </View>
                    <View style={styles.itemTextContainer}>
                      <Text style={styles.customQueryTitle} numberOfLines={1}>
                        {`Use "${query.trim()}"`}
                      </Text>
                      <Text style={styles.itemSubtitle}>Custom venue name</Text>
                    </View>
                    <View style={styles.customBadge}>
                      <Text style={styles.customBadgeText}>Select</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Section Title */}
                <Text style={styles.sectionHeading}>
                  {query.trim() ? 'SEARCH RESULTS' : 'POPULAR SPORTS VENUES'}
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.itemRow}
                activeOpacity={0.7}
                onPress={() => handleSelectSuggestion(item)}
              >
                <View
                  style={[
                    styles.itemIconCircle,
                    item.isVenue ? styles.venueIconBg : styles.locationIconBg,
                  ]}
                >
                  <Ionicons
                    name={item.isVenue ? 'trophy' : 'location'}
                    size={18}
                    color={item.isVenue ? '#1E60F4' : '#64748B'}
                  />
                </View>

                <View style={styles.itemTextContainer}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemSubtitle} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>

                {item.distanceKm !== undefined && (
                  <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>
                      {item.distanceKm < 1
                        ? `${Math.round(item.distanceKm * 1000)} m`
                        : `${item.distanceKm} km`}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              !isLoading ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="search-outline" size={40} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>No matching locations found</Text>
                  {query.trim().length > 0 && (
                    <TouchableOpacity
                      style={styles.fallbackButton}
                      activeOpacity={0.8}
                      onPress={handleUseCustomQuery}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <Text style={styles.fallbackButtonText}>
                        {`Use "${query.trim()}" as venue`}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : null
            }
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    minHeight: '65%',
    paddingTop: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    paddingVertical: 0,
  },
  loaderIcon: {
    marginLeft: 8,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  gpsIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E60F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  gpsTextContainer: {
    flex: 1,
  },
  gpsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E60F4',
  },
  gpsSubtitle: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 2,
  },
  customQueryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  customIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  customQueryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  customBadge: {
    backgroundColor: '#1E60F4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  customBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  venueIconBg: {
    backgroundColor: '#EFF6FF',
  },
  locationIconBg: {
    backgroundColor: '#F1F5F9',
  },
  itemTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  distanceBadge: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
  },
  emptyTitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 10,
    marginBottom: 16,
  },
  fallbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E60F4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  fallbackButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
