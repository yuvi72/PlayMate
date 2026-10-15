import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';

const DISTANCES = ['5 km', '10 km', '15 km', '20 km', '30 km'];

const MOCK_ROOMS = [
  {
    id: '1',
    sport: 'football',
    sportName: 'Football',
    title: 'Football, 5-a-side',
    time: 'Sat 6:30 AM',
    level: 'Intermediate',
    distance: '1.8 km away',
    spotsLeft: 4,
  },
  {
    id: '2',
    sport: 'badminton',
    sportName: 'Badminton',
    title: 'Badminton doubles',
    time: 'Sun 7:00 AM',
    level: 'Advanced',
    distance: '3.1 km away',
    spotsLeft: 2,
  },
  {
    id: '3',
    sport: 'cricket',
    sportName: 'Cricket',
    title: 'Cricket, 8 a side',
    time: 'Sun 8:00 AM',
    level: 'Beginner',
    distance: '4.6 km away',
    spotsLeft: 3,
  },
];

export default function FindRoomsScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDistance, setSelectedDistance] = useState('5 km');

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
        <View style={styles.locationBar}>
          <View style={styles.locationLeft}>
            <Ionicons name="location-outline" size={18} color="#1E60F4" />
            <Text style={styles.locationText}>Near Sector 18, Noida</Text>
          </View>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>
        </View>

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
          <Text style={styles.resultsCount}>3 rooms within {selectedDistance}</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.sortText}>Nearest first</Text>
          </TouchableOpacity>
        </View>

        {/* ROOM CARDS */}
        <View style={styles.roomsList}>
          {MOCK_ROOMS.map((room) => (
            <TouchableOpacity key={room.id} style={styles.roomCard} activeOpacity={0.88}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.sportBadge}>
                  <SportIcon sport={room.sport} size={16} />
                  <Text style={styles.sportBadgeText}>{room.sportName}</Text>
                </View>
                <Text style={styles.distanceText}>{room.distance}</Text>
              </View>

              {/* Card Title */}
              <Text style={styles.roomTitle}>{room.title}</Text>

              {/* Card Footer */}
              <View style={styles.cardFooter}>
                <Text style={styles.timeLevelText}>
                  {room.time} · {room.level}
                </Text>
                <View style={styles.spotsBadge}>
                  <Text style={styles.spotsBadgeText}>{room.spotsLeft} spots left</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* HELPER FOOTER TEXT */}
        <Text style={styles.helperFooterText}>
          Want more games? Try a wider distance.
        </Text>
      </ScrollView>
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
