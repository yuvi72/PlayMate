import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser, useClerk } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';
import {
  DataService,
  Room,
  UserSportProfile,
} from '@/services/data.service';

export default function ProfileTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { signOut } = useClerk();

  const [stats, setStats] = useState({ hosted: 0, joined: 0, total: 0 });
  const [sports, setSports] = useState<UserSportProfile[]>([]);
  const [userGames, setUserGames] = useState<(Room & { userRole?: 'host' | 'approved' | 'pending' })[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfileData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const [userStats, userSports, games] = await Promise.all([
        DataService.getUserStats(user.id),
        DataService.getUserSports(user.id),
        DataService.getUserGames(user.id),
      ]);

      setStats(userStats);
      setSports(userSports);
      setUserGames(games.filter((g) => !g.completed && g.status !== 'completed'));
    } catch (err) {
      console.log('Error loading profile data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of PlayMate?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              router.replace('/(auth)/welcome');
            } catch (e) {
              console.log('Sign out error:', e);
              router.replace('/(auth)/welcome');
            }
          },
        },
      ]
    );
  };

  const getSkillBadgeColors = (level: string) => {
    switch (level.toLowerCase()) {
      case 'beginner':
        return { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' };
      case 'advanced':
        return { bg: '#FDF4FF', text: '#9333EA', border: '#F5D0FE' };
      case 'intermediate':
      default:
        return { bg: '#EFF6FF', text: '#1E60F4', border: '#BFDBFE' };
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1E60F4" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* User Card */}
          <View style={styles.userCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitial}>
                {user?.firstName?.[0] || user?.fullName?.[0] || 'P'}
              </Text>
            </View>
            <Text style={styles.userName}>
              {user?.fullName || user?.firstName || 'Player'}
            </Text>
            <Text style={styles.userEmail}>
              {user?.primaryEmailAddress?.emailAddress || 'player@playmate.app'}
            </Text>
            <View style={styles.cityBadge}>
              <Ionicons name="location-sharp" size={14} color="#1E60F4" />
              <Text style={styles.cityBadgeText}>Delhi NCR</Text>
            </View>
          </View>

          {/* Player Match Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.hosted}</Text>
              <Text style={styles.statLabel}>Hosted</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.joined}</Text>
              <Text style={styles.statLabel}>Joined</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>100%</Text>
              <Text style={styles.statLabel}>Reliability</Text>
            </View>
          </View>

          {/* My Sports & Skill Level */}
          <View style={styles.sectionWrapper}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>My Sports</Text>
              <TouchableOpacity
                onPress={() => router.push('/onboarding/step1')}
                style={styles.editLink}
              >
                <Text style={styles.editLinkText}>Edit</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sportsGrid}>
              {sports.map((sport) => {
                const badgeStyle = getSkillBadgeColors(sport.skill_level);
                return (
                  <View key={sport.sport_id} style={styles.sportBadgeCard}>
                    <View style={styles.sportIconWrap}>
                      <SportIcon sport={sport.sport_id} size={22} />
                    </View>
                    <View style={styles.sportCardInfo}>
                      <Text style={styles.sportName}>{sport.sport_name}</Text>
                      <View
                        style={[
                          styles.skillLevelPill,
                          {
                            backgroundColor: badgeStyle.bg,
                            borderColor: badgeStyle.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.skillLevelText,
                            { color: badgeStyle.text },
                          ]}
                        >
                          {sport.skill_level}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Active Matches Activity */}
          <View style={styles.sectionWrapper}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                Active Matches ({userGames.length})
              </Text>
            </View>

            {userGames.length === 0 ? (
              <View style={styles.noGamesBox}>
                <Text style={styles.noGamesText}>
                  No active matches yet. Join or host your first game!
                </Text>
              </View>
            ) : (
              <View style={styles.gamesList}>
                {userGames.map((game) => (
                  <TouchableOpacity
                    key={game.id}
                    style={styles.gameCardRow}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/rooms/${game.id}`)}
                  >
                    <View style={styles.gameIconBox}>
                      <SportIcon sport={game.sport} size={20} />
                    </View>
                    <View style={styles.gameInfo}>
                      <Text style={styles.gameTitle} numberOfLines={1}>
                        {game.title}
                      </Text>
                      <Text style={styles.gameVenue} numberOfLines={1}>
                        {game.venue_name} · {game.time_text}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.gameRoleBadge,
                        game.userRole === 'host'
                          ? styles.hostRoleBadge
                          : styles.memberRoleBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.gameRoleText,
                          game.userRole === 'host'
                            ? styles.hostRoleText
                            : styles.memberRoleText,
                        ]}
                      >
                        {game.userRole === 'host' ? 'Host' : 'Confirmed'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Settings & Options */}
          <View style={styles.menuSection}>
            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => router.push('/onboarding/step1')}
            >
              <Ionicons name="football-outline" size={20} color="#0F172A" />
              <Text style={styles.optionText}>Edit Favourite Sports</Text>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => router.push('/onboarding/step2')}
            >
              <Ionicons name="person-outline" size={20} color="#0F172A" />
              <Text style={styles.optionText}>Edit Profile Answers</Text>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#0F172A" />
              <Text style={styles.optionText}>Terms & Privacy Policy</Text>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Sign Out Button */}
          <TouchableOpacity
            style={styles.signOutButton}
            activeOpacity={0.8}
            onPress={handleSignOut}
          >
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </ScrollView>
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
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 48,
  },
  userCard: {
    alignItems: 'center',
    padding: 22,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1E60F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
  },
  cityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  cityBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E60F4',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    marginBottom: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  sectionWrapper: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  editLink: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  editLinkText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E60F4',
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sportBadgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flex: 1,
    minWidth: 140,
    gap: 10,
  },
  sportIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  sportCardInfo: {
    flex: 1,
  },
  sportName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  skillLevelPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  skillLevelText: {
    fontSize: 11,
    fontWeight: '700',
  },
  gamesList: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  gameCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    gap: 12,
  },
  gameIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    flex: 1,
  },
  gameTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  gameVenue: {
    fontSize: 12,
    color: '#64748B',
  },
  gameRoleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gameRoleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  hostRoleBadge: {
    backgroundColor: '#EFF6FF',
  },
  hostRoleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E60F4',
  },
  memberRoleBadge: {
    backgroundColor: '#ECFDF5',
  },
  memberRoleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  noGamesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  noGamesText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
  },
  menuSection: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 24,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
  },
});

