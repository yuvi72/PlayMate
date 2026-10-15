import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const displayName = user?.firstName || 'Yuvraj';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* TOP HEADER */}
      <View style={styles.header}>
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={16} color="#1E60F4" />
          <Text style={styles.locationText}>Delhi NCR</Text>
        </View>

        <TouchableOpacity style={styles.notificationButton} activeOpacity={0.7}>
          <Ionicons name="notifications-outline" size={22} color="#0F172A" />
          <View style={styles.notificationBadge} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* GREETING */}
        <Text style={styles.greetingText}>Hi, {displayName}</Text>

        {/* 2 MAIN ACTION CARDS */}
        <View style={styles.actionCardsRow}>
          {/* Create a Room Card */}
          <TouchableOpacity
            style={styles.createCard}
            activeOpacity={0.88}
            onPress={() => router.push('/rooms/create')}
          >

            <View style={styles.createIconCircle}>
              <Ionicons name="add" size={24} color="#1E60F4" />
            </View>
            <Text style={styles.createCardTitle}>Create a{'\n'}room</Text>
            <Text style={styles.createCardSub}>Host a game and pick{'\n'}the venue</Text>
          </TouchableOpacity>

          {/* Find a Room Card */}
          <TouchableOpacity
            style={styles.findCard}
            activeOpacity={0.88}
            onPress={() => router.push('/(tabs)/find')}
          >
            <View style={styles.findIconCircle}>
              <Ionicons name="search" size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.findCardTitle}>Find a room</Text>
            <Text style={styles.findCardSub}>Join a game near you</Text>
          </TouchableOpacity>
        </View>

        {/* SECTION: YOUR GAMES */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Your games</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.seeAllText}>See all</Text>
          </TouchableOpacity>
        </View>

        {/* Game Card 1 */}
        <View style={styles.gameCard}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateDayText}>SAT</Text>
            <Text style={styles.dateNumText}>18</Text>
          </View>

          <View style={styles.gameInfo}>
            <View style={styles.sportTitleRow}>
              <SportIcon sport="football" size={18} />
              <Text style={styles.gameTitle}>Football, 5-a-side</Text>
            </View>
            <Text style={styles.gameLocation}>
              Sector 18 Sports Ground · 6:30 AM
            </Text>
          </View>

          <View style={styles.approvedBadge}>
            <Text style={styles.approvedBadgeText}>Approved</Text>
          </View>
        </View>

        {/* Game Card 2 */}
        <View style={styles.gameCard}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateDayText}>SUN</Text>
            <Text style={styles.dateNumText}>19</Text>
          </View>

          <View style={styles.gameInfo}>
            <View style={styles.sportTitleRow}>
              <SportIcon sport="badminton" size={18} />
              <Text style={styles.gameTitle}>Badminton doubles</Text>
            </View>
            <Text style={styles.gameLocation}>
              Indoor Court, Phase 2 · 7:00 AM
            </Text>
          </View>

          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>Pending</Text>
          </View>
        </View>

        {/* SECTION: OPEN NEAR YOU */}
        <View style={[styles.sectionHeaderRow, { marginTop: 28 }]}>
          <Text style={styles.sectionTitle}>Open near you</Text>
          <View style={styles.distanceFilterPill}>
            <Text style={styles.distanceFilterText}>Within 5 km</Text>
          </View>
        </View>

        {/* Open Game Card */}
        <TouchableOpacity
          style={styles.openGameCard}
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/find')}
        >
          <View style={styles.openGameLeft}>
            <View style={styles.openSportIconBox}>
              <SportIcon sport="cricket" size={24} />
            </View>
            <View>
              <Text style={styles.openGameTitle}>Cricket, 8 a side</Text>
              <Text style={styles.openGameSub}>2.4 km away · Sun 8:00 AM</Text>
            </View>
          </View>

          <View style={styles.spotsBadge}>
            <Text style={styles.spotsBadgeText}>3 spots left</Text>
          </View>
        </TouchableOpacity>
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
    paddingBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  greetingText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  actionCardsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 32,
  },
  createCard: {
    flex: 1,
    backgroundColor: '#1E60F4',
    borderRadius: 24,
    padding: 18,
    minHeight: 180,
    justifyContent: 'space-between',
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  createIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  createCardSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 16,
  },
  findCard: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    borderRadius: 24,
    padding: 18,
    minHeight: 180,
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#DBEAFE',
  },
  findIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E60F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  findCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  findCardSub: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E60F4',
  },
  distanceFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: '#F1F5F9',
  },
  distanceFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  dateBadge: {
    width: 48,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#F0F5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  dateDayText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E60F4',
  },
  dateNumText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  gameInfo: {
    flex: 1,
  },
  sportTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  gameTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  gameLocation: {
    fontSize: 12,
    color: '#64748B',
  },
  approvedBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: '#ECFDF5',
  },
  approvedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  pendingBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: '#F1F5F9',
  },
  pendingBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  openGameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
  },
  openGameLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  openSportIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openGameTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  openGameSub: {
    fontSize: 12,
    color: '#64748B',
  },
  spotsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: '#EFF6FF',
  },
  spotsBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
});
