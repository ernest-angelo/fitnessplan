import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { fetchMyWorkoutPlans } from '@/services/plans';
import { fetchProgressStats } from '@/services/sessions';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const { user, profile } = useAuth();
  const { theme } = useTheme();
  const [planCount, setPlanCount] = useState(0);
  const [workoutCount, setWorkoutCount] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [plansRes, statsRes] = await Promise.all([
        fetchMyWorkoutPlans(user.id),
        fetchProgressStats(user.id),
      ]);
      setPlanCount(plansRes.data.length);
      setWorkoutCount(statsRes.data.totalWorkouts);
      setStreakDays(statsRes.data.currentStreakDays);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const greetingName = profile?.display_name || user?.email?.split('@')[0] || 'Athlete';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.greeting, { color: theme.secondaryText }]}>Welcome back</Text>
      <Text style={[styles.title, { color: theme.text }]}>{greetingName}</Text>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={theme.text} />
        </View>
      ) : (
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.text }]}>{planCount}</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Plans</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.text }]}>{workoutCount}</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Workouts</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.text }]}>{streakDays}d</Text>
            <Text style={[styles.statLabel, { color: theme.secondaryText }]}>Streak</Text>
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <AppButton
          title="My Workouts"
          onPress={() => router.push('/(tabs)/workout')}
        />
        <AppButton
          title="Create Workout Plan"
          variant="outline"
          onPress={() => router.push('/(app)/workouts/create')}
        />
        <AppButton
          title="View Progress"
          variant="outline"
          onPress={() => router.push('/(app)/progress')}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 32,
    paddingBottom: 40,
  },
  greeting: {
    fontSize: 14,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 24,
  },
  loader: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  actions: {
    gap: 12,
  },
});
