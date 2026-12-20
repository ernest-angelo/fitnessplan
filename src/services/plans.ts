import { supabase } from '@/lib/supabase';
import type { ExperienceLevel, FitnessGoal, PlanVisibility } from '@/types/db';
import type { WorkoutPlan } from '@/types/workout';

export async function fetchMyWorkoutPlans(
  userId: string
): Promise<{ data: WorkoutPlan[]; error: string | null }> {
  const { data, error } = await supabase
    .from('workout_plans')
    .select('id, owner_id, source_plan_id, name, description, goal, difficulty, visibility, created_at, updated_at')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[plansService] fetchMyWorkoutPlans error:', error);
    return { data: [], error: error.message || 'Failed to load workout plans.' };
  }

  return { data: (data as WorkoutPlan[]) ?? [], error: null };
}

export async function fetchWorkoutPlanDetail(
  planId: string
): Promise<{ data: WorkoutPlan | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workout_plans')
    .select(
      `id, owner_id, source_plan_id, name, description, goal, difficulty, visibility, created_at, updated_at,
       workout_plan_days (
         id, name, day_number,
         workout_exercises (
           id, exercise_id, order_index, target_sets, target_reps, rest_seconds, notes,
           exercises ( id, name, muscle_group )
         )
       )`
    )
    .eq('id', planId)
    .maybeSingle();

  if (error) {
    console.error('[plansService] fetchWorkoutPlanDetail error:', error);
    return { data: null, error: error.message || 'Failed to load workout plan.' };
  }

  if (!data) {
    return { data: null, error: null };
  }

  const plan = data as unknown as WorkoutPlan;
  if (plan.workout_plan_days) {
    plan.workout_plan_days.sort((a, b) => a.day_number - b.day_number);
    for (const day of plan.workout_plan_days) {
      day.workout_exercises = (day.workout_exercises ?? []).sort(
        (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
      );
    }
  }

  return { data: plan, error: null };
}

export async function createWorkoutPlan(params: {
  ownerId: string;
  name: string;
  description: string | null;
  goal: FitnessGoal;
  difficulty: ExperienceLevel;
  visibility: PlanVisibility;
}): Promise<{ id: string | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workout_plans')
    .insert({
      owner_id: params.ownerId,
      name: params.name.trim(),
      description: params.description?.trim() || null,
      goal: params.goal,
      difficulty: params.difficulty,
      visibility: params.visibility,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[plansService] createWorkoutPlan error:', error);
    return { id: null, error: error?.message || 'Failed to create workout plan.' };
  }

  return { id: data.id as string, error: null };
}

export async function updateWorkoutPlan(params: {
  planId: string;
  ownerId: string;
  name: string;
  description: string | null;
  goal: FitnessGoal;
  difficulty: ExperienceLevel;
  visibility: PlanVisibility;
}): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_plans')
    .update({
      name: params.name.trim(),
      description: params.description?.trim() || null,
      goal: params.goal,
      difficulty: params.difficulty,
      visibility: params.visibility,
    })
    .eq('id', params.planId)
    .eq('owner_id', params.ownerId);

  if (error) {
    console.error('[plansService] updateWorkoutPlan error:', error);
    return { error: error.message || 'Failed to update workout plan.' };
  }

  return { error: null };
}

export async function deleteWorkoutPlan(
  planId: string,
  ownerId: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_plans')
    .delete()
    .eq('id', planId)
    .eq('owner_id', ownerId);

  if (error) {
    console.error('[plansService] deleteWorkoutPlan error:', error);
    return { error: error.message || 'Failed to delete workout plan.' };
  }

  return { error: null };
}

export async function copyWorkoutPlan(
  sourcePlan: WorkoutPlan,
  ownerId: string
): Promise<{ id: string | null; error: string | null }> {
  const { data: newPlan, error: planError } = await supabase
    .from('workout_plans')
    .insert({
      owner_id: ownerId,
      source_plan_id: sourcePlan.id,
      name: `${sourcePlan.name} (Copy)`.slice(0, 100),
      description: sourcePlan.description,
      goal: sourcePlan.goal,
      difficulty: sourcePlan.difficulty,
      visibility: 'PRIVATE' as PlanVisibility,
    })
    .select('id')
    .single();

  if (planError || !newPlan) {
    console.error('[plansService] copyWorkoutPlan plan error:', planError);
    return { id: null, error: planError?.message || 'Failed to copy workout plan.' };
  }

  const newPlanId = newPlan.id as string;
  const days = sourcePlan.workout_plan_days ?? [];

  for (const day of days) {
    const { data: newDay, error: dayError } = await supabase
      .from('workout_plan_days')
      .insert({
        workout_plan_id: newPlanId,
        name: day.name,
        day_number: day.day_number,
      })
      .select('id')
      .single();

    if (dayError || !newDay) {
      console.error('[plansService] copyWorkoutPlan day error:', dayError);
      return { id: newPlanId, error: dayError?.message || 'Plan copied partially (day failed).' };
    }

    const exercises = day.workout_exercises ?? [];
    if (exercises.length > 0) {
      const rows = exercises.map((we, idx) => ({
        workout_day_id: newDay.id as string,
        exercise_id: we.exercise_id,
        order_index: we.order_index ?? idx,
        target_sets: we.target_sets,
        target_reps: we.target_reps,
        rest_seconds: we.rest_seconds,
        notes: we.notes,
      }));

      const { error: exError } = await supabase.from('workout_exercises').insert(rows);
      if (exError) {
        console.error('[plansService] copyWorkoutPlan exercises error:', exError);
        return { id: newPlanId, error: exError.message || 'Plan copied partially (exercises failed).' };
      }
    }
  }

  return { id: newPlanId, error: null };
}

export async function deleteWorkoutDay(dayId: string): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_plan_days')
    .delete()
    .eq('id', dayId);

  if (error) {
    console.error('[plansService] deleteWorkoutDay error:', error);
    return { error: error.message || 'Failed to delete workout day.' };
  }

  return { error: null };
}

export async function removeWorkoutExercise(
  workoutExerciseId: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_exercises')
    .delete()
    .eq('id', workoutExerciseId);

  if (error) {
    console.error('[plansService] removeWorkoutExercise error:', error);
    return { error: error.message || 'Failed to remove exercise.' };
  }

  return { error: null };
}
