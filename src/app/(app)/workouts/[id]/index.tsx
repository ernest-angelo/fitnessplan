import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ensureInProgressSession } from '@/lib/workout-session';
import {
  copyWorkoutPlan,
  deleteWorkoutDay,
  deleteWorkoutPlan,
  fetchWorkoutPlanDetail,
  removeWorkoutExercise,
} from '@/services/plans';
import { fetchInProgressSessionsByPlan } from '@/services/sessions';
import { formatEnumLabel } from '@/types/db';
import type { WorkoutPlan, WorkoutPlanDay } from '@/types/workout';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

function confirmAction(title: string, message: string, confirmLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export default function PlanDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [inProgressByDay, setInProgressByDay] = useState<Record<string, string>>({});
  const [startingDayId, setStartingDayId] = useState<string | null>(null);
  const [copyLoading, setCopyLoading] = useState(false);

  const fetchPlan = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError('');
      setActionError('');

      const res = await fetchWorkoutPlanDetail(id);
      if (res.error) {
        setError(res.error);
        return;
      }
      setPlan(res.data);

      if (user && res.data) {
        const activeMap = await fetchInProgressSessionsByPlan(user.id, res.data.id);
        setInProgressByDay(activeMap);
      }
    } catch (err) {
      console.error('[PlanDetailsScreen] fetchPlan error:', err);
      setError('Failed to load workout plan.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      fetchPlan();
    }, [fetchPlan])
  );

  const isOwner = Boolean(plan && user && plan.owner_id === user.id);

  const handleDeletePlan = async () => {
    if (!plan || !user) return;
    const confirmed = await confirmAction(
      'Delete Plan',
      `Delete "${plan.name}"? This cannot be undone.`,
      'Delete'
    );
    if (!confirmed) return;

    const res = await deleteWorkoutPlan(plan.id, user.id);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    router.replace('/(tabs)/workout');
  };

  const handleCopyPlan = async () => {
    if (!plan || !user || copyLoading) return;
    setCopyLoading(true);
    setActionError('');
    const res = await copyWorkoutPlan(plan, user.id);
    setCopyLoading(false);

    if (res.error || !res.id) {
      setActionError(res.error || 'Failed to copy plan.');
      return;
    }
    router.replace(`/(app)/workouts/${res.id}`);
  };

  const handleDeleteDay = async (day: WorkoutPlanDay) => {
    const confirmed = await confirmAction(
      'Delete Day',
      `Delete "${day.name}" and all its exercises from this plan?`,
      'Delete'
    );
    if (!confirmed) return;

    const res = await deleteWorkoutDay(day.id);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    await fetchPlan();
  };

  const handleDeleteExercise = async (workoutExerciseId: string, exerciseName: string) => {
    const confirmed = await confirmAction(
      'Remove Exercise',
      `Remove "${exerciseName}" from this day?`,
      'Remove'
    );
    if (!confirmed) return;

    const res = await removeWorkoutExercise(workoutExerciseId);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    await fetchPlan();
  };

  const handleStartWorkout = async (day: WorkoutPlanDay) => {
    if (!id || startingDayId) return;

    if (!day.workout_exercises.length) {
      Alert.alert('No exercises', 'Add at least one exercise before starting this workout.');
      return;
    }

    setStartingDayId(day.id);
    setActionError('');

    const existingSessionId = inProgressByDay[day.id];
    if (existingSessionId) {
      setStartingDayId(null);
      router.push(`/(app)/workouts/${id}/day/${day.id}/workout?session_id=${existingSessionId}`);
      return;
    }

    const ensured = await ensureInProgressSession(id, day.id);
    setStartingDayId(null);

    if (ensured.error || !ensured.session) {
      setActionError(ensured.error || 'Unable to start workout.');
      return;
    }

    router.push(`/(app)/workouts/${id}/day/${day.id}/workout?session_id=${ensured.session.id}`);
  };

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
        <AppButton title="Retry" onPress={fetchPlan} />
      </View>
    );
  }

  if (!plan) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.secondaryText }]}>
          Plan not found.
        </Text>
      </View>
    );
  }

  const sortedDays = plan.workout_plan_days ?? [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      {!!actionError && (
        <Text
          style={[
            styles.errorBanner,
            { color: theme.danger, borderColor: theme.danger },
          ]}
        >
          {actionError}
        </Text>
      )}

      <View
        style={[
          styles.planHeader,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.planHeaderText}>
          <Text style={[styles.planName, { color: theme.text }]}>{plan.name}</Text>
          <Text style={[styles.planMeta, { color: theme.secondaryText }]}>
            Goal: {formatEnumLabel(plan.goal)}
          </Text>
          <Text style={[styles.planMeta, { color: theme.secondaryText }]}>
            Difficulty: {formatEnumLabel(plan.difficulty)}
          </Text>
          <Text style={[styles.planMeta, { color: theme.secondaryText }]}>
            Visibility: {formatEnumLabel(plan.visibility)}
          </Text>
          {!!plan.description && (
            <Text style={[styles.planDescription, { color: theme.secondaryText }]}>
              {plan.description}
            </Text>
          )}
        </View>

        <View style={styles.planActions}>
          {isOwner && (
            <>
              <Pressable
                style={[styles.smallBtn, { borderColor: theme.border }]}
                onPress={() => router.push(`/(app)/workouts/${id}/edit`)}
              >
                <Text style={[styles.smallBtnText, { color: theme.text }]}>Edit Plan</Text>
              </Pressable>
              <Pressable
                style={[styles.smallBtn, { borderColor: theme.danger }]}
                onPress={handleDeletePlan}
              >
                <Text style={[styles.smallBtnText, { color: theme.danger }]}>Delete Plan</Text>
              </Pressable>
            </>
          )}
          <Pressable
            style={[styles.smallBtn, { borderColor: theme.border }]}
            onPress={handleCopyPlan}
            disabled={copyLoading}
          >
            <Text style={[styles.smallBtnText, { color: theme.text }]}>
              {copyLoading ? 'Copying...' : 'Copy Plan'}
            </Text>
          </Pressable>
        </View>
      </View>

      {sortedDays.length === 0 ? (
        <View style={styles.emptyDays}>
          <Text style={[styles.emptyDaysText, { color: theme.secondaryText }]}>
            No days added yet.
          </Text>
        </View>
      ) : (
        sortedDays.map((day) => (
          <View
            key={day.id}
            style={[
              styles.dayCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={styles.dayHeader}>
              <Text style={[styles.dayTitle, { color: theme.text }]}>
                Day {day.day_number} — {day.name}
              </Text>
              {isOwner && (
                <View style={styles.dayActions}>
                  <Pressable
                    style={[styles.chipBtn, { borderColor: theme.border }]}
                    onPress={() =>
                      router.push(`/(app)/workouts/${id}/add-day?day_id=${day.id}`)
                    }
                  >
                    <Text style={[styles.chipBtnText, { color: theme.text }]}>Edit Day</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.chipBtn, { borderColor: theme.danger }]}
                    onPress={() => handleDeleteDay(day)}
                  >
                    <Text style={[styles.chipBtnText, { color: theme.danger }]}>Delete</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.chipBtn,
                      {
                        backgroundColor: theme.primaryButton,
                        borderColor: theme.primaryButton,
                      },
                    ]}
                    onPress={() =>
                      router.push(`/(app)/workouts/${id}/day/${day.id}/add-exercise`)
                    }
                  >
                    <Text style={[styles.chipBtnText, { color: theme.buttonText }]}>
                      + Exercise
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {day.workout_exercises.length === 0 ? (
              <Text style={[styles.noExercisesText, { color: theme.secondaryText }]}>
                No exercises added.
              </Text>
            ) : (
              day.workout_exercises.map((we) => (
                <View
                  key={we.id}
                  style={[styles.exerciseRow, { borderTopColor: theme.border }]}
                >
                  <View style={styles.exerciseInfo}>
                    <Text style={[styles.exerciseName, { color: theme.text }]}>
                      {we.exercises?.name ?? 'Exercise'}
                    </Text>
                    <Text style={[styles.exerciseMeta, { color: theme.secondaryText }]}>
                      {we.target_sets} × {we.target_reps} · {we.rest_seconds}s rest
                    </Text>
                    {!!we.notes && (
                      <Text style={[styles.exerciseNotes, { color: theme.secondaryText }]}>
                        {we.notes}
                      </Text>
                    )}
                  </View>
                  {isOwner && (
                    <View style={styles.exerciseActions}>
                      <Pressable
                        style={[styles.chipBtn, { borderColor: theme.border }]}
                        onPress={() =>
                          router.push(
                            `/(app)/workouts/${id}/day/${day.id}/add-exercise?workout_exercise_id=${we.id}`
                          )
                        }
                      >
                        <Text style={[styles.chipBtnText, { color: theme.text }]}>Edit</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.chipBtn, { borderColor: theme.danger }]}
                        onPress={() =>
                          handleDeleteExercise(we.id, we.exercises?.name ?? 'exercise')
                        }
                      >
                        <Text style={[styles.chipBtnText, { color: theme.danger }]}>Remove</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))
            )}

            <View style={{ marginTop: 12 }}>
              <AppButton
                title={
                  inProgressByDay[day.id] ? 'Continue Workout' : 'Start Workout'
                }
                loading={startingDayId === day.id}
                onPress={() => handleStartWorkout(day)}
              />
            </View>
          </View>
        ))
      )}

      {isOwner && (
        <AppButton
          title="+ Add Day"
          variant="outline"
          onPress={() => router.push(`/(app)/workouts/${id}/add-day`)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorBanner: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 14 },
  planHeader: { borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1 },
  planHeaderText: { marginBottom: 12 },
  planName: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  planMeta: { fontSize: 13, marginBottom: 2 },
  planDescription: { fontSize: 13, marginTop: 6 },
  planActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  smallBtn: { flex: 1, minWidth: 90, padding: 10, borderRadius: 8, alignItems: 'center', borderWidth: 1 },
  smallBtnText: { fontWeight: '600', fontSize: 13 },
  emptyDays: { padding: 24, alignItems: 'center' },
  emptyDaysText: { fontSize: 15 },
  dayCard: { borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1 },
  dayHeader: { marginBottom: 10, gap: 8 },
  dayTitle: { fontSize: 17, fontWeight: '700' },
  dayActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chipBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  chipBtnText: { fontSize: 12, fontWeight: '600' },
  noExercisesText: { fontSize: 13, textAlign: 'center', paddingVertical: 8 },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  exerciseMeta: { fontSize: 13 },
  exerciseNotes: { fontSize: 12, marginTop: 2, fontStyle: 'italic' },
  exerciseActions: { flexDirection: 'row', gap: 6 },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 16 },
});
