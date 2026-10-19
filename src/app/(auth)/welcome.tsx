import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSSO, useSignIn, useSignUp, useClerk } from '@clerk/expo';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';
import { useOnboarding } from '@/context/onboarding-context';

WebBrowser.maybeCompleteAuthSession();

const { width } = Dimensions.get('window');

const HERO_SPORTS = [
  { id: 'football', name: 'Football', icon: 'football' },
  { id: 'cricket', name: 'Cricket', icon: 'cricket' },
  { id: 'badminton', name: 'Badminton', icon: 'badminton' },
  { id: 'tennis', name: 'Tennis', icon: 'tennis' },
  { id: 'basketball', name: 'Basketball', icon: 'basketball' },
  { id: 'table-tennis', name: 'Table tennis', icon: 'table-tennis' },
];

export default function WelcomeAuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { startSSOFlow } = useSSO();
  const clerk = useClerk();
  const { refreshStatus } = useOnboarding();

  const [isAgeVerified, setIsAgeVerified] = useState(true);

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authAction, setAuthAction] = useState<'sign_in' | 'sign_up'>('sign_up');
  const [authMethod, setAuthMethod] = useState<'password' | 'code'>('password');
  const [authStep, setAuthStep] = useState<'input' | 'otp'>('input');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const validateAge = () => {
    if (!isAgeVerified) {
      Alert.alert(
        'Age Verification Required',
        'You must confirm that you are 18 or older to join PlayMate.'
      );
      return false;
    }
    return true;
  };

  // Google OAuth / SSO Flow
  const handleGoogleSignIn = async () => {
    if (!validateAge()) return;
    try {
      setLoading(true);
      const redirectUrl = AuthSession.makeRedirectUri();
      console.log('Starting Google SSO with redirectUri:', redirectUrl);

      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        const completed = await refreshStatus();
        if (completed) {
          router.replace('/(tabs)');
        } else {
          router.replace('/onboarding/step1');
        }
      }
    } catch (err: unknown) {
      console.log('Google Auth error:', err);
      const msg =
        (err as { errors?: { message: string }[]; message?: string })?.errors?.[0]?.message ||
        (err as Error)?.message ||
        'Google Sign-In failed';
      Alert.alert('Google Sign-In', msg);
    } finally {
      setLoading(false);
    }
  };

  // Open modal for Sign Up or Log In
  const openAuthModal = (action: 'sign_up' | 'sign_in') => {
    if (!validateAge()) return;
    setAuthAction(action);
    setAuthStep('input');
    setAuthMethod(action === 'sign_up' ? 'password' : 'password');
    setErrorMessage(null);
    setOtpCode('');
    setAuthModalVisible(true);
  };

  // Handle Form Submission (Step 1)
  const handleSubmitInput = async () => {
    const trimmedEmail = identifier.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address');
      return;
    }
    // Basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      if (authAction === 'sign_in') {
        if (!signIn) {
          setErrorMessage('Sign-in service is initializing. Please try again.');
          setLoading(false);
          return;
        }

        if (authMethod === 'password') {
          if (!password) {
            setErrorMessage('Please enter your password');
            setLoading(false);
            return;
          }

          const { error } = await signIn.password({
            identifier: trimmedEmail,
            password: password,
          });

          if (error) {
            setErrorMessage(error.longMessage || error.message || 'Incorrect credentials');
            setLoading(false);
            return;
          }

          if (signIn.createdSessionId && clerk.setActive) {
            await clerk.setActive({ session: signIn.createdSessionId });
          }

          setAuthModalVisible(false);
          const completed = await refreshStatus();
          if (completed) {
            router.replace('/(tabs)');
          } else {
            router.replace('/onboarding/step1');
          }
          return;
        } else {
          // Send OTP code for Login
          const { error } = await signIn.emailCode.sendCode({ emailAddress: trimmedEmail });

          if (error) {
            setErrorMessage(error.longMessage || error.message || 'Failed to send verification code');
            setLoading(false);
            return;
          }

          setAuthStep('otp');
        }
      } else {
        // SIGN UP FLOW
        if (!signUp) {
          setErrorMessage('Sign-up service is initializing. Please try again.');
          setLoading(false);
          return;
        }

        if (!password) {
          setErrorMessage('Please create a password for your account (minimum 8 characters)');
          setLoading(false);
          return;
        }

        // Initialize sign up with email and password
        const { error: createError } = await signUp.create({
          emailAddress: trimmedEmail,
          password: password,
        });

        if (createError) {
          const code = (createError as { code?: string })?.code;
          if (code === 'form_identifier_exists') {
            setErrorMessage('An account with this email already exists. Please switch to Log In.');
          } else {
            setErrorMessage(createError.longMessage || createError.message || 'Could not start sign up');
          }
          setLoading(false);
          return;
        }

        // Send OTP verification code to email
        const { error: sendError } = await signUp.verifications.sendEmailCode();
        if (sendError) {
          setErrorMessage(sendError.longMessage || sendError.message || 'Failed to send verification code');
          setLoading(false);
          return;
        }

        setAuthStep('otp');
      }
    } catch (err: unknown) {
      console.log('Auth submit error:', err);
      const clerkErr = err as { errors?: { code: string; message: string; longMessage?: string }[]; message?: string };
      const code = clerkErr?.errors?.[0]?.code;
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Authentication error';

      if (code === 'form_identifier_exists') {
        setErrorMessage('This account already exists. Please switch to the Log In tab above.');
      } else if (code === 'form_identifier_not_found') {
        setErrorMessage("We couldn't find an account with this email. Please switch to Sign Up.");
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP Code Verification (Step 2)
  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.trim().length < 4) {
      setErrorMessage('Please enter the verification code');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      if (authAction === 'sign_in') {
        if (!signIn) return;
        const { error } = await signIn.emailCode.verifyCode({ code: otpCode.trim() });

        if (error) {
          setErrorMessage(error.longMessage || error.message || 'Invalid code. Please try again.');
          setLoading(false);
          return;
        }

        if (signIn.createdSessionId && clerk.setActive) {
          await clerk.setActive({ session: signIn.createdSessionId });
        }

        setAuthModalVisible(false);
        const completed = await refreshStatus();
        if (completed) {
          router.replace('/(tabs)');
        } else {
          router.replace('/onboarding/step1');
        }
      } else {
        // SIGN UP VERIFICATION
        if (!signUp) return;

        const { error } = await signUp.verifications.verifyEmailCode({ code: otpCode.trim() });
        if (error) {
          setErrorMessage(error.longMessage || error.message || 'Invalid code. Please try again.');
          setLoading(false);
          return;
        }

        let sessionId = signUp.createdSessionId;

        if (sessionId && clerk.setActive) {
          await clerk.setActive({ session: sessionId });
        } else if (signUp.finalize) {
          const { error: finalizeErr } = await signUp.finalize();
          if (finalizeErr) {
            console.warn('[SignUp] finalize warning:', finalizeErr);
            if (finalizeErr.longMessage || finalizeErr.message) {
              setErrorMessage(finalizeErr.longMessage || finalizeErr.message || 'Could not complete sign up');
              setLoading(false);
              return;
            }
          }
        }

        setAuthModalVisible(false);

        // Proactively refresh onboarding status and navigate directly to step 1
        try {
          await refreshStatus();
        } catch (e) {
          console.log('[SignUp] refreshStatus non-fatal:', e);
        }
        router.replace('/onboarding/step1');
      }
    } catch (err: unknown) {
      console.log('OTP verification error:', err);
      const clerkErr = err as { errors?: { message: string; longMessage?: string }[]; message?: string };
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Verification failed';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1E60F4" translucent />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 32) },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* HERO SECTION WITH BLUE BACKGROUND */}
        <View style={[styles.heroContainer, { paddingTop: Math.max(insets.top + 16, 32) }]}>
          {/* Top Brand Bar */}
          <View style={styles.brandRow}>
            <View style={styles.logoCircle}>
              <Ionicons name="globe-outline" size={20} color="#1E60F4" />
            </View>
            <Text style={styles.brandText}>PlayMate</Text>
          </View>

          {/* 6 Sports Floating Cards Grid */}
          <View style={styles.sportsGrid}>
            {HERO_SPORTS.map((sport) => (
              <View key={sport.id} style={styles.sportCard}>
                <SportIcon sport={sport.icon} size={38} />
              </View>
            ))}
          </View>

          {/* Bottom Wave decoration */}
          <View style={styles.heroCurve} />
        </View>

        {/* BOTTOM CONTENT AREA */}
        <View style={styles.bottomArea}>
          {/* Main Headline */}
          <Text style={styles.mainTitle}>
            Never play{' '}
            <Text style={styles.highlightText}>short-handed</Text>
            {' '}again.
          </Text>

          {/* Subtitle */}
          <Text style={styles.subTitle}>
            Find players for your game, or join one near you in Delhi NCR, Bangalore, Mumbai and Hyderabad.
          </Text>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {/* Primary: Continue with Email */}
            <TouchableOpacity
              style={styles.primaryActionButton}
              activeOpacity={0.85}
              onPress={() => openAuthModal('sign_up')}
            >
              <Ionicons name="mail" size={20} color="#FFFFFF" style={styles.btnIcon} />
              <Text style={styles.primaryActionButtonText}>Continue with Email</Text>
            </TouchableOpacity>

            {/* Google Button */}
            <TouchableOpacity
              style={styles.googleButton}
              activeOpacity={0.85}
              onPress={handleGoogleSignIn}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#1E60F4" />
              ) : (
                <>
                  <FontAwesome name="google" size={18} color="#EA4335" style={styles.btnIcon} />
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Dedicated Log In Button */}
            <View style={styles.loginRow}>
              <Text style={styles.loginPromptText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => openAuthModal('sign_in')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.loginLinkText}>Log In</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 18+ Checkbox & Terms */}
          <TouchableOpacity
            style={styles.checkboxRow}
            activeOpacity={0.8}
            onPress={() => setIsAgeVerified(!isAgeVerified)}
          >
            <View style={[styles.checkbox, isAgeVerified && styles.checkboxActive]}>
              {isAgeVerified && (
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              )}
            </View>
            <Text style={styles.checkboxLabel}>
              I am 18 or older and agree to the Terms and Privacy Policy.
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* DEDICATED AUTH BOTTOM SHEET */}
      <Modal
        visible={authModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAuthModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalAvoidingView}
        >
          {/* Backdrop tap dismisses keyboard and closes modal */}
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => {
              Keyboard.dismiss();
              setAuthModalVisible(false);
            }}
          />

          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom + 16, 24) },
            ]}
          >
            {/* Native style top handle */}
            <View style={styles.dragHandle} />

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View style={styles.tabToggleRow}>
                  <TouchableOpacity
                    style={[styles.tabToggle, authAction === 'sign_in' && styles.tabToggleActive]}
                    onPress={() => {
                      setAuthAction('sign_in');
                      setErrorMessage(null);
                      setAuthStep('input');
                    }}
                  >
                    <Text style={[styles.tabToggleText, authAction === 'sign_in' && styles.tabToggleTextActive]}>
                      Log In
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.tabToggle, authAction === 'sign_up' && styles.tabToggleActive]}
                    onPress={() => {
                      setAuthAction('sign_up');
                      setErrorMessage(null);
                      setAuthStep('input');
                    }}
                  >
                    <Text style={[styles.tabToggleText, authAction === 'sign_up' && styles.tabToggleTextActive]}>
                      Sign Up
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => setAuthModalVisible(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Error Banner */}
              {errorMessage && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              )}

              {authStep === 'input' ? (
                <View style={styles.modalBody}>
                  {/* Mode switcher for Sign In only: Password vs OTP */}
                  {authAction === 'sign_in' && (
                    <View style={styles.methodRow}>
                      <TouchableOpacity
                        style={[styles.methodPill, authMethod === 'password' && styles.methodPillActive]}
                        onPress={() => setAuthMethod('password')}
                      >
                        <Text style={[styles.methodPillText, authMethod === 'password' && styles.methodPillTextActive]}>
                          Password
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.methodPill, authMethod === 'code' && styles.methodPillActive]}
                        onPress={() => setAuthMethod('code')}
                      >
                        <Text style={[styles.methodPillText, authMethod === 'code' && styles.methodPillTextActive]}>
                          OTP Code
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Email Input Box */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.fieldLabel}>Email Address</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="mail-outline" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
                      <TextInput
                        style={styles.textInput}
                        placeholder="you@example.com"
                        placeholderTextColor="#94A3B8"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={identifier}
                        onChangeText={setIdentifier}
                      />
                    </View>
                  </View>

                  {/* Password Input Box (Shown for Sign Up, or Sign In with Password) */}
                  {(authAction === 'sign_up' || authMethod === 'password') && (
                    <View style={styles.inputGroup}>
                      <Text style={styles.fieldLabel}>
                        {authAction === 'sign_up' ? 'Create Password' : 'Password'}
                      </Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
                        <TextInput
                          style={styles.textInput}
                          placeholder={authAction === 'sign_up' ? 'At least 8 characters' : 'Enter your password'}
                          placeholderTextColor="#94A3B8"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          value={password}
                          onChangeText={setPassword}
                        />
                        <TouchableOpacity
                          onPress={() => setShowPassword(!showPassword)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons
                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                            size={20}
                            color="#64748B"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Action Button */}
                  <TouchableOpacity
                    style={styles.modalSubmitButton}
                    onPress={handleSubmitInput}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalSubmitText}>
                        {authAction === 'sign_up'
                          ? 'Create Account'
                          : authMethod === 'password'
                          ? 'Log In'
                          : 'Send Verification Code'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                /* OTP Verification View */
                <View style={styles.modalBody}>
                  <View style={styles.otpHeader}>
                    <Ionicons name="mail-open-outline" size={36} color="#1E60F4" style={{ alignSelf: 'center', marginBottom: 8 }} />
                    <Text style={styles.modalSub}>
                      Enter the 6-digit verification code sent to{'\n'}
                      <Text style={{ fontWeight: '700', color: '#0F172A' }}>{identifier}</Text>
                    </Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={[styles.inputContainer, { justifyContent: 'center' }]}>
                      <TextInput
                        style={[styles.textInput, styles.otpInput]}
                        placeholder="000000"
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={otpCode}
                        onChangeText={setOtpCode}
                        autoFocus
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.modalSubmitButton}
                    onPress={handleVerifyOtp}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalSubmitText}>
                        {authAction === 'sign_up' ? 'Verify & Continue' : 'Verify & Log In'}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ marginTop: 14, alignItems: 'center', paddingVertical: 4 }}
                    onPress={() => {
                      setAuthStep('input');
                      setErrorMessage(null);
                    }}
                  >
                    <Text style={{ color: '#1E60F4', fontSize: 14, fontWeight: '600' }}>
                      ← Change email / Resend code
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E60F4',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
  },
  heroContainer: {
    backgroundColor: '#1E60F4',
    paddingHorizontal: 24,
    paddingBottom: 48,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 28,
  },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  sportCard: {
    width: (width - 48 - 32) / 3,
    height: 92,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  heroCurve: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#FFFFFF',
  },
  bottomArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 32,
    justifyContent: 'space-between',
  },
  mainTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  highlightText: {
    color: '#1E60F4',
  },
  subTitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#64748B',
    marginBottom: 28,
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  primaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E60F4',
    height: 56,
    borderRadius: 9999,
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  btnIcon: {
    marginRight: 10,
  },
  primaryActionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    height: 56,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  googleButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  loginPromptText: {
    fontSize: 14,
    color: '#64748B',
  },
  loginLinkText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E60F4',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: '#1E60F4',
    borderColor: '#1E60F4',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#64748B',
  },
  modalAvoidingView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    width: '100%',
    maxHeight: Dimensions.get('window').height * 0.85,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  tabToggleRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tabToggle: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  tabToggleActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabToggleText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
  },
  tabToggleTextActive: {
    color: '#1E60F4',
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  modalBody: {
    gap: 14,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 2,
  },
  methodPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  methodPillActive: {
    borderColor: '#1E60F4',
    backgroundColor: '#EFF6FF',
  },
  methodPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  methodPillTextActive: {
    color: '#1E60F4',
    fontWeight: '700',
  },
  otpHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  modalSub: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  inputGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    backgroundColor: '#F8FAFC',
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
  },
  otpInput: {
    letterSpacing: 6,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalSubmitButton: {
    backgroundColor: '#1E60F4',
    height: 52,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
