import type { ExperienceLevel, FitnessGoal, MuscleGroup, PlanVisibility } from '@/types/db';

export type ExerciseSummary = {
  id: string;
  name: string;
  muscle_group?: MuscleGroup;
};

export type WorkoutExercise = {
  id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps: number;
  rest_seconds: number;
  notes: string | null;
  exercises: ExerciseSummary | null;
};

export type WorkoutPlanDay = {
  id: string;
  name: string;
  day_number: number;
  workout_exercises: WorkoutExercise[];
};

export type WorkoutPlan = {
  id: string;
  owner_id?: string;
  source_plan_id?: string | null;
  name: string;
  description: string | null;
  goal: FitnessGoal;
  difficulty: ExperienceLevel;
  visibility: PlanVisibility;
  created_at?: string;
  updated_at?: string;
  workout_plan_days?: WorkoutPlanDay[];
};
