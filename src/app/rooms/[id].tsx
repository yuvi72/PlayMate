import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SportIcon } from '@/components/ui/sport-icon';
import { DataService, Room, RoomMember } from '@/services/data.service';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function RoomDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useUser();

    const [room, setRoom] = useState<Room | null>(null);
    const [members, setMembers] = useState<RoomMember[]>([]);
    const [membershipStatus, setMembershipStatus] = useState<'host' | 'approved' | 'pending' | 'rejected' | 'none'>('none');
    const [loading, setLoading] = useState(true);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isMounted = true;
        const fetchRoomData = async () => {
            if (!id) return;
            try {
                const found = await DataService.getRoomById(id);
                if (!isMounted) return;
                setRoom(found);

                const roomMembers = await DataService.getRoomMembers(id);
                if (!isMounted) return;
                setMembers(roomMembers);

                if (user?.id) {
                    const status = await DataService.getUserMembership(id, user.id);
                    if (!isMounted) return;
                    setMembershipStatus(status);
                }
            } catch (err) {
                console.log('Error loading room:', err);
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchRoomData();

        return () => {
            isMounted = false;
        };
    }, [id, user?.id, refreshKey]);

    // Realtime room and members socket subscriptions
    useEffect(() => {
        if (!id) return;

        const unsubMembers = DataService.subscribeToRoomMembers(id, () => {
            setRefreshKey((k) => k + 1);
        });

        const unsubRoom = DataService.subscribeToRoom(id, (updatedRoom) => {
            setRoom(updatedRoom);
        });

        return () => {
            unsubMembers();
            unsubRoom();
        };
    }, [id]);

    const isHost = membershipStatus === 'host' || (Boolean(user?.id) && room?.host_id === user?.id);
    const pendingRequests = members.filter((m) => m.status === 'pending');
    const approvedMembers = members.filter((m) => m.status === 'approved');

    // Player taps "Request to join"
    const handleRequestToJoin = async () => {
        if (!room || !user?.id) return;
        try {
            const userName = user.firstName || user.fullName || 'Player';
            await DataService.requestToJoinRoom({
                room_id: room.id,
                user_id: user.id,
                user_name: userName,
                user_avatar: user.imageUrl || undefined,
                skill_level: 'Intermediate',
            });
            setMembershipStatus('pending');
            setShowConfirmModal(true);
            setRefreshKey((k) => k + 1);
        } catch {
            Alert.alert('Error', 'Failed to send join request.');
        }
    };

    // Host approves or declines a request
    const handleHostDecision = async (memberId: string, action: 'approved' | 'rejected') => {
        try {
            await DataService.respondToRequest(memberId, action);
            setRefreshKey((k) => k + 1);
        } catch {
            Alert.alert('Error', 'Failed to process request.');
        }
    };

    // Share match details
    const handleShareMatch = async () => {
        if (!room) return;
        try {
            await Share.share({
                title: room.title,
                message: `Join our ${room.sport_name} match: "${room.title}" at ${room.venue_name} on ${room.date_text} at ${room.time_text}! Need ${room.players_needed} players. Join via PlayMate.`,
            });
        } catch (e) {
            console.log('Share error:', e);
        }
    };

    // Host marks match as completed
    const handleCompleteMatch = () => {
        if (!room) return;
        Alert.alert(
            'Complete Match',
            `Mark "${room.title}" as completed? The game will be marked finished and removed from active lists.`,
            [
                { text: 'Keep Active', style: 'cancel' },
                {
                    text: 'Mark Completed',
                    onPress: async () => {
                        try {
                            await DataService.completeRoom(room.id);
                            setRoom({ ...room, completed: true, status: 'completed' });
                            Alert.alert('Match Completed', 'This match has been marked as completed.');
                        } catch {
                            Alert.alert('Error', 'Failed to mark match as completed.');
                        }
                    },
                },
            ]
        );
    };

    // Host cancels match
    const handleCancelMatch = () => {
        if (!room) return;
        Alert.alert(
            'Cancel Match',
            `Are you sure you want to cancel "${room.title}"? The match will be removed.`,
            [
                { text: 'Keep Match', style: 'cancel' },
                {
                    text: 'Cancel Match',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await DataService.cancelRoom(room.id);
                            Alert.alert('Match Cancelled', 'The match has been successfully removed.');
                            router.replace('/(tabs)');
                        } catch {
                            Alert.alert('Error', 'Failed to cancel match.');
                        }
                    },
                },
            ]
        );
    };

    // Confirmed or pending player leaves match
    const handleLeaveMatch = () => {
        if (!room) return;
        const userId = user?.id || 'me';
        const isApproved = membershipStatus === 'approved';
        Alert.alert(
            isApproved ? 'Leave Squad' : 'Withdraw Request',
            isApproved
                ? 'Are you sure you want to leave this match? Your spot will be released.'
                : 'Are you sure you want to withdraw your join request?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: isApproved ? 'Leave Squad' : 'Withdraw',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await DataService.leaveRoom(room.id, userId);
                            setMembershipStatus('none');
                            setRefreshKey((k) => k + 1);
                        } catch {
                            Alert.alert('Error', 'Failed to leave squad.');
                        }
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
                <ActivityIndicator size="large" color="#1E60F4" />
            </View>
        );
    }

    if (!room) {
        return (
            <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
                <Text style={styles.errorText}>Game not found.</Text>
                <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.back()}>
                    <Text style={styles.backHomeBtnText}>Go back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const spotsRemaining = Math.max(0, room.players_needed - room.spots_filled);


    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* TOP HEADER */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.iconCircle}
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                >
                    <Ionicons name="chevron-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Game Details</Text>
                <TouchableOpacity
                    style={styles.iconCircle}
                    activeOpacity={0.7}
                    onPress={handleShareMatch}
                >
                    <Ionicons name="share-outline" size={22} color="#0F172A" />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* SPORT TAG & STATUS */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                    <View style={styles.sportBadge}>
                        <SportIcon sport={room.sport} size={18} />
                        <Text style={styles.sportBadgeText}>{room.sport_name}</Text>
                    </View>
                    {room.completed && (
                        <View style={styles.completedBadge}>
                            <Ionicons name="checkmark-done-circle" size={15} color="#059669" />
                            <Text style={styles.completedBadgeText}>Match Completed</Text>
                        </View>
                    )}
                </View>
                {/* ROOM TITLE */}
                <Text style={styles.roomTitle}>{room.title}</Text>
                {/* HOST INFO CARD */}
                <View style={styles.hostCard}>
                    <View style={styles.hostAvatar}>
                        <Text style={styles.hostAvatarText}>
                            {room.host_name.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                    <View style={styles.hostMeta}>
                        <View style={styles.hostNameRow}>
                            <Text style={styles.hostName}>{room.host_name}</Text>
                            <View style={styles.hostBadge}>
                                <Text style={styles.hostBadgeText}>Host</Text>
                            </View>
                        </View>
                        <Text style={styles.hostSub}>Organized this game</Text>
                    </View>
                </View>
                {/* DETAILS GRID */}
                <View style={styles.infoCard}>
                    {/* VENUE */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoIconBox}>
                            <Ionicons name="location-outline" size={20} color="#1E60F4" />
                        </View>
                        <View style={styles.infoTextCol}>
                            <Text style={styles.infoLabel}>VENUE</Text>
                            <Text style={styles.infoValue}>{room.venue_name}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    {/* DATE & TIME */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoIconBox}>
                            <Ionicons name="calendar-outline" size={20} color="#1E60F4" />
                        </View>
                        <View style={styles.infoTextCol}>
                            <Text style={styles.infoLabel}>SCHEDULE</Text>
                            <Text style={styles.infoValue}>
                                {room.date_text} · {room.time_text}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    {/* SKILL LEVEL */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoIconBox}>
                            <Ionicons name="trophy-outline" size={20} color="#1E60F4" />
                        </View>
                        <View style={styles.infoTextCol}>
                            <Text style={styles.infoLabel}>SKILL LEVEL</Text>
                            <Text style={styles.infoValue}>{room.skill_level}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    {/* PLAYERS & SPOTS */}
                    <View style={styles.infoRow}>
                        <View style={styles.infoIconBox}>
                            <Ionicons name="people-outline" size={20} color="#1E60F4" />
                        </View>
                        <View style={styles.infoTextCol}>
                            <Text style={styles.infoLabel}>PLAYERS</Text>
                            <Text style={styles.infoValue}>
                                {room.spots_filled} of {room.players_needed} spots filled ({spotsRemaining} left)
                            </Text>
                        </View>
                    </View>
                </View>

                {/* HOST VIEW: INCOMING JOIN REQUESTS */}
                {isHost && (
                    <View style={styles.requestsSection}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={styles.sectionTitle}>
                                Incoming Requests ({pendingRequests.length})
                            </Text>
                        </View>

                        {pendingRequests.length === 0 ? (
                            <View style={styles.emptyRequestsBox}>
                                <Ionicons name="people-outline" size={24} color="#94A3B8" />
                                <Text style={styles.emptyRequestsText}>No pending requests right now</Text>
                            </View>
                        ) : (
                            pendingRequests.map((req) => (
                                <View key={req.id} style={styles.requestCard}>
                                    <View style={styles.memberAvatar}>
                                        <Text style={styles.memberAvatarText}>
                                            {req.user_name.charAt(0).toUpperCase()}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.memberName}>{req.user_name}</Text>
                                        <Text style={styles.memberSkill}>{req.skill_level || 'Intermediate'}</Text>
                                    </View>

                                    {/* Actions: Decline & Approve */}
                                    <View style={styles.actionButtonsRow}>
                                        <TouchableOpacity
                                            style={styles.declineBtn}
                                            activeOpacity={0.8}
                                            onPress={() => handleHostDecision(req.id, 'rejected')}
                                        >
                                            <Ionicons name="close" size={18} color="#EF4444" />
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.approveBtn}
                                            activeOpacity={0.8}
                                            onPress={() => handleHostDecision(req.id, 'approved')}
                                        >
                                            <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                                            <Text style={styles.approveBtnText}>Approve</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))
                        )}

                        {/* CONFIRMED PLAYERS */}
                        <Text style={[styles.sectionTitle, { marginTop: 24, marginBottom: 12 }]}>
                            Confirmed Players ({approvedMembers.length + 1})
                        </Text>
                        <View style={styles.confirmedList}>
                            {/* Host is always confirmed */}
                            <View style={styles.confirmedChip}>
                                <View style={styles.confirmedAvatar}>
                                    <Text style={styles.confirmedAvatarText}>
                                        {room.host_name.charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                                <Text style={styles.confirmedName}>{room.host_name} (Host)</Text>
                            </View>

                            {approvedMembers.map((member) => (
                                <View key={member.id} style={styles.confirmedChip}>
                                    <View style={[styles.confirmedAvatar, { backgroundColor: '#10B981' }]}>
                                        <Text style={styles.confirmedAvatarText}>
                                            {member.user_name.charAt(0).toUpperCase()}
                                        </Text>
                                    </View>
                                    <Text style={styles.confirmedName}>{member.user_name}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* HOST ACTIONS: COMPLETE & CANCEL MATCH */}
                {isHost && !room.completed && (
                    <TouchableOpacity
                        style={styles.completeMatchButton}
                        activeOpacity={0.7}
                        onPress={handleCompleteMatch}
                    >
                        <Ionicons name="checkmark-done-circle-outline" size={18} color="#059669" />
                        <Text style={styles.completeMatchText}>Mark Match as Completed</Text>
                    </TouchableOpacity>
                )}

                {isHost && (
                    <TouchableOpacity
                        style={styles.cancelMatchButton}
                        activeOpacity={0.7}
                        onPress={handleCancelMatch}
                    >
                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        <Text style={styles.cancelMatchText}>Cancel this Match</Text>
                    </TouchableOpacity>
                )}

                {/* PLAYER ACTIONS: LEAVE MATCH */}
                {!isHost && membershipStatus === 'approved' && (
                    <TouchableOpacity
                        style={styles.leaveMatchButton}
                        activeOpacity={0.7}
                        onPress={handleLeaveMatch}
                    >
                        <Ionicons name="exit-outline" size={18} color="#EF4444" />
                        <Text style={styles.leaveMatchText}>Leave Squad</Text>
                    </TouchableOpacity>
                )}

            </ScrollView>

            {/* BOTTOM ACTION BAR */}
            <View
                style={[
                    styles.bottomBar,
                    { paddingBottom: Math.max(insets.bottom + 8, 16) },
                ]}
            >
                {room.completed ? (
                    membershipStatus === 'host' || membershipStatus === 'approved' ? (
                        <View style={styles.actionRow}>
                            <View style={[styles.hostingBanner, styles.completedBanner, { flex: 1 }]}>
                                <Ionicons name="checkmark-circle" size={18} color="#059669" />
                                <Text style={[styles.hostingBannerText, { color: '#047857' }]}>Match Ended</Text>
                            </View>
                            <TouchableOpacity
                                style={[styles.chatBtn, { flex: 1.4 }]}
                                activeOpacity={0.85}
                                onPress={() => router.push(`/rooms/chat?id=${room.id}`)}
                            >
                                <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
                                <Text style={styles.chatBtnText}>Team Chat</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={[styles.joinButton, styles.completedButton]}>
                            <Ionicons name="checkmark-circle-outline" size={20} color="#64748B" />
                            <Text style={styles.completedButtonText}>Match Completed</Text>
                        </View>
                    )
                ) : isHost ? (
                    <View style={styles.actionRow}>
                        <View style={[styles.hostingBanner, { flex: 1 }]}>
                            <Ionicons name="shield-checkmark" size={18} color="#1E60F4" />
                            <Text style={styles.hostingBannerText}>Host</Text>
                        </View>
                        <TouchableOpacity
                            style={[styles.chatBtn, { flex: 1.4 }]}
                            activeOpacity={0.85}
                            onPress={() => router.push(`/rooms/chat?id=${room.id}`)}
                        >
                            <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
                            <Text style={styles.chatBtnText}>Team Chat</Text>
                        </TouchableOpacity>
                    </View>
                ) : membershipStatus === 'approved' ? (
                    <View style={styles.actionRow}>
                        <View style={[styles.hostingBanner, styles.confirmedBanner, { flex: 1 }]}>
                            <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                            <Text style={[styles.hostingBannerText, { color: '#047857' }]}>Confirmed</Text>
                        </View>
                        <TouchableOpacity
                            style={[styles.chatBtn, { flex: 1.4 }]}
                            activeOpacity={0.85}
                            onPress={() => router.push(`/rooms/chat?id=${room.id}`)}
                        >
                            <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
                            <Text style={styles.chatBtnText}>Team Chat</Text>
                        </TouchableOpacity>
                    </View>
                ) : membershipStatus === 'pending' ? (
                    <View style={styles.actionRow}>
                        <View style={[styles.hostingBanner, { flex: 1, backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                            <Ionicons name="time" size={20} color="#B45309" />
                            <Text style={[styles.hostingBannerText, { color: '#B45309' }]}>Request Pending ⏳</Text>
                        </View>
                        <TouchableOpacity
                            style={styles.withdrawBtn}
                            activeOpacity={0.8}
                            onPress={handleLeaveMatch}
                        >
                            <Text style={styles.withdrawBtnText}>Withdraw</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.joinButton}
                        activeOpacity={0.85}
                        onPress={handleRequestToJoin}
                    >
                        <Text style={styles.joinButtonText}>Request to join</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* SCREEN 9: REQUEST SENT CONFIRMATION MODAL */}
            <Modal
                visible={showConfirmModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowConfirmModal(false)}
            >
                <View style={styles.confirmOverlay}>
                    <View style={styles.confirmCard}>
                        <View style={styles.confirmIconCircle}>
                            <Ionicons name="checkmark-done" size={32} color="#FFFFFF" />
                        </View>

                        <Text style={styles.confirmTitle}>Request Sent! 🎉</Text>
                        <Text style={styles.confirmSub}>
                            Your request to play in <Text style={{ fontWeight: '700' }}>{room.title}</Text> has been sent to {room.host_name}.
                        </Text>
                        <Text style={styles.confirmHint}>
                            You will be notified as soon as your spot is approved.
                        </Text>

                        <TouchableOpacity
                            style={styles.confirmBtn}
                            activeOpacity={0.85}
                            onPress={() => {
                                setShowConfirmModal(false);
                                router.replace('/(tabs)');
                            }}
                        >
                            <Text style={styles.confirmBtnText}>View in Your Games</Text>
                        </TouchableOpacity>
                    </View>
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
    loadingContainer: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    errorText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 16,
    },
    backHomeBtn: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: '#1E60F4',
        borderRadius: 9999,
    },
    backHomeBtnText: {
        color: '#FFFFFF',
        fontWeight: '700',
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
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 32,
    },
    sportBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 8,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 9999,
        backgroundColor: '#EFF6FF',
        marginBottom: 14,
    },
    sportBadgeText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E60F4',
    },
    roomTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 20,
    },
    hostCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: '#F8FAFC',
        borderRadius: 18,
        padding: 16,
        marginBottom: 24,
    },
    hostAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#1E60F4',
        alignItems: 'center',
        justifyContent: 'center',
    },
    hostAvatarText: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '800',
    },
    hostMeta: {
        flex: 1,
    },
    hostNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 2,
    },
    hostName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
    },
    hostBadge: {
        backgroundColor: '#DBEAFE',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    hostBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#1E60F4',
    },
    hostSub: {
        fontSize: 13,
        color: '#64748B',
    },
    infoCard: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        borderRadius: 20,
        padding: 18,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 8,
    },
    infoIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoTextCol: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#94A3B8',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
    },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginVertical: 6,
    },
    bottomBar: {
        paddingHorizontal: 24,
        paddingVertical: 14,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    hostingBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderRadius: 9999,
        backgroundColor: '#EFF6FF',
        borderWidth: 1.5,
        borderColor: '#BFDBFE',
    },
    hostingBannerText: {
        color: '#1E60F4',
        fontSize: 15,
        fontWeight: '700',
    },
    joinButton: {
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
    joinButtonDisabled: {
        backgroundColor: '#10B981',
        shadowOpacity: 0,
    },
    joinButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
    requestsSection: {
        marginTop: 28,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0F172A',
    },
    emptyRequestsBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    emptyRequestsText: {
        fontSize: 13,
        color: '#64748B',
    },
    requestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
    },
    memberAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    memberAvatarText: {
        color: '#1E60F4',
        fontSize: 16,
        fontWeight: '800',
    },
    memberName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
    },
    memberSkill: {
        fontSize: 12,
        color: '#64748B',
    },
    actionButtonsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    declineBtn: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: '#FEF2F2',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    approveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#10B981',
        paddingHorizontal: 12,
        height: 38,
        borderRadius: 12,
    },
    approveBtnText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 13,
    },
    confirmedList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    confirmedChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F8FAFC',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 9999,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    confirmedAvatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#1E60F4',
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmedAvatarText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
    },
    confirmedName: {
        fontSize: 13,
        fontWeight: '600',
        color: '#0F172A',
    },
    confirmOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    confirmCard: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 26,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 6,
    },
    confirmIconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#1E60F4',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    confirmTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 8,
    },
    confirmSub: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 6,
    },
    confirmHint: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center',
        marginBottom: 24,
    },
    confirmBtn: {
        backgroundColor: '#1E60F4',
        width: '100%',
        height: 52,
        borderRadius: 9999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmBtnText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 16,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    confirmedBanner: {
        backgroundColor: '#ECFDF5',
        borderColor: '#A7F3D0',
    },
    chatBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 52,
        borderRadius: 9999,
        backgroundColor: '#1E60F4',
        shadowColor: '#1E60F4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 3,
    },
    chatBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
    cancelMatchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 20,
        marginBottom: 10,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#FEE2E2',
        backgroundColor: '#FEF2F2',
    },
    cancelMatchText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#EF4444',
    },
    leaveMatchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 20,
        marginBottom: 10,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#FEE2E2',
        backgroundColor: '#FEF2F2',
    },
    leaveMatchText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#EF4444',
    },
    withdrawBtn: {
        paddingHorizontal: 16,
        height: 52,
        borderRadius: 9999,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#FCA5A5',
        backgroundColor: '#FEF2F2',
    },
    withdrawBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#DC2626',
    },
    completedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#ECFDF5',
        borderWidth: 1,
        borderColor: '#A7F3D0',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 9999,
    },
    completedBadgeText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#059669',
    },
    completeMatchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 20,
        marginBottom: 6,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#A7F3D0',
        backgroundColor: '#ECFDF5',
    },
    completeMatchText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#059669',
    },
    completedBanner: {
        backgroundColor: '#ECFDF5',
        borderColor: '#A7F3D0',
    },
    completedButton: {
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    completedButtonText: {
        color: '#64748B',
        fontSize: 15,
        fontWeight: '700',
    },
});
