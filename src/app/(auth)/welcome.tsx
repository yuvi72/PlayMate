import React, { useState, useEffect } from 'react';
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
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useSSO, useSignIn, useSignUp, useClerk } from '@clerk/expo';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { SportIcon } from '@/components/ui/sport-icon';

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
  const { isSignedIn, isLoaded: isAuthLoaded } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { startSSOFlow } = useSSO();
  const clerk = useClerk();

  const [isAgeVerified, setIsAgeVerified] = useState(true);

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authAction, setAuthAction] = useState<'sign_in' | 'sign_up'>('sign_in');
  const [authMethod, setAuthMethod] = useState<'password' | 'code'>('password');
  const [authMode, setAuthMode] = useState<'phone' | 'email'>('email');
  const [authStep, setAuthStep] = useState<'input' | 'otp'>('input');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoaded && isSignedIn) {
      router.replace('/(tabs)');
    }
  }, [isAuthLoaded, isSignedIn, router]);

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
        router.replace('/(tabs)');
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

  // Open modal for Sign Up
  const openSignUpModal = (mode: 'phone' | 'email') => {
    if (!validateAge()) return;
    setAuthAction('sign_up');
    setAuthMode(mode);
    setAuthStep('input');
    setErrorMessage(null);
    setAuthModalVisible(true);
  };

  // Handle Form Submission
  const handleSubmitInput = async () => {
    if (!identifier.trim()) {
      setErrorMessage(authMode === 'phone' ? 'Please enter your phone number' : 'Please enter your email');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const formattedPhone = identifier.startsWith('+') ? identifier.trim() : `+91${identifier.trim()}`;
    const targetIdentifier = authMode === 'phone' ? formattedPhone : identifier.trim();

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
            identifier: targetIdentifier,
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
          await signIn.finalize();
          setAuthModalVisible(false);
          router.replace('/(tabs)');
          return;
        } else {
          // Send OTP code
          const { error } =
            authMode === 'phone'
              ? await signIn.phoneCode.sendCode({ phoneNumber: targetIdentifier })
              : await signIn.emailCode.sendCode({ emailAddress: targetIdentifier });

          if (error) {
            setErrorMessage(error.longMessage || error.message || 'Failed to send OTP code');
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

        if (authMethod === 'password' && password) {
          const { error } = await signUp.password({
            ...(authMode === 'phone' ? { phoneNumber: targetIdentifier } : { emailAddress: targetIdentifier }),
            password,
          });

          if (error) {
            setErrorMessage(error.longMessage || error.message || 'Sign up failed');
            setLoading(false);
            return;
          }

          if (signUp.createdSessionId && clerk.setActive) {
            await clerk.setActive({ session: signUp.createdSessionId });
          }
          await signUp.finalize();
          setAuthModalVisible(false);
          router.replace('/(tabs)');
          return;
        } else {
          const { error: createError } = await signUp.create({
            ...(authMode === 'phone' ? { phoneNumber: targetIdentifier } : { emailAddress: targetIdentifier }),
            ...(password ? { password } : {}),
          });

          if (createError) {
            setErrorMessage(createError.longMessage || createError.message || 'Could not start sign up');
            setLoading(false);
            return;
          }

          const { error: sendError } =
            authMode === 'phone'
              ? await signUp.verifications.sendPhoneCode()
              : await signUp.verifications.sendEmailCode();

          if (sendError) {
            setErrorMessage(sendError.longMessage || sendError.message || 'Failed to send verification code');
            setLoading(false);
            return;
          }

          setAuthStep('otp');
        }
      }
    } catch (err: unknown) {
      console.log('Auth submit error:', err);
      const clerkErr = err as { errors?: { code: string; message: string; longMessage?: string }[]; message?: string };
      const code = clerkErr?.errors?.[0]?.code;
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Authentication error';

      if (code === 'form_identifier_exists') {
        setErrorMessage('This account already exists. Please switch to the Log In tab above or use the dedicated login page.');
      } else if (code === 'form_identifier_not_found') {
        setErrorMessage("We couldn't find an account with this identifier. Please switch to the Sign Up tab.");
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP Code Verification
  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length < 4) {
      setErrorMessage('Please enter the verification code');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      if (authAction === 'sign_in') {
        if (!signIn) return;
        const { error } =
          authMode === 'phone'
            ? await signIn.phoneCode.verifyCode({ code: otpCode.trim() })
            : await signIn.emailCode.verifyCode({ code: otpCode.trim() });

        if (error) {
          setErrorMessage(error.longMessage || error.message || 'Invalid code');
          setLoading(false);
          return;
        }

        if (signIn.createdSessionId && clerk.setActive) {
          await clerk.setActive({ session: signIn.createdSessionId });
        }
        await signIn.finalize();
        setAuthModalVisible(false);
        router.replace('/(tabs)');
      } else {
        if (!signUp) return;
        const { error } =
          authMode === 'phone'
            ? await signUp.verifications.verifyPhoneCode({ code: otpCode.trim() })
            : await signUp.verifications.verifyEmailCode({ code: otpCode.trim() });

        if (error) {
          setErrorMessage(error.longMessage || error.message || 'Invalid code');
          setLoading(false);
          return;
        }

        if (signUp.createdSessionId && clerk.setActive) {
          await clerk.setActive({ session: signUp.createdSessionId });
        }
        await signUp.finalize();
        setAuthModalVisible(false);
        router.replace('/(tabs)');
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
            {/* Phone Button */}
            <TouchableOpacity
              style={styles.phoneButton}
              activeOpacity={0.85}
              onPress={() => openSignUpModal('phone')}
            >
              <MaterialCommunityIcons name="cellphone" size={22} color="#FFFFFF" style={styles.btnIcon} />
              <Text style={styles.phoneButtonText}>Continue with phone number</Text>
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

            {/* Email Link */}
            <TouchableOpacity
              style={styles.emailButton}
              activeOpacity={0.7}
              onPress={() => openSignUpModal('email')}
            >
              <Text style={styles.emailButtonText}>Use email instead</Text>
            </TouchableOpacity>

            {/* Dedicated Log In Button */}
            <View style={styles.loginRow}>
              <Text style={styles.loginPromptText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => router.push('/(auth)/login')}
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

      {/* DEDICATED SIGN IN / SIGN UP MODAL */}
      <Modal
        visible={authModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAuthModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.keyboardAvoidingView}
            >
              <View
                style={[
                  styles.modalContent,
                  { paddingBottom: Math.max(insets.bottom + 20, 32) },
                ]}
              >
                {/* Header */}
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
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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
                    {/* Method Switch: Password vs Code */}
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

                    {/* Mode Toggle: Email vs Phone */}
                    <View style={styles.modeToggleRow}>
                      <TouchableOpacity
                        onPress={() => {
                          setAuthMode(authMode === 'email' ? 'phone' : 'email');
                          setIdentifier('');
                          setErrorMessage(null);
                        }}
                      >
                        <Text style={styles.modeToggleText}>
                          Use {authMode === 'email' ? 'phone number' : 'email'} instead
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Identifier Input */}
                    {authMode === 'phone' ? (
                      <View style={styles.inputContainer}>
                        <Text style={styles.prefixText}>🇮🇳 +91</Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="98765 43210"
                          placeholderTextColor="#94A3B8"
                          keyboardType="phone-pad"
                          value={identifier}
                          onChangeText={setIdentifier}
                          autoFocus
                        />
                      </View>
                    ) : (
                      <View style={styles.inputContainer}>
                        <Ionicons name="mail-outline" size={20} color="#94A3B8" style={{ marginRight: 8 }} />
                        <TextInput
                          style={styles.textInput}
                          placeholder="you@example.com"
                          placeholderTextColor="#94A3B8"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          value={identifier}
                          onChangeText={setIdentifier}
                          autoFocus
                        />
                      </View>
                    )}

                    {/* Password Input (if password method chosen) */}
                    {authMethod === 'password' && (
                      <View style={styles.inputContainer}>
                        <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" style={{ marginRight: 8 }} />
                        <TextInput
                          style={styles.textInput}
                          placeholder="Enter password"
                          placeholderTextColor="#94A3B8"
                          secureTextEntry
                          value={password}
                          onChangeText={setPassword}
                        />
                      </View>
                    )}

                    {/* Submit Button */}
                    <TouchableOpacity
                      style={styles.modalSubmitButton}
                      onPress={handleSubmitInput}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalSubmitText}>
                          {authAction === 'sign_in' ? 'Log In' : 'Create Account'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                ) : (
                  /* OTP Verification Step */
                  <View style={styles.modalBody}>
                    <Text style={styles.modalSub}>
                      Enter the verification code sent to{' '}
                      <Text style={{ fontWeight: '700', color: '#0F172A' }}>
                        {identifier}
                      </Text>
                    </Text>

                    <View style={styles.inputContainer}>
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

                    <TouchableOpacity
                      style={styles.modalSubmitButton}
                      onPress={handleVerifyOtp}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalSubmitText}>Verify & Proceed</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{ marginTop: 12, alignItems: 'center' }}
                      onPress={() => setAuthStep('input')}
                    >
                      <Text style={{ color: '#1E60F4', fontSize: 14 }}>Back to edit details</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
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
  phoneButton: {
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
  phoneButtonText: {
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
  emailButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  emailButtonText: {
    color: '#1E60F4',
    fontSize: 15,
    fontWeight: '600',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  keyboardAvoidingView: {
    width: '100%',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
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
    marginBottom: 4,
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
  modeToggleRow: {
    alignItems: 'flex-end',
    marginBottom: 4,
  },
  modeToggleText: {
    fontSize: 13,
    color: '#1E60F4',
    fontWeight: '600',
  },
  modalSub: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    backgroundColor: '#F8FAFC',
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
  },
  otpInput: {
    letterSpacing: 4,
    fontSize: 22,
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
