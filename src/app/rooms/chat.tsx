import { SportIcon } from '@/components/ui/sport-icon';
import { ChatMessage, DataService, Room } from '@/services/data.service';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RoomChatScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useUser();

    const [room, setRoom] = useState<Room | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [isAllowed, setIsAllowed] = useState(false);

    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        let isMounted = true;
        const loadChat = async () => {
            if (!id) return;
            try {
                const found = await DataService.getRoomById(id);
                if (!isMounted) return;
                setRoom(found);

                if (user?.id && found) {
                    const status = await DataService.getUserMembership(id, user.id);
                    const allowed = status === 'host' || status === 'approved';
                    if (!isMounted) return;
                    setIsAllowed(allowed);

                    if (allowed) {
                        const msgs = await DataService.getRoomMessages(id);
                        if (!isMounted) return;
                        setMessages(msgs);
                    }
                }
            } catch (err) {
                console.log('Error loading chat:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadChat();

        return () => {
            isMounted = false;
        };
    }, [id, user?.id]);

    // Realtime chat message socket subscription
    useEffect(() => {
        if (!id || !isAllowed) return;

        const unsubscribe = DataService.subscribeToRoomMessages(id, (newMsg) => {
            setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) {
                    return prev;
                }
                return [...prev, newMsg];
            });
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
        });

        return () => {
            unsubscribe();
        };
    }, [id, isAllowed]);

    const handleSendMessage = async () => {
        if (!inputText.trim() || !id || !user?.id || !room) return;
        const textToSend = inputText.trim();
        setInputText('');

        const isHost = room.host_id === user.id;
        const senderName = user.firstName || user.fullName || 'Player';

        try {
            const sent = await DataService.sendMessage({
                room_id: id,
                user_id: user.id,
                user_name: senderName,
                user_avatar: user.imageUrl || undefined,
                is_host: isHost,
                text: textToSend,
            });

            if (sent) {
                setMessages((prev) => {
                    if (prev.some((m) => m.id === sent.id)) return prev;
                    return [...prev, sent];
                });
                setTimeout(() => {
                    flatListRef.current?.scrollToEnd({ animated: true });
                }, 100);
            }
        } catch (err) {
            console.log('Error sending message:', err);
        }
    };

    const formatTime = (isoString: string) => {
        try {
            const date = new Date(isoString);
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    if (loading) {
        return (
            <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
                <ActivityIndicator size="large" color="#1E60F4" />
            </View>
        );
    }

    if (!room) {
        return (
            <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
                <Text style={styles.errorText}>Game not found.</Text>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Text style={styles.backBtnText}>Go back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (!isAllowed) {
        return (
            <View style={[styles.centerContainer, { paddingTop: insets.top, paddingHorizontal: 32 }]}>
                <Ionicons name="lock-closed-outline" size={48} color="#94A3B8" />
                <Text style={styles.lockedTitle}>Team Chat Restricted</Text>
                <Text style={styles.lockedSub}>
                    Only confirmed players and the host can access the squad chat for this match.
                </Text>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Text style={styles.backBtnText}>Return to Game</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* HEADER */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.headerIconBtn}
                    onPress={() => router.back()}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="chevron-back" size={24} color="#0F172A" />
                </TouchableOpacity>

                <View style={styles.headerTitleBox}>
                    <View style={styles.headerTitleRow}>
                        <SportIcon sport={room.sport} size={18} />
                        <Text style={styles.headerTitleText} numberOfLines={1}>
                            {room.title}
                        </Text>
                    </View>
                    <Text style={styles.headerSubText} numberOfLines={1}>
                        {room.venue_name}
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.headerIconBtn}
                    onPress={() => router.push(`/rooms/${room.id}`)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="information-circle-outline" size={24} color="#0F172A" />
                </TouchableOpacity>
            </View>

            {/* CHAT MESSAGES */}
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.messagesList}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    ListEmptyComponent={
                        <View style={styles.emptyBox}>
                            <View style={styles.emptyIconCircle}>
                                <Ionicons name="chatbubbles-outline" size={32} color="#1E60F4" />
                            </View>
                            <Text style={styles.emptyTitle}>Squad Chat is Ready!</Text>
                            <Text style={styles.emptySub}>
                                Coordinate timings, confirm gear, and say hi to your team!
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const isMe = item.user_id === user?.id;
                        return (
                            <View style={[styles.messageRow, isMe ? styles.myRow : styles.otherRow]}>
                                {!isMe && (
                                    <View style={styles.avatar}>
                                        <Text style={styles.avatarText}>
                                            {item.user_name.charAt(0).toUpperCase()}
                                        </Text>
                                    </View>
                                )}
                                <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                                    {!isMe && (
                                        <View style={styles.senderHeader}>
                                            <Text style={styles.senderName}>{item.user_name}</Text>
                                            {item.is_host && (
                                                <View style={styles.hostPill}>
                                                    <Text style={styles.hostPillText}>Host</Text>
                                                </View>
                                            )}
                                        </View>
                                    )}
                                    <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.otherMessageText]}>
                                        {item.text}
                                    </Text>
                                    <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.otherTimeText]}>
                                        {formatTime(item.created_at)}
                                    </Text>
                                </View>
                            </View>
                        );
                    }}
                />

                {/* INPUT BAR */}
                <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Message squad..."
                        placeholderTextColor="#94A3B8"
                        value={inputText}
                        onChangeText={setInputText}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, inputText.trim().length > 0 && styles.sendBtnActive]}
                        onPress={handleSendMessage}
                        disabled={inputText.trim().length === 0}
                        activeOpacity={0.8}
                    >
                        <Ionicons
                            name="send"
                            size={18}
                            color={inputText.trim().length > 0 ? '#FFFFFF' : '#94A3B8'}
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    headerIconBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
    },
    headerTitleBox: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headerTitleText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
    },
    headerSubText: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    messagesList: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 16,
        flexGrow: 1,
    },
    emptyBox: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        marginTop: 60,
    },
    emptyIconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 6,
    },
    emptySub: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 20,
    },
    messageRow: {
        flexDirection: 'row',
        marginBottom: 14,
        alignItems: 'flex-end',
    },
    myRow: {
        justifyContent: 'flex-end',
    },
    otherRow: {
        justifyContent: 'flex-start',
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#3B82F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        marginBottom: 4,
    },
    avatarText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 13,
    },
    bubble: {
        maxWidth: '75%',
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    myBubble: {
        backgroundColor: '#1E60F4',
        borderBottomRightRadius: 4,
    },
    otherBubble: {
        backgroundColor: '#F1F5F9',
        borderBottomLeftRadius: 4,
    },
    senderHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 4,
    },
    senderName: {
        fontSize: 12,
        fontWeight: '700',
        color: '#0F172A',
    },
    hostPill: {
        backgroundColor: '#EFF6FF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    hostPillText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#1E60F4',
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    myMessageText: {
        color: '#FFFFFF',
    },
    otherMessageText: {
        color: '#0F172A',
    },
    timeText: {
        fontSize: 11,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    myTimeText: {
        color: '#BFDBFE',
    },
    otherTimeText: {
        color: '#94A3B8',
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        backgroundColor: '#FFFFFF',
        gap: 10,
    },
    textInput: {
        flex: 1,
        minHeight: 40,
        maxHeight: 100,
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 15,
        color: '#0F172A',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    sendBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtnActive: {
        backgroundColor: '#1E60F4',
    },
    errorText: {
        fontSize: 16,
        color: '#EF4444',
        marginBottom: 12,
    },
    lockedTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#0F172A',
        marginTop: 16,
        marginBottom: 8,
    },
    lockedSub: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    backBtn: {
        backgroundColor: '#1E60F4',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 9999,
    },
    backBtnText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 14,
    },
});
