import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import {
  useCompleteProfile,
  useSendOtp,
  useVerifyOtp,
} from '@/lib/use-customer';

type Step = 'phone' | 'otp' | 'profile';

export default function AuthScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | undefined>();
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendOtp = useSendOtp();
  const verifyOtp = useVerifyOtp();
  const completeProfile = useCompleteProfile();

  const finish = () => {
    if (next) {
      router.replace(next as never);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/account');
    }
  };

  const handleSend = () => {
    setErrorMessage(null);
    const trimmed = phone.trim();
    if (trimmed.length < 10) {
      setErrorMessage('Enter a valid mobile number');
      return;
    }
    sendOtp.mutate(
      { phone: trimmed },
      {
        onSuccess: (data) => {
          setDevOtp(data.dev_otp);
          setStep('otp');
        },
        onError: (err) => setErrorMessage(String(err.message ?? err)),
      },
    );
  };

  const handleVerify = () => {
    setErrorMessage(null);
    verifyOtp.mutate(
      { phone: phone.trim(), otp: otp.trim() },
      {
        onSuccess: (result) => {
          if (result.needsProfile) {
            setToken(result.token);
            if (result.knownEmail) setEmail(result.knownEmail);
            setStep('profile');
          } else {
            finish();
          }
        },
        onError: () => setErrorMessage('Invalid code. Please try again.'),
      },
    );
  };

  const handleCompleteProfile = () => {
    setErrorMessage(null);
    if (!email.trim() || !firstName.trim()) {
      setErrorMessage('Email and first name are required');
      return;
    }
    completeProfile.mutate(
      {
        email: email.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim() || undefined,
        phone: phone.trim(),
        token,
      },
      {
        onSuccess: finish,
        onError: (err) => setErrorMessage(String(err.message ?? err)),
      },
    );
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 'phone' && (
            <>
              <ThemedText type="subtitle">Sign in</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Enter your mobile number and we&apos;ll send you a one-time code.
              </ThemedText>
              <TextField
                label="Mobile number"
                placeholder="e.g. 9876543210"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                autoFocus
              />
              <Button
                title="Send code"
                loading={sendOtp.isPending}
                onPress={handleSend}
              />
            </>
          )}

          {step === 'otp' && (
            <>
              <ThemedText type="subtitle">Enter code</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                We sent a 6-digit code to {phone.trim()}.
              </ThemedText>
              {devOtp ? (
                <ThemedText type="small" themeColor="textSecondary">
                  (Test mode — use code {devOtp})
                </ThemedText>
              ) : null}
              <TextField
                label="One-time code"
                placeholder="••••••"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
                autoFocus
              />
              <Button
                title="Verify"
                loading={verifyOtp.isPending}
                onPress={handleVerify}
              />
              <Button
                title="Change number"
                variant="secondary"
                onPress={() => {
                  setOtp('');
                  setStep('phone');
                }}
              />
            </>
          )}

          {step === 'profile' && (
            <>
              <ThemedText type="subtitle">Almost there</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                First time here — tell us a little about yourself.
              </ThemedText>
              <TextField
                label="Email"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              <TextField
                label="First name"
                value={firstName}
                onChangeText={setFirstName}
              />
              <TextField
                label="Last name (optional)"
                value={lastName}
                onChangeText={setLastName}
              />
              <Button
                title="Create account"
                loading={completeProfile.isPending}
                onPress={handleCompleteProfile}
              />
            </>
          )}

          {errorMessage ? (
            <ThemedText type="small" style={styles.error}>
              {errorMessage}
            </ThemedText>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  error: {
    color: '#dc2626',
  },
});
