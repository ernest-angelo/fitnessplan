import AppButton from '@/components/AppButton';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

function getLoginErrorMessage(err: unknown): string {
  if (isAuthRetryableFetchError(err)) {
    return 'Unable to connect. Please check your internet connection and try again.';
  }

  if (err && typeof err === 'object') {
    const authErr = err as { code?: string; message?: string; status?: number; name?: string };
    const code = authErr.code?.toLowerCase() ?? '';
    const message = authErr.message?.toLowerCase() ?? '';

    if (
      authErr.status === 0 ||
      authErr.name === 'TypeError' ||
      message.includes('network request failed') ||
      message.includes('failed to fetch') ||
      message.includes('network error')
    ) {
      return 'Unable to connect. Please check your internet connection and try again.';
    }

    if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
      return 'Invalid email or password.';
    }

    if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
      return 'Please confirm your email address before logging in.';
    }

    if (code === 'over_request_rate_limit' || authErr.status === 429) {
      return 'Too many login attempts. Please wait a moment and try again.';
    }

    if (code === 'user_banned') {
      return 'This account has been suspended.';
    }
  }

  return 'Login failed. Please try again.';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    if (loading) return;
    setErrorMessage('');

    const trimmedEmail = email.trim();

    if (!trimmedEmail && !password.trim()) {
      setErrorMessage('Email and password are required.');
      return;
    }

    if (!trimmedEmail) {
      setErrorMessage('Email is required.');
      return;
    }

    if (!password.trim()) {
      setErrorMessage('Password is required.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Authentication service is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.'
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(getLoginErrorMessage(error));
        return;
      }

      if (!data.session || !data.user) {
        setErrorMessage('Login could not be completed. Please try again.');
        return;
      }

      router.replace('/(tabs)');
    } catch (e) {
      setErrorMessage(getLoginErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // UI Login
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      {!!errorMessage && (
        <Text style={styles.error}>{errorMessage}</Text>
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!loading}
      />

      <AppButton
        title="Login"
        onPress={handleLogin}
        loading={loading}
      />
    </View>
  );
}

// Styling
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    marginBottom: 16,
    borderRadius: 8,
  },
  error: {
    color: 'red',
    marginBottom: 16,
    textAlign: 'center',
  },
});
