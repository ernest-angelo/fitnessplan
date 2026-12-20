import AppButton from '@/components/AppButton';
import { useTheme } from '@/context/ThemeContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

function getLoginErrorMessage(err: unknown): string {
  if (isAuthRetryableFetchError(err)) {
    return 'Unable to connect. Please check your internet connection.';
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
      return 'Unable to connect. Please check your internet connection.';
    }

    if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
      return 'Invalid email or password.';
    }

    if (code === 'over_request_rate_limit' || authErr.status === 429) {
      return 'Too many login attempts. Please wait and try again.';
    }

    if (code === 'user_banned') {
      return 'This account has been suspended.';
    }

    if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
      return 'Please confirm your email address before logging in.';
    }
  }

  return 'Login failed. Please try again.';
}

export default function LoginScreen() {
  const { theme } = useTheme();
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
      console.error('[LOGIN] Supabase is not configured');
      setErrorMessage(
        'Supabase is not configured. Please check your environment variables and restart Expo.'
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
        console.error('[LOGIN] signInWithPassword error:', {
          code: error.code,
          status: error.status,
          name: error.name,
          message: error.message,
        });
        setErrorMessage(getLoginErrorMessage(error));
        return;
      }

      if (!data.session || !data.user) {
        console.error('[LOGIN] Missing session or user after signInWithPassword');
        setErrorMessage('Login could not be completed. Please try again.');
        return;
      }

      router.replace('/(tabs)');
    } catch (e) {
      console.error('[LOGIN] Unexpected exception:', e);
      setErrorMessage(getLoginErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>Login</Text>

      {!!errorMessage && (
        <Text style={[styles.error, { color: theme.danger }]}>{errorMessage}</Text>
      )}

      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
        ]}
        placeholder="Email"
        placeholderTextColor={theme.secondaryText}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!loading}
      />

      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
        ]}
        placeholder="Password"
        placeholderTextColor={theme.secondaryText}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!loading}
      />

      <AppButton title="Login" onPress={handleLogin} loading={loading} />

      <Pressable
        style={styles.linkButton}
        onPress={() => router.replace('/(auth)/register')}
        disabled={loading}
      >
        <Text style={[styles.linkText, { color: theme.secondaryText }]}>
          Don&apos;t have an account?{' '}
          <Text style={{ color: theme.text, fontWeight: '600' }}>Register</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    borderRadius: 10,
    fontSize: 15,
  },
  error: {
    marginBottom: 16,
    textAlign: 'center',
    fontSize: 14,
  },
  linkButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 14,
  },
});
