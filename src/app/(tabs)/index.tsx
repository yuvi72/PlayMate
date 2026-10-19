import { SportIcon } from '@/components/ui/sport-icon';
import { DataService, Room } from '@/services/data.service';
import { useUser } from '@clerk/expo';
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

import { useLocation } from '@/context/location-context';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { location, requestLocation } = useLocation();
  const displayName = user?.firstName || 'Player';

  const [myGames, setMyGames] = useState<(Room & { userRole?: 'host' | 'approved' | 'pending' })[]>([]);
  const [openRooms, setOpenRooms] = useState<(Room & { distanceKm?: number })[]>([]);

  // Automatically re-fetches whenever you return to the Home tab or location changes!
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      async function loadData() {
        try {
          const [games, rooms] = await Promise.all([
            DataService.getUserGames(user?.id).catch((err) => {
              console.warn('[HomeDashboard] getUserGames error:', err);
              return [];
            }),
            DataService.getRooms({
              maxDistanceKm: 15,
              userLat: location.latitude,
              userLng: location.longitude,
            }).catch((err) => {
              console.warn('[HomeDashboard] getRooms error:', err);
              return [];
            }),
          ]);
          if (isMounted) {
            setMyGames(games.filter((g) => !g.completed && g.status !== 'completed'));
            setOpenRooms(
              rooms.filter(
                (r) =>
                  !r.completed &&
                  r.status !== 'completed' &&
                  r.host_id !== user?.id &&
                  r.host_id !== 'me'
              )
            );
          }
        } catch (err) {
          console.warn('[HomeDashboard] loadData error:', err);
        }
      }
      loadData();
      return () => {
        isMounted = false;
      };
    }, [user, location.latitude, location.longitude])
  );


  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.locationRow}
          activeOpacity={0.7}
          onPress={() => requestLocation()}
        >
          <Ionicons name="location-outline" size={16} color="#1E60F4" />
          <Text style={styles.locationText} numberOfLines={1}>
            {location.city || location.name || 'Delhi NCR'}
          </Text>
        </TouchableOpacity>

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
          {myGames.length > 0 && (
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.seeAllText}>See all ({myGames.length})</Text>
            </TouchableOpacity>
          )}
        </View>

        {myGames.length === 0 ? (
          <TouchableOpacity
            style={styles.emptyGameCard}
            activeOpacity={0.8}
            onPress={() => router.push('/rooms/create')}
          >
            <Ionicons name="calendar-outline" size={24} color="#1E60F4" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.emptyTitle}>No games hosted yet</Text>
              <Text style={styles.emptySub}>Tap to create and host your first match!</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>
        ) : (
          myGames.map((game) => (
            <TouchableOpacity
              key={game.id}
              style={styles.gameCard}
              activeOpacity={0.85}
              onPress={() => router.push(`/rooms/${game.id}`)}
            >
              <View style={styles.dateBadge}>
                <Text style={styles.dateDayText}>GAME</Text>
                <Text style={styles.dateNumText}>{game.spots_filled}</Text>
              </View>

              <View style={styles.gameInfo}>
                <View style={styles.sportTitleRow}>
                  <SportIcon sport={game.sport} size={18} />
                  <Text style={styles.gameTitle}>{game.title}</Text>
                </View>
                <Text style={styles.gameLocation} numberOfLines={1}>
                  {game.venue_name} · {game.time_text}
                </Text>
              </View>

              {game.userRole === 'host' ? (
                <View style={styles.hostBadge}>
                  <Text style={styles.hostBadgeText}>Host</Text>
                </View>
              ) : game.userRole === 'approved' ? (
                <View style={styles.approvedBadge}>
                  <Text style={styles.approvedBadgeText}>Approved</Text>
                </View>
              ) : (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>Pending</Text>
                </View>
              )}

            </TouchableOpacity>
          ))
        )}



        {/* SECTION: OPEN NEAR YOU */}
        <View style={[styles.sectionHeaderRow, { marginTop: 28 }]}>
          <Text style={styles.sectionTitle}>Open near you</Text>
          <TouchableOpacity
            style={styles.distanceFilterPill}
            onPress={() => router.push('/(tabs)/find')}
          >
            <Text style={styles.distanceFilterText}>View all</Text>
          </TouchableOpacity>
        </View>

        {openRooms.length === 0 ? (
          <View style={styles.emptyGameCard}>
            <Ionicons name="compass-outline" size={24} color="#1E60F4" style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyTitle}>No open games right now</Text>
              <Text style={styles.emptySub}>Host a match or check back later!</Text>
            </View>
          </View>
        ) : (
          openRooms.slice(0, 3).map((room) => {
            const spotsRemaining = Math.max(0, room.players_needed - room.spots_filled);
            return (
              <TouchableOpacity
                key={room.id}
                style={styles.openGameCard}
                activeOpacity={0.85}
                onPress={() => router.push(`/rooms/${room.id}`)}
              >
                <View style={styles.openGameLeft}>
                  <View style={styles.openSportIconBox}>
                    <SportIcon sport={room.sport} size={24} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.openGameTitle}>{room.title}</Text>
                    <Text style={styles.openGameSub}>
                      {room.distanceKm !== undefined ? `${room.distanceKm.toFixed(1)} km away · ` : ''}
                      {room.date_text} {room.time_text}
                    </Text>
                  </View>
                </View>

                <View style={styles.spotsBadge}>
                  <Text style={styles.spotsBadgeText}>{spotsRemaining} spots left</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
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
  emptyGameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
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
  hostBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: '#EFF6FF',
  },
  hostBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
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
    backgroundColor: '#FFFBEB',
  },
  pendingBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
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
