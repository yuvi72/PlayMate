import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  TextInput,

  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { DataService, UserSportSelection } from '@/services/data.service';
import { useOnboarding } from '@/context/onboarding-context';

const AGE_RANGES = ['18 to 24', '25 to 34', '35 to 44', '45+'] as const;
const FREQUENCIES = ['Once a month', 'Weekly', 'Most days'] as const;
const TIMINGS = ['Early morning', 'Evenings', 'Weekends'] as const;

export default function OnboardingStep2Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const { user } = useUser();
  const { markOnboardingCompleted } = useOnboarding();


  const [selectedAge, setSelectedAge] = useState<(typeof AGE_RANGES)[number]>('25 to 34');
  const [selectedFrequency, setSelectedFrequency] = useState<(typeof FREQUENCIES)[number]>('Weekly');
  const [selectedTiming, setSelectedTiming] = useState<(typeof TIMINGS)[number]>('Early morning');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStartPlaying = async () => {
    setLoading(true);
    try {
      const cityName = (params.city as string) || 'Delhi NCR';
      let selectedSports: { id: string; name: string; skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' }[] = [];
      try {
        if (params.sports) {
          selectedSports = JSON.parse(params.sports as string);
        }
      } catch (e) {
        console.log('Error parsing sports params:', e);
      }

      // If user is authenticated with Clerk, save directly to Supabase via DataService
      if (user?.id) {
        let selectedCityId: string | null = null;
        try {
          const cities = await DataService.getCities();
          const matched = cities.find(
            (c) => c.name.toLowerCase() === cityName.toLowerCase()
          );
          if (matched) selectedCityId = matched.id;
        } catch {
          // ignore error fetching cities
        }

        // 1. Upsert user profile in Supabase with onboarding_completed: true
        const profile = await DataService.upsertProfile({
          clerk_id: user.id,
          email: user.primaryEmailAddress?.emailAddress || null,
          phone_number: user.primaryPhoneNumber?.phoneNumber || null,
          full_name: user.fullName || 'Player',
          avatar_url: user.imageUrl || null,
          is_age_verified: true,
          selected_city_id: selectedCityId,
          onboarding_completed: true,
        });

        // 2. Update Clerk unsafeMetadata immediately so InitialLayout knows onboarding is complete
        if (user.update) {
          try {
            await user.update({
              unsafeMetadata: {
                ...(user.unsafeMetadata || {}),
                onboarding_completed: true,
              },
            });
          } catch (e) {
            console.log('Error updating Clerk user metadata:', e);
          }
        }

        // 3. Save answers
        try {
          await DataService.saveOnboardingAnswers(profile.id, {
            age_range: selectedAge,
            play_frequency: selectedFrequency,
            preferred_timing: selectedTiming,
            bio: bio.trim() || undefined,
          });
        } catch (ansErr) {
          console.log('Warning saving onboarding answers:', ansErr);
        }

        // 4. Save selected sports
        if (selectedSports.length > 0) {
          try {
            const userSports: UserSportSelection[] = selectedSports.map((s) => ({
              sport_id: s.id,
              skill_level: s.skillLevel,
            }));
            await DataService.saveUserSports(profile.id, userSports);
          } catch (sportErr) {
            console.log('Warning saving user sports:', sportErr);
          }
        }

        console.log(`User profile initialized for ${profile.full_name} in ${cityName}`);
      }

      // Mark completed in context so routing guard instantly allows entering tabs
      markOnboardingCompleted();
      router.replace('/(tabs)');
    } catch (err: unknown) {
      console.log('Error saving onboarding data to Supabase:', err);
      markOnboardingCompleted();
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };


  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* HEADER: BACK ARROW + PROGRESS BAR + STEP INDICATOR */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color="#0F172A" />
        </TouchableOpacity>

        {/* 2-Step Progress Bar (100% Fill) */}
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: '100%' }]} />
        </View>

        <Text style={styles.stepIndicatorText}>2 of 2</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={Platform.OS === 'ios' ? 20 : 40}
        >
          {/* TITLES */}
          <Text style={styles.pageTitle}>A bit about you</Text>
          <Text style={styles.pageSubtitle}>Room admins see this when you ask to join.</Text>

          {/* SECTION 1: HOW OLD ARE YOU? */}
          <Text style={styles.sectionHeader}>How old are you?</Text>
          <View style={styles.pillsRow}>
            {AGE_RANGES.map((range) => {
              const isSelected = selectedAge === range;
              return (
                <TouchableOpacity
                  key={range}
                  style={[styles.pill, isSelected && styles.pillActive]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedAge(range)}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                    {range}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* SECTION 2: HOW OFTEN DO YOU PLAY? */}
          <Text style={[styles.sectionHeader, { marginTop: 28 }]}>How often do you play?</Text>
          <View style={styles.pillsRow}>
            {FREQUENCIES.map((freq) => {
              const isSelected = selectedFrequency === freq;
              return (
                <TouchableOpacity
                  key={freq}
                  style={[styles.pill, isSelected && styles.pillActive]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedFrequency(freq)}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                    {freq}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* SECTION 3: WHEN DO YOU USUALLY PLAY? */}
          <Text style={[styles.sectionHeader, { marginTop: 28 }]}>When do you usually play?</Text>
          <View style={styles.pillsRow}>
            {TIMINGS.map((timing) => {
              const isSelected = selectedTiming === timing;
              return (
                <TouchableOpacity
                  key={timing}
                  style={[styles.pill, isSelected && styles.pillActive]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedTiming(timing)}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                    {timing}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* SECTION 4: ONE LINE ABOUT YOU (OPTIONAL) */}
          <Text style={[styles.sectionHeader, { marginTop: 28 }]}>
            One line about you <Text style={styles.optionalText}>(optional)</Text>
          </Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.bioInput}
              placeholder="Left-footed, always on time"
              placeholderTextColor="#94A3B8"
              value={bio}
              onChangeText={setBio}
              maxLength={120}
            />
          </View>
        </KeyboardAwareScrollView>

        {/* BOTTOM CTA BAR */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom + 8, 16) },
          ]}
        >
          <TouchableOpacity
            style={styles.startButton}
            activeOpacity={0.85}
            onPress={handleStartPlaying}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.startButtonText}>Start playing</Text>
            )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  progressBarBackground: {
    flex: 1,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#1E60F4',
    borderRadius: 2,
  },
  stepIndicatorText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  pageTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  pageSubtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 28,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  optionalText: {
    fontWeight: '400',
    color: '#64748B',
    fontSize: 14,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pill: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  pillActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  pillText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  inputContainer: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 18,
    height: 56,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  bioInput: {
    fontSize: 16,
    color: '#0F172A',
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  startButton: {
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
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
