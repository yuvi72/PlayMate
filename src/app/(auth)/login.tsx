import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useRouter } from 'expo-router';
import { useSignIn, useSSO, useClerk } from '@clerk/expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import { useOnboarding } from '@/context/onboarding-context';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn, fetchStatus } = useSignIn();
  const { startSSOFlow } = useSSO();
  const clerk = useClerk();
  const { refreshStatus } = useOnboarding();

  // State
  const [usePassword, setUsePassword] = useState(true);
  const [identifier, setIdentifier] = useState('yuvrajtripathi7020@gmail.com');
  const [password, setPassword] = useState('PlayMate2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Helper to complete authentication and navigate
  const completeAuthAndNavigate = async (sessionId?: string | null) => {
    if (sessionId && clerk.setActive) {
      await clerk.setActive({ session: sessionId });
    }
    const completed = await refreshStatus();
    if (completed) {
      router.replace('/(tabs)');
    } else {
      router.replace('/onboarding/step1');
    }
  };

  // Direct 1-tap login helper for testing
  const handleDirectLogin = async (email: string, pass: string) => {
    if (!signIn) return;
    setUsePassword(true);
    setIdentifier(email);
    setPassword(pass);
    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } = await signIn.password({
        identifier: email.trim().toLowerCase(),
        password: pass,
      });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Login failed');
        setLoading(false);
        return;
      }

      await completeAuthAndNavigate(signIn.createdSessionId);
    } catch (err: unknown) {
      console.log('Direct login error:', err);
      const msg = (err as Error)?.message || 'Login failed';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google SSO
  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const redirectUrl = AuthSession.makeRedirectUri();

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
      console.log('Google Sign-In error:', err);
      const msg =
        (err as { errors?: { message: string }[]; message?: string })?.errors?.[0]?.message ||
        (err as Error)?.message ||
        'Google Sign-In failed';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Handle Log In with Password
  const handlePasswordLogin = async () => {
    if (!signIn) {
      setErrorMessage('Sign-in service is initializing. Please try again.');
      return;
    }
    const trimmedEmail = identifier.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } = await signIn.password({
        identifier: trimmedEmail,
        password: password,
      });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Incorrect credentials');
        setLoading(false);
        return;
      }

      await completeAuthAndNavigate(signIn.createdSessionId);
    } catch (err: unknown) {
      console.log('Login error:', err);
      const clerkErr = err as { errors?: { code: string; message: string; longMessage?: string }[]; message?: string };
      const code = clerkErr?.errors?.[0]?.code;
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Log in failed';

      if (code === 'form_identifier_not_found') {
        setErrorMessage("We couldn't find an account with this email. Please sign up first.");
      } else if (code === 'form_password_incorrect') {
        setErrorMessage('Incorrect password. Please try again or log in with OTP.');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Send OTP
  const handleSendOtp = async () => {
    if (!signIn) {
      setErrorMessage('Sign-in service is initializing. Please try again.');
      return;
    }
    const trimmedEmail = identifier.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } = await signIn.emailCode.sendCode({ emailAddress: trimmedEmail });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Failed to send OTP code');
        setLoading(false);
        return;
      }

      setAwaitingOtp(true);
    } catch (err: unknown) {
      console.log('Send OTP error:', err);
      const clerkErr = err as { errors?: { code: string; message: string; longMessage?: string }[]; message?: string };
      const code = clerkErr?.errors?.[0]?.code;
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Failed to send OTP';

      if (code === 'form_identifier_not_found') {
        setErrorMessage('No account found with this email. Please sign up first.');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    if (!signIn) return;
    if (!otpCode || otpCode.trim().length < 4) {
      setErrorMessage('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } = await signIn.emailCode.verifyCode({ code: otpCode.trim() });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Invalid code. Please try again.');
        setLoading(false);
        return;
      }

      await completeAuthAndNavigate(signIn.createdSessionId);
    } catch (err: unknown) {
      console.log('Verify OTP error:', err);
      const clerkErr = err as { errors?: { message: string; longMessage?: string }[]; message?: string };
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Invalid code';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top App Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.brandBadge}>
          <Ionicons name="globe-outline" size={16} color="#1E60F4" />
          <Text style={styles.brandTitle}>PlayMate</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Keyboard Aware Scroll View handles all input focus and scroll offsets */}
      <KeyboardAwareScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        enableAutomaticScroll={true}
        extraScrollHeight={Platform.OS === 'ios' ? 24 : 40}
      >
        {/* Header info */}
        <View style={styles.header}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Log in to find games and teammates near you in Delhi NCR, Bangalore, Mumbai & Hyderabad.
          </Text>
        </View>

        {/* Error Banner */}
        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#DC2626" />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {/* Quick Access Test Accounts */}
        <View style={styles.quickAccessSection}>
          <Text style={styles.quickAccessLabel}>⚡ QUICK ACCESS / TEST ACCOUNTS</Text>
          <TouchableOpacity
            style={styles.quickAccountBtn}
            activeOpacity={0.8}
            onPress={() => handleDirectLogin('yuvrajtripathi7020@gmail.com', 'PlayMate2026!')}
            disabled={loading}
          >
            <View style={styles.quickAvatarCircle}>
              <Text style={styles.quickAvatarText}>YT</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickAccountName}>Yuvraj Tripathi</Text>
              <Text style={styles.quickAccountEmail}>yuvrajtripathi7020@gmail.com</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#1E60F4" />
          </TouchableOpacity>
        </View>

        {!awaitingOtp ? (
          <View style={styles.formCard}>
            {/* Email Address Input */}
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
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

            {/* Password vs OTP Switcher */}
            <View style={styles.methodSwitcherRow}>
              <Text style={styles.inputLabel}>
                {usePassword ? 'Password' : 'Log in using OTP'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setUsePassword(!usePassword);
                  setErrorMessage(null);
                }}
              >
                <Text style={styles.switchMethodLink}>
                  {usePassword ? 'Use OTP code instead' : 'Use password instead'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Password Input (if Password mode) */}
            {usePassword && (
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.buttonDisabled]}
              onPress={usePassword ? handlePasswordLogin : handleSendOtp}
              disabled={loading || fetchStatus === 'fetching'}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {usePassword ? 'Log In' : 'Send Verification Code'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* OTP Verification View */
          <View style={styles.formCard}>
            <View style={styles.otpHeader}>
              <Ionicons name="shield-checkmark-outline" size={36} color="#1E60F4" />
              <Text style={styles.otpTitle}>Enter 6-Digit Code</Text>
              <Text style={styles.otpSubtitle}>
                We sent a verification code to{' '}
                <Text style={{ fontWeight: '700', color: '#0F172A' }}>{identifier}</Text>
              </Text>
            </View>

            <View style={[styles.inputWrapper, { justifyContent: 'center', marginTop: 16 }]}>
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
              style={[styles.primaryButton, loading && styles.buttonDisabled, { marginTop: 20 }]}
              onPress={handleVerifyOtp}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Verify & Enter App</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backToInputBtn}
              onPress={() => {
                setAwaitingOtp(false);
                setOtpCode('');
                setErrorMessage(null);
              }}
            >
              <Ionicons name="arrow-back" size={16} color="#1E60F4" />
              <Text style={styles.backToInputText}>Change email / Resend</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google SSO Button */}
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
          disabled={loading}
          activeOpacity={0.85}
        >
          <FontAwesome name="google" size={18} color="#EA4335" style={{ marginRight: 10 }} />
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Bottom Signup Switch */}
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Don&apos;t have an account yet? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/welcome')}>
            <Text style={styles.footerLink}>Create account</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#64748B',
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
  quickAccessSection: {
    marginBottom: 18,
  },
  quickAccessLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  quickAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  quickAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1E60F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAvatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  quickAccountName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickAccountEmail: {
    fontSize: 12,
    color: '#1E60F4',
    fontWeight: '500',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    backgroundColor: '#F8FAFC',
    marginBottom: 16,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
  },
  methodSwitcherRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  switchMethodLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E60F4',
  },
  primaryButton: {
    backgroundColor: '#1E60F4',
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  otpHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  otpTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 8,
    marginBottom: 4,
  },
  otpSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  otpInput: {
    letterSpacing: 6,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  backToInputBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 6,
  },
  backToInputText: {
    color: '#1E60F4',
    fontSize: 14,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 52,
    borderRadius: 14,
    marginBottom: 24,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#64748B',
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E60F4',
  },
});
