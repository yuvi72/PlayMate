import { supabase } from './supabase';

export interface City {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface Sport {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  is_active: boolean;
}

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface UserProfile {
  id: string;
  clerk_id: string;
  email: string | null;
  phone_number: string | null;
  full_name: string | null;
  avatar_url: string | null;
  is_age_verified: boolean;
  selected_city_id: string | null;
  onboarding_completed: boolean;
}

export interface UserSportSelection {
  sport_id: string;
  skill_level: SkillLevel;
}

export interface UserSportProfile {
  sport_id: string;
  sport_name: string;
  skill_level: SkillLevel;
}

export interface OnboardingAnswers {
  age_range: '18 to 24' | '25 to 34' | '35 to 44' | '45+';
  play_frequency: 'Once a month' | 'Weekly' | 'Most days';
  preferred_timing: 'Early morning' | 'Evenings' | 'Weekends';
  bio?: string;
}

export interface Room {
  id: string;
  host_id: string;
  host_name: string;
  sport: string;
  sport_name: string;
  title: string;
  venue_name: string;
  date_text: string;
  time_text: string;
  players_needed: number;
  spots_filled: number;
  skill_level: string;
  latitude: number;
  longitude: number;
  status: 'open' | 'full' | 'completed' | 'cancelled';
  created_at: string;
}

export interface CreateRoomInput {
  host_id: string;
  host_name: string;
  sport: string;
  sport_name: string;
  title: string;
  venue_name: string;
  date_text: string;
  time_text: string;
  players_needed: number;
  skill_level: string;
  latitude?: number;
  longitude?: number;
}

export interface RoomMember {
  id: string;
  room_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  skill_level?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  is_host: boolean;
  text: string;
  created_at: string;
}



/**
 * Calculates straight-line distance in km between two geo-coordinates
 * using the Haversine formula.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Generates an RFC4122-compliant version 4 UUID
 */
export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}


/**
 * Data Service Module:
 * Isolates all database operations so components never call Supabase directly.
 */
