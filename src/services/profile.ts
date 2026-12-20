import { supabase } from '@/lib/supabase';
import type { Profile, ProfileUpdate } from '@/types/db';

const PROFILE_COLUMNS =
  'id, username, display_name, bio, avatar_url, age, height, weight, experience_level, goal, workout_days_per_week, workout_duration_min, equipment, account_status, created_at, updated_at';

export type ProfileResult = {
  data: Profile | null;
  error: string | null;
  errorCode?: string | null;
};

// Prevents concurrent INSERT races for the same user ID (e.g. AuthContext onAuthStateChange vs RegisterScreen).
const inFlightProfileEnsures = new Map<string, Promise<ProfileResult>>();

export async function fetchProfileById(userId: string): Promise<ProfileResult> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('[profileService] fetchProfileById error:', error);
    return {
      data: null,
      error: error.message || 'Failed to load profile.',
      errorCode: error.code ?? null,
    };
  }

  return { data: (data as Profile | null) ?? null, error: null };
}

export async function updateMyProfile(
  userId: string,
  updates: ProfileUpdate
): Promise<ProfileResult> {
  // Never include account_status in client updates (protected by trigger & RLS).
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) {
    console.error('[profileService] updateMyProfile error:', error);
    return {
      data: null,
      error: error.message || 'Failed to update profile.',
      errorCode: error.code ?? null,
    };
  }

  return { data: data as Profile, error: null };
}

export function ensureProfileExists(params: {
  id: string;
  username?: string;
  displayName?: string;
}): Promise<ProfileResult> {
  const inFlight = inFlightProfileEnsures.get(params.id);
  if (inFlight) {
    return inFlight;
  }

  const task = (async (): Promise<ProfileResult> => {
    const existing = await fetchProfileById(params.id);
    if (existing.error) {
      return existing;
    }
    if (existing.data) {
      return existing;
    }

    const rawBase = (params.username ?? `user_${params.id.slice(0, 8)}`)
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 30);
    const safeUsername = rawBase.length >= 3 ? rawBase : `user_${params.id.slice(0, 8)}`;
    const safeDisplayName = (params.displayName?.trim() || safeUsername).slice(0, 50);

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: params.id,
        username: safeUsername,
        display_name: safeDisplayName,
      })
      .select(PROFILE_COLUMNS)
      .single();

    if (error) {
      const details = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();

      // If a DB trigger or another request already created the row with this primary key,
      // re-fetch and return it instead of failing registration.
      if (error.code === '23505' && details.includes('profiles_pkey')) {
        const refetched = await fetchProfileById(params.id);
        if (refetched.data) {
          return refetched;
        }
      }

      console.error('[profileService] ensureProfileExists insert error:', {
        code: error.code,
        details: error.details,
        hint: error.hint,
        message: error.message,
      });

      if (error.code === '23505' && details.includes('username')) {
        return {
          data: null,
          error: 'Username is already taken.',
          errorCode: '23505',
        };
      }

      if (error.code === '23514') {
        return {
          data: null,
          error: 'Username contains invalid characters.',
          errorCode: '23514',
        };
      }

      return {
        data: null,
        error: error.message || 'Failed to create profile.',
        errorCode: error.code ?? null,
      };
    }

    return { data: data as Profile, error: null };
  })().finally(() => {
    inFlightProfileEnsures.delete(params.id);
  });

  inFlightProfileEnsures.set(params.id, task);
  return task;
}
