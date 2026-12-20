import AppButton from '@/components/AppButton';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import {
  formatDurationLabel,
  getAuthenticatedUserId,
  type WorkoutSessionRow,
  type WorkoutSetRow,
} from '@/lib/workout-session';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function WorkoutSummaryScreen() {
  const { session_id: sessionId } = useLocalSearchParams<{ session_id: string }>();
  const { theme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dayName, setDayName] = useState('');
  const [planName, setPlanName] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [exerciseCount, setExerciseCount] = useState(0);
  const [completedSetCount, setCompletedSetCount] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const auth = await getAuthenticatedUserId();
      if (auth.userId === null) {
        setError(auth.error);
        return;
      }

      const { data: sessionData, error: sessionError } = await supabase
        .from('workout_sessions')
        .select('id, user_id, workout_plan_id, workout_day_id, started_at, completed_at, duration_seconds, status')
        .eq('id', sessionId)
        .maybeSingle();

      if (sessionError) {
        console.error(sessionError);
        setError(sessionError.message || 'Unable to load workout summary.');
        return;
      }

      const session = sessionData as WorkoutSessionRow | null;
      if (!session) {
        setError('Workout session not found.');
        return;
      }
      if (session.user_id !== auth.userId) {
        setError('You cannot access this workout.');
        return;
      }

      const [planRes, dayRes, setsRes] = await Promise.all([
        session.workout_plan_id
          ? supabase
              .from('workout_plans')
              .select('name')
              .eq('id', session.workout_plan_id)
              .maybeSingle()
          : Promise.resolve({ data: null as { name: string } | null, error: null }),
        session.workout_day_id
          ? supabase
              .from('workout_plan_days')
              .select('name, workout_exercises ( exercise_id )')
              .eq('id', session.workout_day_id)
              .maybeSingle()
          : Promise.resolve({
              data: null as { name: string; workout_exercises: Array<{ exercise_id: string }> } | null,
              error: null,
            }),
        supabase
          .from('workout_sets')
          .select('id, session_id, exercise_id, set_number, weight, reps, completed')
          .eq('session_id', session.id),
      ]);

      if (setsRes.error) {
        console.error(setsRes.error);
        setError(setsRes.error.message || 'Unable to load workout summary.');
        return;
      }

      const logged = (setsRes.data ?? []) as WorkoutSetRow[];
      const completed = logged.filter((row) => !!row.completed);
      const volume = completed.reduce((sum, row) => {
        const w = Number(row.weight ?? 0);
        const r = Number(row.reps ?? 0);
        return Number.isFinite(w) && Number.isFinite(r) ? sum + w * r : sum;
      }, 0);

      const distinctExercisesFromSets = new Set(logged.map((s) => s.exercise_id)).size;
      const dayExerciseCount = dayRes.data?.workout_exercises?.length ?? 0;

      const duration =
        session.duration_seconds ??
        (session.completed_at
          ? Math.floor(
              (Date.parse(session.completed_at) - Date.parse(session.started_at)) / 1000
            )
          : 0);

      setPlanName(planRes.data?.name ?? 'Deleted Plan');
      setDayName(dayRes.data?.name ?? 'Deleted Day');
      setDurationSeconds(Number.isFinite(duration) ? Math.max(0, duration) : 0);
      setExerciseCount(dayExerciseCount || distinctExercisesFromSets);
      setCompletedSetCount(completed.length);
      setTotalVolume(volume);
    } catch (err) {
      console.error(err);
      setError('Unable to load workout summary.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useFocusEffect(
    useCallback(() => {
      if (sessionId) loadSummary();
    }, [sessionId, loadSummary])
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.text} />
        <Text style={[styles.loadingText, { color: theme.secondaryText }]}>
          Loading summary...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text>
        <View style={{ width: '100%', gap: 10 }}>
          <AppButton title="Retry" onPress={loadSummary} />
          <AppButton
            title="Back to My Plans"
            variant="outline"
            onPress={() => router.replace('/(tabs)/workout')}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Workout Summary</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
        {planName} · {dayName}
      </Text>

      <SummaryCard label="Duration" value={formatDurationLabel(durationSeconds)} theme={theme} />
      <SummaryCard label="Exercises" value={String(exerciseCount)} theme={theme} />
      <SummaryCard label="Completed Sets" value={String(completedSetCount)} theme={theme} />
      <SummaryCard
        label="Total Volume"
        value={`${Math.round(totalVolume).toLocaleString()} kg`}
        theme={theme}
      />

      <View style={{ marginTop: 8 }}>
        <AppButton
          title="Back to My Plans"
          onPress={() => router.replace('/(tabs)/workout')}
        />
      </View>
    </ScrollView>
  );
}

function SummaryCard({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.secondaryText }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 15 },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 15, marginBottom: 20 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 12 },
  label: { fontSize: 13, marginBottom: 4 },
  value: { fontSize: 22, fontWeight: '700' },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 16 },
});
