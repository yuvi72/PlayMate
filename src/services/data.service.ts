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

export interface OnboardingAnswers {
  age_range: '18 to 24' | '25 to 34' | '35 to 44' | '45+';
  play_frequency: 'Once a month' | 'Weekly' | 'Most days';
  preferred_timing: 'Early morning' | 'Evenings' | 'Weekends';
  bio?: string;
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
      const records = sports.map((s) => ({
        user_id: userId,
        sport_id: s.sport_id,
        skill_level: s.skill_level,
      }));
      const { error } = await supabase.from('user_sports').insert(records);
      if (error) throw error;
    }
  },

  /**
   * Save onboarding questionnaire answers
   */
  async saveOnboardingAnswers(userId: string, answers: OnboardingAnswers): Promise<void> {
    const { error } = await supabase.from('user_profile_answers').upsert({
      user_id: userId,
      ...answers,
    });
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
};
