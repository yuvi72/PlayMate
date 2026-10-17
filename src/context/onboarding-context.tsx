import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth, useUser } from '@clerk/expo';
import { DataService } from '@/services/data.service';

interface OnboardingContextType {
  onboardingCompleted: boolean | null;
  isChecking: boolean;
  markOnboardingCompleted: () => void;
  refreshStatus: () => Promise<boolean>;
}

const OnboardingContext = createContext<OnboardingContextType>({
  onboardingCompleted: null,
  isChecking: false,
  markOnboardingCompleted: () => {},
  refreshStatus: async () => false,
});

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const { isSignedIn, userId, isLoaded: isAuthLoaded } = useAuth();
  const { user, isLoaded: isUserLoaded } = useUser();
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkStatus = useCallback(async (): Promise<boolean> => {
    if (!isSignedIn || !userId) {
      setOnboardingCompleted(null);
      setIsChecking(false);
      return false;
    }

    // 1. Fast check from Clerk metadata
    if (user?.unsafeMetadata?.onboarding_completed === true) {
      setOnboardingCompleted(true);
      setIsChecking(false);
      return true;
    }

    // 2. Database check via DataService
    setIsChecking(true);
    try {
      const completed = await DataService.isOnboardingCompleted(userId, user);
      setOnboardingCompleted(completed);
      return completed;
    } catch (err) {
      console.log('[OnboardingContext] Error checking onboarding status:', err);
      setOnboardingCompleted(false);
      return false;
    } finally {
      setIsChecking(false);
    }
  }, [isSignedIn, userId, user]);

  useEffect(() => {
    if (isAuthLoaded && isUserLoaded) {
      const timer = setTimeout(() => {
        checkStatus();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthLoaded, isUserLoaded, checkStatus]);

  const markOnboardingCompleted = useCallback(() => {
    setOnboardingCompleted(true);
  }, []);

  return (
    <OnboardingContext.Provider
      value={{
        onboardingCompleted,
        isChecking,
        markOnboardingCompleted,
        refreshStatus: checkStatus,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  return useContext(OnboardingContext);
}
