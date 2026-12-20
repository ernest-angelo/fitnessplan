import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ensureProfileExists } from '@/services/profile';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

export default function RegisterScreen() {
  const { theme } = useTheme();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const validateEmail = (value: string) => /\S+@\S+\.\S+/.test(value);

  const handleRegister = async () => {
    if (loading) return;

    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim() || !password || !username.trim() || !displayName.trim()) {
      setErrorMessage('All fields are required.');
      return;
    }

    if (!validateEmail(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    const normalizedUsername = username.trim().toLowerCase();
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(normalizedUsername)) {
      setErrorMessage(
        'Username must be 3-30 characters and contain only letters, numbers, and underscores.'
      );
      return;
    }

    if (displayName.trim().length > 50) {
      setErrorMessage('Display name must be 50 characters or less.');
      return;
    }

    if (!isSupabaseConfigured) {
      console.error('[REGISTER] Supabase is not configured');
      setErrorMessage(
        'Supabase is not configured. Please check your environment variables and restart Expo.'
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedDisplayName = displayName.trim();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            username: normalizedUsername,
            display_name: trimmedDisplayName,
          },
        },
      });

      if (error) {
        console.error('[REGISTER] signUp error:', {
          code: error.code,
          status: error.status,
          name: error.name,
          message: error.message,
        });
        const msg = error.message?.toLowerCase() ?? '';
        if (error.code === 'user_already_exists' || msg.includes('already registered')) {
          setErrorMessage('An account with this email already exists.');
        } else {
          setErrorMessage(error.message || 'Registration failed. Please try again.');
        }
        return;
      }

      if (!data.user) {
        console.error('[REGISTER] Missing user after signUp');
        setErrorMessage('Registration failed. Please try again.');
        return;
      }

      // If email confirmation is enabled, no session is created yet.
      // AuthContext will call ensureProfileExists() on the user's first confirmed login.
      if (!data.session) {
        setSuccessMessage(
          'Registration successful! Please check your email to confirm your account.'
        );
        return;
      }

      // Single deduplicated profile creation (shared with AuthContext to prevent 23505 race).
      const profileResult = await ensureProfileExists({
        id: data.user.id,
        username: normalizedUsername,
        displayName: trimmedDisplayName,
      });

      if (profileResult.error || !profileResult.data) {
        setErrorMessage(profileResult.error || 'Account created, but profile creation failed.');
        return;
      }

      await refreshProfile();
      setSuccessMessage('Registration successful!');
      router.replace('/(tabs)');
    } catch (error) {
      console.error('[REGISTER] Unexpected exception:', error);
      setErrorMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: theme.text }]}>Register</Text>

      {!!errorMessage && (
        <Text style={[styles.message, { color: theme.danger }]}>{errorMessage}</Text>
      )}

      {!!successMessage && (
        <Text style={[styles.message, { color: theme.text }]}>{successMessage}</Text>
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

      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
        ]}
        placeholder="Username (letters, numbers, _)"
        placeholderTextColor={theme.secondaryText}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        editable={!loading}
      />

      <TextInput
        style={[
          styles.input,
          { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
        ]}
        placeholder="Display Name"
        placeholderTextColor={theme.secondaryText}
        value={displayName}
        onChangeText={setDisplayName}
        editable={!loading}
      />

      <AppButton title="Register" onPress={handleRegister} loading={loading} />

      <Pressable
        style={styles.linkButton}
        onPress={() => router.replace('/(auth)/login')}
        disabled={loading}
      >
        <Text style={[styles.linkText, { color: theme.secondaryText }]}>
          Already have an account?{' '}
          <Text style={{ color: theme.text, fontWeight: '600' }}>Login</Text>
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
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
  message: {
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
