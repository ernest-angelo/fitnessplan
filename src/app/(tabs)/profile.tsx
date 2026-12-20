import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { formatEnumLabel } from '@/types/db';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function ProfileScreen() {
  const { user, profile, loading, refreshProfile, signOut } = useAuth();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        setRefreshing(true);
        refreshProfile().finally(() => setRefreshing(false));
      }
    }, [user, refreshProfile])
  );

  const handleLogout = async () => {
    const res = await signOut();
    if (!res.error) {
      router.replace('/(auth)/login');
    }
  };

  if (loading || (refreshing && !profile)) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.text} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <Text style={[styles.title, { color: theme.text }]}>Not Logged In</Text>
        <AppButton title="Go to Login" onPress={() => router.replace('/(auth)/login')} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <Text style={[styles.title, { color: theme.text }]}>Profile not found</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          We could not load your profile from Supabase.
        </Text>
        <View style={{ width: '100%', gap: 10 }}>
          <AppButton title="Retry" onPress={() => refreshProfile()} />
          <AppButton title="Settings" variant="outline" onPress={() => router.push('/(app)/settings')} />
        </View>
      </View>
    );
  }

  const isComplete =
    profile.workout_days_per_week != null &&
    profile.workout_duration_min != null &&
    Array.isArray(profile.equipment) &&
    profile.equipment.length > 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Profile</Text>

      {!isComplete && (
        <View
          style={[
            styles.banner,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.bannerTitle, { color: theme.text }]}>
            Complete your fitness profile
          </Text>
          <Text style={[styles.bannerText, { color: theme.secondaryText }]}>
            Set your schedule and available equipment to personalize your workouts.
          </Text>
          <AppButton
            title="Complete Setup"
            onPress={() => router.push('/(auth)/onboarding')}
          />
        </View>
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <InfoRow label="Display Name" value={profile.display_name || 'N/A'} theme={theme} />
        <InfoRow label="Username" value={`@${profile.username}`} theme={theme} />
        <InfoRow label="Goal" value={formatEnumLabel(profile.goal)} theme={theme} />
        <InfoRow
          label="Experience Level"
          value={formatEnumLabel(profile.experience_level)}
          theme={theme}
        />
        <InfoRow
          label="Workout Days / Week"
          value={profile.workout_days_per_week != null ? String(profile.workout_days_per_week) : 'Not set'}
          theme={theme}
        />
        <InfoRow
          label="Workout Duration"
          value={
            profile.workout_duration_min != null
              ? `${profile.workout_duration_min} min`
              : 'Not set'
          }
          theme={theme}
          last
        />
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Edit Profile"
          variant="outline"
          onPress={() => router.push('/(auth)/onboarding')}
        />
        <AppButton
          title="My Workouts"
          onPress={() => router.push('/(tabs)/workout')}
        />
        <AppButton
          title="Progress"
          variant="outline"
          onPress={() => router.push('/(app)/progress')}
        />
        <AppButton
          title="Settings"
          variant="outline"
          onPress={() => router.push('/(app)/settings')}
        />
        <AppButton title="Logout" variant="outline" onPress={handleLogout} />
      </View>
    </ScrollView>
  );
}

function InfoRow({
  label,
  value,
  theme,
  last = false,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useTheme>['theme'];
  last?: boolean;
}) {
  return (
    <View
      style={[
        styles.infoBox,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.border },
      ]}
    >
      <Text style={[styles.label, { color: theme.secondaryText }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 20,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 20,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  bannerText: {
    fontSize: 13,
    marginBottom: 6,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  infoBox: {
    paddingVertical: 14,
  },
  label: {
    fontSize: 13,
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    gap: 10,
  },
});
