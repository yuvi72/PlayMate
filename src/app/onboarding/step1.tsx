import React, { useMemo, useState } from 'react';
import { useLocation } from '@/context/location-context';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useClerk } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';

interface SportItem {
  id: string;
  name: string;
  slug: string;
  icon: string;
  skillLevel?: 'Beginner' | 'Intermediate' | 'Advanced';
}

const CITIES = ['Delhi NCR', 'Bangalore', 'Mumbai', 'Hyderabad'];

const INITIAL_SPORTS: SportItem[] = [
  { id: 'football', name: 'Football', slug: 'football', icon: 'football', skillLevel: 'Intermediate' },
  { id: 'cricket', name: 'Cricket', slug: 'cricket', icon: 'cricket', skillLevel: 'Beginner' },
  { id: 'badminton', name: 'Badminton', slug: 'badminton', icon: 'badminton', skillLevel: 'Advanced' },
  { id: 'tennis', name: 'Tennis', slug: 'tennis', icon: 'tennis' },
  { id: 'basketball', name: 'Basketball', slug: 'basketball', icon: 'basketball' },
  { id: 'table-tennis', name: 'Table tennis', slug: 'table-tennis', icon: 'table-tennis' },
];

export default function OnboardingStep1Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signOut } = useClerk();
  const { location } = useLocation();

  const detectedCity = useMemo(() => {
    if (!location.city) return 'Delhi NCR';
    const cityLower = location.city.toLowerCase();
    const match = CITIES.find(
      (c) =>
        c.toLowerCase() === cityLower ||
        (c === 'Delhi NCR' &&
          ['delhi', 'noida', 'gurgaon', 'gurugram', 'faridabad', 'ghaziabad'].some((k) =>
            cityLower.includes(k)
          )) ||
        (c === 'Bangalore' && cityLower.includes('bengaluru'))
    );
    return match || 'Delhi NCR';
  }, [location.city]);

  const [customCity, setCustomCity] = useState<string | null>(null);
  const selectedCity = customCity ?? detectedCity;
  const setSelectedCity = (city: string) => setCustomCity(city);

  const [sports, setSports] = useState<SportItem[]>(INITIAL_SPORTS);
  const [selectedSportIds, setSelectedSportIds] = useState<string[]>([
    'football',
    'cricket',
    'badminton',
  ]);

  // Skill level picker state
  const [activeSportForSkill, setActiveSportForSkill] = useState<SportItem | null>(null);

  const toggleSport = (sport: SportItem) => {
    if (selectedSportIds.includes(sport.id)) {
      // If already selected, clicking it again opens skill level picker or toggles
      setActiveSportForSkill(sport);
    } else {
      // Select sport with default 'Beginner' or previous
      setSelectedSportIds([...selectedSportIds, sport.id]);
      setSports(
        sports.map((s) =>
          s.id === sport.id ? { ...s, skillLevel: s.skillLevel || 'Intermediate' } : s
        )
      );
    }
  };

  const removeSport = (sportId: string) => {
    setSelectedSportIds(selectedSportIds.filter((id) => id !== sportId));
    setActiveSportForSkill(null);
  };

  const setSkillLevel = (level: 'Beginner' | 'Intermediate' | 'Advanced') => {
    if (!activeSportForSkill) return;
    setSports(
      sports.map((s) =>
        s.id === activeSportForSkill.id ? { ...s, skillLevel: level } : s
      )
    );
    setActiveSportForSkill(null);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      Alert.alert(
        'Exit Setup?',
        'Do you want to sign out and complete your profile later?',
        [
          { text: 'Keep Going', style: 'cancel' },
          {
            text: 'Sign Out',
            style: 'destructive',
            onPress: async () => {
              await signOut();
              router.replace('/(auth)/welcome');
            },
          },
        ]
      );
    }
  };

  const handleNext = () => {
    console.log('[OnboardingStep1] handleNext pressed! selectedCity:', selectedCity, 'sports:', selectedSportIds);
    // Navigate to step 2 with state passed via params
    const selectedSportsData = sports
      .filter((s) => selectedSportIds.includes(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        skillLevel: s.skillLevel || 'Intermediate',
      }));

    router.push({
      pathname: '/onboarding/step2',
      params: {
        city: selectedCity,
        sports: JSON.stringify(selectedSportsData),
      },
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />


      {/* HEADER: BACK ARROW + PROGRESS BAR + STEP INDICATOR */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color="#0F172A" />
        </TouchableOpacity>

        {/* 2-Step Progress Bar */}
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: '50%' }]} />
        </View>

        <Text style={styles.stepIndicatorText}>1 of 2</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* TITLES */}
        <Text style={styles.pageTitle}>Where and what do you play?</Text>
        <Text style={styles.pageSubtitle}>We use this to show games that fit you.</Text>

        {/* SECTION 1: YOUR CITY */}
        <Text style={styles.sectionHeader}>YOUR CITY</Text>
        <View style={styles.cityRow}>
          {CITIES.map((city) => {
            const isSelected = selectedCity === city;
            return (
              <TouchableOpacity
                key={city}
                style={[styles.cityPill, isSelected && styles.cityPillActive]}
                activeOpacity={0.8}
                onPress={() => setSelectedCity(city)}
              >
                <Text
                  style={[
                    styles.cityPillText,
                    isSelected && styles.cityPillTextActive,
                  ]}
                >
                  {city}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* SECTION 2: FAVOURITE SPORTS */}
        <Text style={[styles.sectionHeader, { marginTop: 28 }]}>FAVOURITE SPORTS</Text>
        <View style={styles.sportsGrid}>
          {sports.map((sport) => {
            const isSelected = selectedSportIds.includes(sport.id);
            return (
              <TouchableOpacity
                key={sport.id}
                style={[styles.sportCard, isSelected && styles.sportCardActive]}
                activeOpacity={0.8}
                onPress={() => toggleSport(sport)}
              >
                <View style={styles.sportCardHeader}>
                  <SportIcon sport={sport.icon} size={28} />
                </View>
                <Text style={styles.sportCardName}>{sport.name}</Text>
                {isSelected && sport.skillLevel ? (
                  <Text style={styles.sportCardSkill}>{sport.skillLevel}</Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* BOTTOM CTA BAR */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom + 8, 16) },
        ]}
      >
        <TouchableOpacity
          style={styles.nextButton}
          activeOpacity={0.85}
          onPress={handleNext}
        >
          <Text style={styles.nextButtonText}>Next</Text>
        </TouchableOpacity>
        <Text style={styles.selectionCountText}>
          {selectedSportIds.length} sports selected. Tap to add or change skill level.
        </Text>
      </View>


      {/* SKILL LEVEL MODAL */}
      <Modal
        visible={!!activeSportForSkill}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setActiveSportForSkill(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.skillModalContent}>
            <Text style={styles.skillModalTitle}>
              Select Skill Level for {activeSportForSkill?.name}
            </Text>
            {(['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.skillOption,
                  activeSportForSkill?.skillLevel === level && styles.skillOptionActive,
                ]}
                onPress={() => setSkillLevel(level)}
              >
                <Text
                  style={[
                    styles.skillOptionText,
                    activeSportForSkill?.skillLevel === level && styles.skillOptionTextActive,
                  ]}
                >
                  {level}
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.removeSportButton}
              onPress={() => activeSportForSkill && removeSport(activeSportForSkill.id)}
            >
              <Text style={styles.removeSportText}>Deselect Sport</Text>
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
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#64748B',
    marginBottom: 14,
  },
  cityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cityPill: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  cityPillActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  cityPillText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  cityPillTextActive: {
    color: '#FFFFFF',
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  sportCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    padding: 16,
    minHeight: 105,
    justifyContent: 'center',
  },
  sportCardActive: {
    borderColor: '#1E60F4',
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
  },
  sportCardHeader: {
    marginBottom: 8,
  },
  sportCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  sportCardSkill: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E60F4',
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  nextButton: {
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
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  selectionCountText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  skillModalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
  },
  skillModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
    textAlign: 'center',
  },
  skillOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    alignItems: 'center',
  },
  skillOptionActive: {
    borderColor: '#1E60F4',
    backgroundColor: '#EFF6FF',
  },
  skillOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  skillOptionTextActive: {
    color: '#1E60F4',
    fontWeight: '700',
  },
  removeSportButton: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  removeSportText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
});
