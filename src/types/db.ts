// src/types/db.ts
// Strict TypeScript definitions mirroring fitness_ecosystem_final_schema.sql

export enum ExperienceLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

export enum FitnessGoal {
  MUSCLE_GAIN = 'MUSCLE_GAIN',
  FAT_LOSS = 'FAT_LOSS',
  STRENGTH = 'STRENGTH',
  ENDURANCE = 'ENDURANCE',
  GENERAL_FITNESS = 'GENERAL_FITNESS',
}

export enum PlanVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
}

export enum SessionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  ABANDONED = 'ABANDONED',
}

export enum MuscleGroup {
  CHEST = 'CHEST',
  BACK = 'BACK',
  SHOULDERS = 'SHOULDERS',
  ARMS = 'ARMS',
  LEGS = 'LEGS',
  CORE = 'CORE',
  FULL_BODY = 'FULL_BODY',
}

export enum EquipmentType {
  BARBELL = 'BARBELL',
  DUMBBELL = 'DUMBBELL',
  MACHINE = 'MACHINE',
  CABLE = 'CABLE',
  BODYWEIGHT = 'BODYWEIGHT',
  KETTLEBELL = 'KETTLEBELL',
  BANDS = 'BANDS',
  BENCH = 'BENCH',
  SMITH_MACHINE = 'SMITH_MACHINE',
  OTHER = 'OTHER',
}

export enum VerificationType {
  TRAINER = 'TRAINER',
  ATHLETE = 'ATHLETE',
  CREATOR = 'CREATOR',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  experience_level: ExperienceLevel;
  goal: FitnessGoal;
  workout_days_per_week: number | null;
  workout_duration_min: number | null;
  equipment: EquipmentType[];
  account_status: AccountStatus;
  created_at: string;
  updated_at: string;
}

export type ProfileUpdate = Partial<
  Pick<
    Profile,
    | 'display_name'
    | 'bio'
    | 'avatar_url'
    | 'age'
    | 'height'
    | 'weight'
    | 'experience_level'
    | 'goal'
    | 'workout_days_per_week'
    | 'workout_duration_min'
    | 'equipment'
  >
>;

export interface ExerciseRow {
  id: string;
  name: string;
  description: string | null;
  muscle_group: MuscleGroup;
  equipment: EquipmentType[];
  instructions: string | null;
  created_at: string;
}

export interface WorkoutPlanRow {
  id: string;
  owner_id: string;
  source_plan_id: string | null;
  name: string;
  description: string | null;
  goal: FitnessGoal;
  difficulty: ExperienceLevel;
  visibility: PlanVisibility;
  created_at: string;
  updated_at: string;
}

export interface WorkoutPlanDayRow {
  id: string;
  workout_plan_id: string;
  name: string;
  day_number: number;
  created_at: string;
}

export interface WorkoutExerciseRow {
  id: string;
  workout_day_id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps: number;
  rest_seconds: number;
  notes: string | null;
  created_at: string;
}

export interface WorkoutSessionRow {
  id: string;
  user_id: string;
  workout_plan_id: string | null;
  workout_day_id: string | null;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  status: SessionStatus;
  created_at?: string;
}

export interface WorkoutSetRow {
  id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  weight: number;
  reps: number;
  completed: boolean;
  created_at?: string;
}

export function formatEnumLabel(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
