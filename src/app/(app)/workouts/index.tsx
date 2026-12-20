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

export default function MyPlansScreen() {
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
        setError('You must be logged in to view your plans.');
        return;
      }

      const res = await fetchMyWorkoutPlans(user.id);
      if (res.error) {
        setError(res.error);
        return;
      }
      setPlans(res.data);
    } catch (err) {
      console.error('[MyPlansScreen] fetchPlans error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchPlans();
    }, [fetchPlans])
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.text} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text>
        <Pressable
          style={[styles.retryButton, { backgroundColor: theme.primaryButton }]}
          onPress={fetchPlans}
        >
          <Text style={[styles.retryButtonText, { color: theme.buttonText }]}>
            Retry
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={plans}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          plans.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No workout plans yet.
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>
              Create your first plan to get started!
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
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyContainer: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 100 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, textAlign: 'center' },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 16 },
  retryButton: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { fontWeight: '600' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 30,
  },
  fabText: { fontWeight: '700', fontSize: 15 },
});
