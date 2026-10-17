import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  StatusBar,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useRouter } from 'expo-router';
import { useSignIn, useSSO, useClerk } from '@clerk/expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn, fetchStatus } = useSignIn();
  const { startSSOFlow } = useSSO();
  const clerk = useClerk();

  // State
  const [authType, setAuthType] = useState<'email' | 'phone'>('email');
  const [usePassword, setUsePassword] = useState(true);
  const [identifier, setIdentifier] = useState('yuvrajtripathi7020@gmail.com');
  const [password, setPassword] = useState('PlayMate2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Direct 1-tap login helper for testing
  const handleDirectLogin = async (email: string, pass: string) => {
    if (!signIn) return;
    setAuthType('email');
    setUsePassword(true);
    setIdentifier(email);
    setPassword(pass);
    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } = await signIn.password({
        identifier: email,
        password: pass,
      });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Login failed');
        setLoading(false);
        return;
      }

      if (signIn.createdSessionId && clerk.setActive) {
        await clerk.setActive({ session: signIn.createdSessionId });
      }
      await signIn.finalize();
      // InitialLayout checks onboarding status and routes to /onboarding/step1 or /(tabs)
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
        // InitialLayout checks onboarding status and routes to /onboarding/step1 or /(tabs)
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
    if (!identifier.trim()) {
      setErrorMessage(authType === 'email' ? 'Please enter your email' : 'Please enter your phone number');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const formattedTarget =
      authType === 'phone'
        ? identifier.startsWith('+')
          ? identifier.trim()
          : `+91${identifier.trim()}`
        : identifier.trim();

    try {
      const { error } = await signIn.password({
        identifier: formattedTarget,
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
      // InitialLayout checks onboarding status and routes to /onboarding/step1 or /(tabs)
    } catch (err: unknown) {
      console.log('Login error:', err);
      const clerkErr = err as { errors?: { code: string; message: string; longMessage?: string }[]; message?: string };
      const code = clerkErr?.errors?.[0]?.code;
      const msg = clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message || (err as Error)?.message || 'Log in failed';

      if (code === 'form_identifier_not_found') {
        setErrorMessage("We couldn't find an account with this identifier. Please sign up first.");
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
    if (!identifier.trim()) {
      setErrorMessage(authType === 'email' ? 'Please enter your email' : 'Please enter your phone number');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const formattedTarget =
      authType === 'phone'
        ? identifier.startsWith('+')
          ? identifier.trim()
          : `+91${identifier.trim()}`
        : identifier.trim();

    try {
      const { error } =
        authType === 'phone'
          ? await signIn.phoneCode.sendCode({ phoneNumber: formattedTarget })
          : await signIn.emailCode.sendCode({ emailAddress: formattedTarget });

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
        setErrorMessage('No account found with this identifier. Please sign up first.');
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
    if (!otpCode || otpCode.length < 4) {
      setErrorMessage('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const { error } =
        authType === 'phone'
          ? await signIn.phoneCode.verifyCode({ code: otpCode.trim() })
          : await signIn.emailCode.verifyCode({ code: otpCode.trim() });

      if (error) {
        setErrorMessage(error.longMessage || error.message || 'Invalid code. Please try again.');
        setLoading(false);
        return;
      }

      if (signIn.createdSessionId && clerk.setActive) {
        await clerk.setActive({ session: signIn.createdSessionId });
      }
      await signIn.finalize();
      // InitialLayout checks onboarding status and routes to /onboarding/step1 or /(tabs)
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
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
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

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <KeyboardAwareScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom + 24, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            enableOnAndroid={true}
            enableAutomaticScroll={true}
            extraScrollHeight={Platform.OS === 'ios' ? 20 : 40}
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

            {/* Direct 1-Tap Log In Cards for fast testing */}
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

            {/* Email vs Phone Tabs */}
            {!awaitingOtp && (
              <View style={styles.tabContainer}>
                <TouchableOpacity
                  style={[styles.tabButton, authType === 'email' && styles.tabButtonActive]}
                  onPress={() => {
                    setAuthType('email');
                    setErrorMessage(null);
                  }}
                >
                  <Ionicons
                    name="mail-outline"
                    size={16}
                    color={authType === 'email' ? '#1E60F4' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.tabButtonText,
                      authType === 'email' && styles.tabButtonTextActive,
                    ]}
                  >
                    Email
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tabButton, authType === 'phone' && styles.tabButtonActive]}
                  onPress={() => {
                    setAuthType('phone');
                    setErrorMessage(null);
                  }}
                >
                  <Ionicons
                    name="call-outline"
                    size={16}
                    color={authType === 'phone' ? '#1E60F4' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.tabButtonText,
                      authType === 'phone' && styles.tabButtonTextActive,
                    ]}
                  >
                    Phone
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {!awaitingOtp ? (
              <View style={styles.formCard}>
                {/* Identifier Input */}
                <Text style={styles.inputLabel}>
                  {authType === 'email' ? 'Email Address' : 'Phone Number'}
                </Text>
                {authType === 'phone' ? (
                  <View style={styles.inputWrapper}>
                    <Text style={styles.countryPrefix}>🇮🇳 +91</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="98765 43210"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      value={identifier}
                      onChangeText={setIdentifier}
                    />
                  </View>
                ) : (
                  <View style={styles.inputWrapper}>
                    <Ionicons name="mail-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="you@example.com"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={identifier}
                      onChangeText={setIdentifier}
                    />
                  </View>
                )}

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
                  <Text style={styles.backToInputText}>Change details / Resend</Text>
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
        </KeyboardAvoidingView>
      </View>
    </TouchableWithoutFeedback>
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
    padding: 20,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '500',
  },
  quickAccessSection: {
    marginBottom: 18,
  },
  quickAccessLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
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
    fontSize: 14,
    fontWeight: '800',
  },
  quickAccountName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickAccountEmail: {
    fontSize: 12,
    color: '#64748B',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 9,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  tabButtonTextActive: {
    color: '#1E60F4',
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    minHeight: 50,
    marginBottom: 16,
  },
  countryPrefix: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    paddingVertical: 12,
  },
  methodSwitcherRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  switchMethodLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E60F4',
  },
  primaryButton: {
    backgroundColor: '#1E60F4',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: '#1E60F4',
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  otpHeader: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  otpTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
    marginBottom: 4,
  },
  otpSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  otpInput: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
    textAlign: 'center',
  },
  backToInputBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 4,
  },
  backToInputText: {
    color: '#1E60F4',
    fontSize: 13,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 1,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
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
