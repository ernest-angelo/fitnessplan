import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import type { WorkoutSessionRow, WorkoutSetRow } from '@/types/db';
import dayjs from 'dayjs';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const formatDuration = (seconds: number | null) => {
  const safe = Math.max(0, Math.floor(seconds ?? 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
};

export default function SessionDetailScreen() {
  const { session_id } = useLocalSearchParams<{ session_id: string }>();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [session, setSession] = useState<WorkoutSessionRow | null>(null);
  const [planName, setPlanName] = useState('');
  const [dayName, setDayName] = useState('');
  const [sets, setSets] = useState<WorkoutSetRow[]>([]);
  const [exercisesMap, setExercisesMap] = useState<Record<string, { id: string; name: string }>>({});
  const [totalVolume, setTotalVolume] = useState(0);

  const fetchDetails = useCallback(async () => {
    if (!session_id) return;
    try {
      setLoading(true);
      setError('');

      if (!user) {
        setError('You must be logged in to view session details.');
        return;
      }

      const { data: sess, error: sessErr } = await supabase
        .from('workout_sessions')
        .select('id, user_id, started_at, completed_at, duration_seconds, workout_plan_id, workout_day_id, status')
        .eq('id', session_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (sessErr) throw sessErr;
      if (!sess) {
        setError('Session not found.');
        return;
      }
      if (sess.status !== 'COMPLETED') {
        setError('Only completed sessions can be viewed.');
        return;
      }

      const typedSession = sess as WorkoutSessionRow;
      setSession(typedSession);

      const [planRes, dayRes, setsRes] = await Promise.all([
        typedSession.workout_plan_id
          ? supabase
            .from('workout_plans')
            .select('name')
            .eq('id', typedSession.workout_plan_id)
            .maybeSingle()
          : Promise.resolve({ data: null as { name: string } | null, error: null }),
        typedSession.workout_day_id
          ? supabase
            .from('workout_plan_days')
            .select('name')
            .eq('id', typedSession.workout_day_id)
            .maybeSingle()
          : Promise.resolve({ data: null as { name: string } | null, error: null }),
        supabase
          .from('workout_sets')
          .select('id, session_id, weight, reps, completed, exercise_id, set_number')
          .eq('session_id', typedSession.id)
          .order('set_number', { ascending: true }),
      ]);

      setPlanName(planRes.data?.name ?? 'Deleted Plan');
      setDayName(dayRes.data?.name ?? 'Deleted Day');

      if (setsRes.error) throw setsRes.error;
      const typedSets = (setsRes.data ?? []) as WorkoutSetRow[];
      setSets(typedSets);

      const exerciseIds = Array.from(new Set(typedSets.map((s) => s.exercise_id)));
      if (exerciseIds.length > 0) {
        const { data: exData, error: exErr } = await supabase
          .from('exercises')
          .select('id, name')
          .in('id', exerciseIds);
        if (!exErr && exData) {
          const map: Record<string, { id: string; name: string }> = {};
          for (const ex of exData) {
            map[ex.id as string] = { id: ex.id as string, name: ex.name as string };
          }
          setExercisesMap(map);
        }
      }

      const vol = typedSets
        .filter((s) => s.completed)
        .reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
      setTotalVolume(vol);
    } catch (e) {
      console.error('[SessionDetailScreen] fetchDetails error:', e);
      setError(e instanceof Error ? e.message : 'Failed to load session details.');
    } finally {
      setLoading(false);
    }
  }, [session_id, user]);

  useFocusEffect(
    useCallback(() => {
      fetchDetails();
    }, [fetchDetails])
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
        <AppButton title="Retry" onPress={fetchDetails} />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.emptyTitle, { color: theme.text }]}>Session not found.</Text>
      </View>
    );
  }

  const uniqueExerciseIds = Array.from(new Set(sets.map((s) => s.exercise_id)));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Text style={[styles.backText, { color: theme.text }]}>← Back</Text>
      </Pressable>

      <Text style={[styles.title, { color: theme.text }]}>
        {planName} — {dayName}
      </Text>
      <Text style={[styles.meta, { color: theme.secondaryText }]}>
        {dayjs(session.started_at).format('MMMM D, YYYY')}
      </Text>
      <Text style={[styles.meta, { color: theme.secondaryText }]}>
        Duration: {formatDuration(session.duration_seconds)}
      </Text>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Exercises</Text>
        {uniqueExerciseIds.length === 0 ? (
          <Text style={[styles.meta, { color: theme.secondaryText }]}>
            No sets recorded.
          </Text>
        ) : (
          uniqueExerciseIds.map((exerciseId) => {
            const relatedSets = sets.filter((s) => s.exercise_id === exerciseId);
            return (
              <View
                key={exerciseId}
                style={[
                  styles.exerciseBox,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.exerciseName, { color: theme.text }]}>
                  {exercisesMap[exerciseId]?.name || 'Exercise'}
                </Text>
                {relatedSets.map((s) => (
                  <Text key={s.id} style={[styles.setText, { color: theme.secondaryText }]}>
                    Set {s.set_number}: {s.weight}kg × {s.reps}{' '}
                    {s.completed ? '' : '(incomplete)'}
                  </Text>
                ))}
              </View>
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Total Volume</Text>
        <Text style={[styles.volumeText, { color: theme.text }]}>
          {totalVolume.toLocaleString()} kg
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backButton: { marginBottom: 12 },
  backText: { fontSize: 16, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 6 },
  meta: { fontSize: 15, marginBottom: 2 },
  section: { marginTop: 22 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
  exerciseBox: { borderWidth: 1, padding: 14, borderRadius: 10, marginBottom: 10 },
  exerciseName: { fontSize: 16, fontWeight: '600', marginBottom: 6 },
  setText: { fontSize: 14, marginBottom: 2 },
  volumeText: { fontSize: 22, fontWeight: '700' },
  errorText: { fontSize: 16, marginBottom: 16, textAlign: 'center' },
  emptyTitle: { fontSize: 20, fontWeight: '600' },
});
