import React, { useEffect } from 'react';
import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { DarkTheme, DefaultTheme, ThemeProvider, Stack, useRouter, useSegments } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme, View, ActivityIndicator } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { LocationProvider } from '@/context/location-context';
import { OnboardingProvider, useOnboarding } from '@/context/onboarding-context';

WebBrowser.maybeCompleteAuthSession();

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '';

if (!publishableKey) {
  console.warn('[Clerk] Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in environment variables.');
}

SplashScreen.preventAutoHideAsync();

function InitialLayout() {
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { isLoaded: isUserLoaded } = useUser();
  const segments = useSegments();
  const router = useRouter();

  const { onboardingCompleted, isChecking } = useOnboarding();

  // Route guarding based on authentication and onboarding status
  useEffect(() => {
    if (!isAuthLoaded || !isUserLoaded) return;

    const currentSegment = segments[0];
    const isAtRoot = !currentSegment;
    const inAuthGroup = currentSegment === '(auth)';
    const inOnboardingGroup = currentSegment === 'onboarding';

    // 1. Unauthenticated users must be in (auth)
    if (!isSignedIn) {
      if (!inAuthGroup) {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    // 2. While checking onboarding status for an authenticated user, wait
    if (onboardingCompleted === null || isChecking) {
      return;
    }

    // 3. Authenticated user who has NOT completed onboarding
    if (!onboardingCompleted) {
      if (!inOnboardingGroup) {
        router.replace('/onboarding/step1');
      }
      return;
    }

    // 4. Authenticated user who HAS completed onboarding
    if (onboardingCompleted) {
      if (inAuthGroup || inOnboardingGroup || isAtRoot) {
        router.replace('/(tabs)');
      }
    }
  }, [
    isSignedIn,
    isAuthLoaded,
    isUserLoaded,
    onboardingCompleted,
    isChecking,
    segments,
    router,
  ]);

  if (
    !isAuthLoaded ||
    !isUserLoaded ||
    (isSignedIn && (onboardingCompleted === null || isChecking))
  ) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#1E60F4',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding/step1" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding/step2" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="rooms/create" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <OnboardingProvider>
        <LocationProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <AnimatedSplashOverlay />
            <InitialLayout />
          </ThemeProvider>
        </LocationProvider>
      </OnboardingProvider>
    </ClerkProvider>
  );
}