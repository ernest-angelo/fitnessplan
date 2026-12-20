import { supabase } from '@/lib/supabase';
import type { ExerciseRow, MuscleGroup } from '@/types/db';

export async function fetchExerciseCatalog(params?: {
  search?: string;
  muscleGroup?: MuscleGroup | null;
}): Promise<{ data: ExerciseRow[]; error: string | null }> {
  let query = supabase
    .from('exercises')
    .select('id, name, description, muscle_group, equipment, instructions, created_at')
    .order('name', { ascending: true });

  if (params?.muscleGroup) {
    query = query.eq('muscle_group', params.muscleGroup);
  }

  if (params?.search?.trim()) {
    query = query.ilike('name', `%${params.search.trim()}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[exercisesService] fetchExerciseCatalog error:', error);
    return { data: [], error: error.message || 'Failed to load exercises.' };
  }

  return { data: (data as ExerciseRow[]) ?? [], error: null };
}
