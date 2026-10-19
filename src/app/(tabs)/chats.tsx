import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';
import { ChatMessage, DataService, Room } from '@/services/data.service';

interface ChatItemData {
  room: Room & { userRole?: 'host' | 'approved' | 'pending' };
  latestMessage: ChatMessage | null;
}

export default function ChatsTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUser();

  const [chats, setChats] = useState<ChatItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadChats = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    try {
      const userGames = await DataService.getUserGames(user.id);
      const confirmedGames = userGames.filter(
        (g) =>
          !g.completed &&
          g.status !== 'completed' &&
          (g.userRole === 'host' || g.userRole === 'approved')
      );

      const items: ChatItemData[] = await Promise.all(
        confirmedGames.map(async (room) => {
          const latest = await DataService.getLatestMessage(room.id);
          return { room, latestMessage: latest };
        })
      );

      // Sort by newest activity (latest message or room creation)
      items.sort((a, b) => {
        const timeA = a.latestMessage
          ? new Date(a.latestMessage.created_at).getTime()
          : new Date(a.room.created_at).getTime();
        const timeB = b.latestMessage
          ? new Date(b.latestMessage.created_at).getTime()
          : new Date(b.room.created_at).getTime();
        return timeB - timeA;
      });

      setChats(items);
    } catch (err) {
      console.log('Error loading chats:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadChats();
    }, [loadChats])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadChats();
  };

  const formatChatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const isToday = date.toDateString() === now.toDateString();
      if (isToday) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const renderChatItem = ({ item }: { item: ChatItemData }) => {
    const isHost = item.room.userRole === 'host';
    const latest = item.latestMessage;

    let previewText = 'No messages yet. Say hi to the squad!';
    if (latest) {
      const sender =
        latest.user_id === user?.id
          ? 'You'
          : latest.is_host
          ? `${latest.user_name} (Host)`
          : latest.user_name;
      previewText = `${sender}: ${latest.text}`;
    }

    const timeDisplay = formatChatTime(
      latest?.created_at || item.room.created_at
    );

    return (
      <TouchableOpacity
        style={styles.chatItem}
        activeOpacity={0.7}
        onPress={() =>
          router.push({
            pathname: '/rooms/chat',
            params: { id: item.room.id },
          })
        }
      >
        <View style={styles.avatarBox}>
          <SportIcon sport={item.room.sport} size={24} />
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.chatTitleRow}>
            <View style={styles.titleWithBadge}>
              <Text style={styles.chatRoomName} numberOfLines={1}>
                {item.room.title || item.room.sport_name}
              </Text>
              <View
                style={[
                  styles.roleBadge,
                  isHost ? styles.hostBadge : styles.memberBadge,
                ]}
              >
                <Text
                  style={[
                    styles.roleBadgeText,
                    isHost ? styles.hostBadgeText : styles.memberBadgeText,
                  ]}
                >
                  {isHost ? 'Host' : 'Confirmed'}
                </Text>
              </View>
            </View>
            <Text style={styles.chatTime}>{timeDisplay}</Text>
          </View>

          <View style={styles.bottomRow}>
            <Text
              style={[
                styles.lastMessage,
                !latest && styles.lastMessagePlaceholder,
              ]}
              numberOfLines={1}
            >
              {previewText}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1E60F4" />
        </View>
      ) : chats.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="chatbubbles-outline" size={44} color="#1E60F4" />
          </View>
          <Text style={styles.emptyTitle}>No squad chats yet</Text>
          <Text style={styles.emptyDescription}>
            Chats unlock automatically once you host a match or your join request is accepted by the host.
          </Text>
          <TouchableOpacity
            style={styles.exploreButton}
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/find')}
          >
            <Ionicons name="search" size={18} color="#FFFFFF" />
            <Text style={styles.exploreButtonText}>Find Matches</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(item) => item.room.id}
          renderItem={renderChatItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#1E60F4"
            />
          }
        />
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
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  chatInfo: {
    flex: 1,
  },
  chatTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
    gap: 8,
  },
  chatRoomName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  hostBadge: {
    backgroundColor: '#EFF6FF',
  },
  hostBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E60F4',
  },
  memberBadge: {
    backgroundColor: '#ECFDF5',
  },
  memberBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
  },
  chatTime: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lastMessage: {
    fontSize: 14,
    color: '#475569',
    flex: 1,
    marginRight: 6,
  },
  lastMessagePlaceholder: {
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  emptyIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1E60F4',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
  },
  exploreButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