export const DataService = {
  /**
   * Fetch all active cities
   */
  async getCities(): Promise<City[]> {
    const { data, error } = await supabase
      .from('cities')
      .select('*')
      .eq('is_active', true)
      .order('name');
    if (error) throw error;
    return data || [];
  },

  /**
   * Fetch all active sports
   */
  async getSports(): Promise<Sport[]> {
    const { data, error } = await supabase
      .from('sports')
      .select('*')
      .eq('is_active', true)
      .order('name');
    if (error) throw error;
    return data || [];
  },

  /**
   * Fetch or sync user profile from Clerk ID
   */
  async getProfile(clerkId: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('clerk_id', clerkId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  /**
   * Check if a user has completed the onboarding flow
   */
  async isOnboardingCompleted(
    clerkId: string,
    clerkUser?: {
      unsafeMetadata?: Record<string, unknown>;
      update?: (params: { unsafeMetadata: Record<string, unknown> }) => Promise<unknown>;
    } | null
  ): Promise<boolean> {
    // 1. Fast path: check Clerk metadata if available
    if (clerkUser?.unsafeMetadata?.onboarding_completed === true) {
      return true;
    }

    // 2. Database path: check Supabase users table
    try {
      const profile = await this.getProfile(clerkId);
      if (profile?.onboarding_completed) {
        // Sync metadata back to Clerk cache if possible
        if (clerkUser?.update && !clerkUser.unsafeMetadata?.onboarding_completed) {
          clerkUser
            .update({
              unsafeMetadata: {
                ...(clerkUser.unsafeMetadata || {}),
                onboarding_completed: true,
              },
            })
            .catch(() => {});
        }
        return true;
      }
      return false;
    } catch (err) {
      console.log('[DataService] Error checking onboarding status:', err);
      return false;
    }
  },

  /**
   * Create or update user profile
   */
  async upsertProfile(profile: Partial<UserProfile> & { clerk_id: string }): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('users')
      .upsert(profile, { onConflict: 'clerk_id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * Save user's sports and skill levels
   */
  async saveUserSports(userId: string, sports: UserSportSelection[]): Promise<void> {
    // Delete existing
    await supabase.from('user_sports').delete().eq('user_id', userId);

    if (sports.length > 0) {
      // Map slugs to sports table UUIDs if needed
      const allSports = await this.getSports().catch(() => []);
      const sportMap = new Map(allSports.map((s) => [s.slug.toLowerCase(), s.id]));

      const records = sports
        .map((s) => {
          const resolvedSportId = sportMap.get(s.sport_id.toLowerCase()) || s.sport_id;
          return {
            user_id: userId,
            sport_id: resolvedSportId,
            skill_level: s.skill_level,
          };
        })
        .filter((r) => r.sport_id && r.sport_id.includes('-')); // Ensure valid UUID format

      if (records.length > 0) {
        const { error } = await supabase.from('user_sports').insert(records);
        if (error) throw error;
      }
    }
  },

  /**
   * Save onboarding questionnaire answers
   */
  async saveOnboardingAnswers(userId: string, answers: OnboardingAnswers): Promise<void> {
    const { error } = await supabase.from('user_profile_answers').upsert(
      {
        user_id: userId,
        ...answers,
      },
      { onConflict: 'user_id' }
    );
    if (error) throw error;
  },

  /**
   * Join waitlist for unlisted cities
   */
  async joinWaitlist(email: string, cityName: string): Promise<void> {
    const { error } = await supabase.from('city_waitlist').insert({
      email,
      city_name: cityName,
    });
    if (error) throw error;
  },

  /**
   * Create a new room hosted by the logged-in user in Supabase
   */
  async createRoom(input: CreateRoomInput): Promise<Room> {
    const safeLat =
      typeof input.latitude === 'number' && !Number.isNaN(input.latitude)
        ? input.latitude
        : 28.5700;
    const safeLng =
      typeof input.longitude === 'number' && !Number.isNaN(input.longitude)
        ? input.longitude
        : 77.3200;

    const payload = {
      host_id: input.host_id,
      host_name: input.host_name,
      sport: input.sport,
      sport_name: input.sport_name,
      title: input.title,
      venue_name: input.venue_name,
      date_text: input.date_text,
      time_text: input.time_text,
      players_needed: input.players_needed,
      spots_filled: 1, // The host is the first player!
      skill_level: input.skill_level,
      latitude: safeLat,
      longitude: safeLng,
      status: 'open',
    };

    const { data, error } = await supabase
      .from('rooms')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error creating room in Supabase:', error);
      throw error;
    }
    return data as Room;
  },

  /**
   * Get all rooms from Supabase, with distance calculation and optional sport filter
   */
  async getRooms(filters?: {
    sport?: string;
    maxDistanceKm?: number;
    userLat?: number;
    userLng?: number;
  }): Promise<(Room & { distanceKm?: number })[]> {
    let query = supabase
      .from('rooms')
      .select('*')
      .neq('status', 'cancelled')
      .order('created_at', { ascending: false });

    if (filters?.sport && filters.sport.toLowerCase() !== 'all') {
      query = query.ilike('sport', filters.sport.toLowerCase());
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching rooms from Supabase:', error);
      throw error;
    }

    const rooms: Room[] = (data || []) as Room[];
    const userLat = filters?.userLat ?? 28.5700;
    const userLng = filters?.userLng ?? 77.3200;

    const withDistance = rooms.map((r) => ({
      ...r,
      distanceKm: calculateDistanceKm(userLat, userLng, r.latitude, r.longitude),
    }));

    if (filters?.maxDistanceKm) {
      return withDistance
        .filter((r) => r.distanceKm <= filters.maxDistanceKm!)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return withDistance.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  },

  /**
   * Get a single room by its ID from Supabase
   */
  async getRoomById(id: string): Promise<Room | null> {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching room by id from Supabase:', error);
      throw error;
    }
    return data as Room | null;
  },

  /**
   * Get games for the current user (hosted, approved, or pending) from Supabase
   */
  async getUserGames(userId?: string): Promise<(Room & { userRole?: 'host' | 'approved' | 'pending' })[]> {
    if (!userId) return [];

    // 1. Rooms hosted by this user
    const { data: hostedRooms, error: hostErr } = await supabase
      .from('rooms')
      .select('*')
      .or(`host_id.eq.${userId},host_id.eq.me`)
      .neq('status', 'cancelled')
      .order('created_at', { ascending: false });

    if (hostErr) {
      console.error('Error fetching hosted games:', hostErr);
    }

    // 2. Memberships
    const { data: memberRows, error: memberErr } = await supabase
      .from('room_members')
      .select('room_id, status')
      .eq('user_id', userId)
      .in('status', ['approved', 'pending']);

    if (memberErr) {
      console.error('Error fetching member games:', memberErr);
    }

    const hosted: (Room & { userRole?: 'host' | 'approved' | 'pending' })[] = (hostedRooms || []).map((r) => ({
      ...r,
      userRole: 'host' as const,
    }));

    let joined: (Room & { userRole?: 'host' | 'approved' | 'pending' })[] = [];
    if (memberRows && memberRows.length > 0) {
      const roomIds = memberRows.map((m) => m.room_id);
      const { data: joinedRooms, error: joinedErr } = await supabase
        .from('rooms')
        .select('*')
        .in('id', roomIds)
        .neq('status', 'cancelled');

      if (!joinedErr && joinedRooms) {
        const memberStatusMap = new Map(memberRows.map((m) => [m.room_id, m.status]));
        joined = joinedRooms.map((room) => ({
          ...room,
          userRole: (memberStatusMap.get(room.id) as 'approved' | 'pending') || 'pending',
        }));
      }
    }

    return [...hosted, ...joined];
  },

  /**
   * Player sends request to join a room in Supabase
   */
  async requestToJoinRoom(params: {
    room_id: string;
    user_id: string;
    user_name: string;
    user_avatar?: string;
    skill_level?: string;
  }): Promise<RoomMember> {
    // Check if already requested
    const { data: existing } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', params.room_id)
      .eq('user_id', params.user_id)
      .maybeSingle();

    if (existing) return existing as RoomMember;

    const { data, error } = await supabase
      .from('room_members')
      .insert({
        room_id: params.room_id,
        user_id: params.user_id,
        user_name: params.user_name,
        user_avatar: params.user_avatar,
        skill_level: params.skill_level || 'Intermediate',
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Error requesting to join room in Supabase:', error);
      throw error;
    }
    return data as RoomMember;
  },

  /**
   * Get all members and requests for a room from Supabase
   */
  async getRoomMembers(roomId: string): Promise<RoomMember[]> {
    const { data, error } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching room members from Supabase:', error);
      throw error;
    }
    return (data || []) as RoomMember[];
  },

  /**
   * Get current user's membership status for a room from Supabase
   */
  async getUserMembership(roomId: string, userId: string): Promise<'host' | 'approved' | 'pending' | 'rejected' | 'none'> {
    const { data: room } = await supabase
      .from('rooms')
      .select('host_id')
      .eq('id', roomId)
      .maybeSingle();

    if (room && (room.host_id === userId || (userId === 'me' && room.host_id === 'me'))) {
      return 'host';
    }

    const { data: member } = await supabase
      .from('room_members')
      .select('status')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!member) return 'none';
    return member.status as 'approved' | 'pending' | 'rejected';
  },

  /**
   * Host approves or declines a join request in Supabase
   */
  async respondToRequest(memberId: string, action: 'approved' | 'rejected'): Promise<RoomMember | null> {
    const { data: member, error: memberErr } = await supabase
      .from('room_members')
      .update({ status: action })
      .eq('id', memberId)
      .select()
      .single();

    if (memberErr || !member) {
      console.error('Error updating member request in Supabase:', memberErr);
      return null;
    }

    if (action === 'approved') {
      const { data: room } = await supabase
        .from('rooms')
        .select('spots_filled, players_needed')
        .eq('id', member.room_id)
        .single();

      if (room) {
        const spotsFilled = Math.min((room.spots_filled || 1) + 1, room.players_needed);
        const status = spotsFilled >= room.players_needed ? 'full' : 'open';
        await supabase
          .from('rooms')
          .update({ spots_filled: spotsFilled, status })
          .eq('id', member.room_id);
      }
    }

    return member as RoomMember;
  },

  /**
   * Host cancels a match in Supabase
   */
  async cancelRoom(roomId: string): Promise<boolean> {
    const { error } = await supabase
      .from('rooms')
      .update({ status: 'cancelled' })
      .eq('id', roomId);

    if (error) {
      console.error('Error cancelling room in Supabase:', error);
      return false;
    }
    return true;
  },

  /**
   * Confirmed or pending player leaves a match in Supabase
   */
  async leaveRoom(roomId: string, userId: string): Promise<boolean> {
    const { data: member } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .maybeSingle();

    if (!member) return false;

    const { error } = await supabase
      .from('room_members')
      .delete()
      .eq('id', member.id);

    if (error) {
      console.error('Error leaving room in Supabase:', error);
      return false;
    }

    if (member.status === 'approved') {
      const { data: room } = await supabase
        .from('rooms')
        .select('spots_filled')
        .eq('id', roomId)
        .single();

      if (room) {
        const spotsFilled = Math.max((room.spots_filled || 1) - 1, 1);
        await supabase
          .from('rooms')
          .update({ spots_filled: spotsFilled, status: 'open' })
          .eq('id', roomId);
      }
    }

    return true;
  },

  /**
   * Send a chat message in a room in Supabase
   */
  async sendMessage(params: {
    room_id: string;
    user_id: string;
    user_name: string;
    user_avatar?: string;
    is_host: boolean;
    text: string;
  }): Promise<ChatMessage> {
    const { data, error } = await supabase
      .from('room_messages')
      .insert({
        room_id: params.room_id,
        user_id: params.user_id,
        user_name: params.user_name,
        user_avatar: params.user_avatar,
        is_host: params.is_host,
        text: params.text.trim(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error sending message in Supabase:', error);
      throw error;
    }
    return data as ChatMessage;
  },

  /**
   * Get all messages for a room from Supabase
   */
  async getRoomMessages(roomId: string): Promise<ChatMessage[]> {
    const { data, error } = await supabase
      .from('room_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching room messages from Supabase:', error);
      return [];
    }
    return (data || []) as ChatMessage[];
  },

  /**
   * Get latest message preview for a room from Supabase
   */
  async getLatestMessage(roomId: string): Promise<ChatMessage | null> {
    const { data, error } = await supabase
      .from('room_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching latest message from Supabase:', error);
      return null;
    }
    return data as ChatMessage | null;
  },

  /**
   * Subscribe to real-time messages in a room
   */
  subscribeToRoomMessages(roomId: string, onNewMessage: (msg: ChatMessage) => void) {
    const channelName = `room_messages_${roomId}_${Math.random().toString(36).substring(7)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'room_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new) {
            onNewMessage(payload.new as ChatMessage);
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.error(`[Realtime] Subscription error on ${channelName}:`, err);
        } else {
          console.log(`[Realtime] Subscribed to ${channelName}: ${status}`);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Subscribe to real-time member changes (requests, approvals, leaving)
   */
  subscribeToRoomMembers(roomId: string, onMemberChange: (member: RoomMember) => void) {
    const channelName = `room_members_${roomId}_${Math.random().toString(36).substring(7)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_members',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new) {
            onMemberChange(payload.new as RoomMember);
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.error(`[Realtime] Member subscription error on ${channelName}:`, err);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Subscribe to real-time room updates (spots filled, status change)
   */
  subscribeToRoom(roomId: string, onRoomChange: (room: Room) => void) {
    const channelName = `room_${roomId}_${Math.random().toString(36).substring(7)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new) {
            onRoomChange(payload.new as Room);
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.error(`[Realtime] Room subscription error on ${channelName}:`, err);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Get user match activity statistics (live calculation from user games)
   */
  async getUserStats(userId?: string): Promise<{ hosted: number; joined: number; total: number }> {
    if (!userId) return { hosted: 0, joined: 0, total: 0 };
    const games = await this.getUserGames(userId);
    const hosted = games.filter((g) => g.userRole === 'host').length;
    const joined = games.filter((g) => g.userRole === 'approved').length;
    return { hosted, joined, total: hosted + joined };
  },

  /**
   * Get user sports and skill levels
   */
  async getUserSports(userId?: string): Promise<UserSportProfile[]> {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('user_sports')
        .select('sport_id, skill_level, sports(id, name, slug)')
        .eq('user_id', userId);
      if (!error && data && data.length > 0) {
        return (data as any[]).map((item) => {
          const sportRel = Array.isArray(item.sports) ? item.sports[0] : item.sports;
          return {
            sport_id: item.sport_id,
            sport_name: sportRel?.name || item.sport_id,
            skill_level: (item.skill_level as SkillLevel) || 'Intermediate',
          };
        });
      }
    } catch (e) {
      console.log('Error fetching user sports from supabase:', e);
    }
    // Default sports for active user if not yet synced in DB
    return [
      { sport_id: 'football', sport_name: 'Football', skill_level: 'Intermediate' },
      { sport_id: 'cricket', sport_name: 'Cricket', skill_level: 'Beginner' },
    ];
  },
};
