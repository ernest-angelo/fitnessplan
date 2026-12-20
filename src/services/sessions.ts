import { supabase } from '@/lib/supabase';
import type { WorkoutSessionRow, WorkoutSetRow } from '@/types/db';
import type { ProgressStats, RecentWorkout } from '@/types/progress';
import dayjs from 'dayjs';

export async function fetchInProgressSessionsByPlan(
  userId: string,
  planId: string
): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from('workout_sessions')
    .select('id, workout_day_id')
    .eq('user_id', userId)
    .eq('workout_plan_id', planId)
    .eq('status', 'IN_PROGRESS');

  if (error) {
    console.error('[sessionsService] fetchInProgressSessionsByPlan error:', error);
    return {};
  }

  const map: Record<string, string> = {};
  for (const row of data ?? []) {
    if (row.workout_day_id) {
      map[row.workout_day_id as string] = row.id as string;
    }
  }
  return map;
}

export async function fetchProgressStats(
  userId: string
): Promise<{ data: ProgressStats; error: string | null }> {
  const emptyStats: ProgressStats = {
    totalWorkouts: 0,
    totalDurationSeconds: 0,
    totalVolumeKg: 0,
    totalSets: 0,
    currentStreakDays: 0,
    recentWorkouts: [],
  };

  const { data: sessionsData, error: sessionsError } = await supabase
    .from('workout_sessions')
    .select('id, user_id, workout_plan_id, workout_day_id, started_at, completed_at, duration_seconds, status')
    .eq('user_id', userId)
    .eq('status', 'COMPLETED')
    .order('started_at', { ascending: false });

  if (sessionsError) {
    console.error('[sessionsService] fetchProgressStats sessions error:', sessionsError);
    return { data: emptyStats, error: sessionsError.message || 'Failed to load workout progress.' };
  }

  const sessions = (sessionsData ?? []) as WorkoutSessionRow[];
  if (sessions.length === 0) {
    return { data: emptyStats, error: null };
  }

  const sessionIds = sessions.map((s) => s.id);
  const planIds = Array.from(
    new Set(sessions.map((s) => s.workout_plan_id).filter((id): id is string => id !== null))
  );
  const dayIds = Array.from(
    new Set(sessions.map((s) => s.workout_day_id).filter((id): id is string => id !== null))
  );

  const [setsResult, plansResult, daysResult] = await Promise.all([
    supabase
      .from('workout_sets')
      .select('id, session_id, exercise_id, set_number, weight, reps, completed')
      .in('session_id', sessionIds)
      .eq('completed', true),
    planIds.length > 0
      ? supabase.from('workout_plans').select('id, name').in('id', planIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }>, error: null }),
    dayIds.length > 0
      ? supabase.from('workout_plan_days').select('id, name').in('id', dayIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }>, error: null }),
  ]);

  if (setsResult.error) {
    console.error('[sessionsService] fetchProgressStats sets error:', setsResult.error);
  }

  const planNameById: Record<string, string> = {};
  for (const p of plansResult.data ?? []) {
    planNameById[p.id as string] = p.name as string;
  }

  const dayNameById: Record<string, string> = {};
  for (const d of daysResult.data ?? []) {
    dayNameById[d.id as string] = d.name as string;
  }

  const completedSets = (setsResult.data ?? []) as WorkoutSetRow[];
  let totalVolumeKg = 0;
  for (const s of completedSets) {
    const w = Number(s.weight ?? 0);
    const r = Number(s.reps ?? 0);
    if (Number.isFinite(w) && Number.isFinite(r)) {
      totalVolumeKg += w * r;
    }
  }

  const totalDurationSeconds = sessions.reduce((sum, s) => {
    if (typeof s.duration_seconds === 'number' && Number.isFinite(s.duration_seconds)) {
      return sum + Math.max(0, s.duration_seconds);
    }
    if (s.completed_at) {
      const diff = Math.floor((Date.parse(s.completed_at) - Date.parse(s.started_at)) / 1000);
      return sum + (Number.isFinite(diff) ? Math.max(0, diff) : 0);
    }
    return sum;
  }, 0);

  // Calculate consecutive-day streak ending today or yesterday
  const uniqueDays = Array.from(
    new Set(sessions.map((s) => dayjs(s.started_at).format('YYYY-MM-DD')))
  ).sort((a, b) => (a > b ? -1 : 1));

  let currentStreakDays = 0;
  if (uniqueDays.length > 0) {
    const today = dayjs().format('YYYY-MM-DD');
    const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
    if (uniqueDays[0] === today || uniqueDays[0] === yesterday) {
      let expected = dayjs(uniqueDays[0]);
      for (const dayStr of uniqueDays) {
        if (dayStr === expected.format('YYYY-MM-DD')) {
          currentStreakDays += 1;
          expected = expected.subtract(1, 'day');
        } else {
          break;
        }
      }
    }
  }

  const recentWorkouts: RecentWorkout[] = sessions.slice(0, 10).map((s) => ({
    id: s.id,
    planName: s.workout_plan_id ? (planNameById[s.workout_plan_id] ?? 'Deleted Plan') : 'Deleted Plan',
    dayName: s.workout_day_id ? (dayNameById[s.workout_day_id] ?? 'Deleted Day') : 'Deleted Day',
    startedAt: s.started_at,
    durationSeconds: s.duration_seconds ?? 0,
  }));

  return {
    data: {
      totalWorkouts: sessions.length,
      totalDurationSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      totalSets: completedSets.length,
      currentStreakDays,
      recentWorkouts,
    },
    error: null,
  };
}
