import WorkoutCard from '@/components/workoutcard';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { fetchMyWorkoutPlans } from '@/services/plans';
import type { WorkoutPlan } from '@/types/workout';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function WorkoutTabScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      if (!user) {
        setPlans([]);
        setError('Please login to view your workouts.');
        return;
      }

      const res = await fetchMyWorkoutPlans(user.id);
      if (res.error) {
        setError(res.error);
        return;
      }
      setPlans(res.data);
    } catch (err) {
      console.error('[WorkoutTab] fetchPlans error:', err);
      setError('Failed to load workout plans.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchPlans();
    }, [fetchPlans])
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>My Workouts</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          Manage your workout plans.
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.text} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
          <Pressable
            style={[styles.retryButton, { backgroundColor: theme.primaryButton }]}
            onPress={fetchPlans}
          >
            <Text style={[styles.retryText, { color: theme.buttonText }]}>
              Try Again
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={plans}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No workout plans yet
              </Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
                Create your first workout plan!
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <WorkoutCard
              workout={item}
              onPress={() => router.push(`/(app)/workouts/${item.id}`)}
            />
          )}
        />
      )}

      <Pressable
        style={[styles.fab, { backgroundColor: theme.primaryButton }]}
        onPress={() => router.push('/(app)/workouts/create')}
      >
        <Text style={[styles.fabText, { color: theme.buttonText }]}>
          + Create Plan
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 28,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 5,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 110,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  empty: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  error: {
    textAlign: 'center',
    marginBottom: 15,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 30,
  },
  fabText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
