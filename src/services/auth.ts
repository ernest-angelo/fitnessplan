import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export async function getCurrentUser(): Promise<User | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) {
    console.error('[authService] getUser error:', error);
    return null;
  }
  return user;
}

export async function signOutUser(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('[authService] signOut error:', error);
    return { error: error.message || 'Failed to log out.' };
  }
  return { error: null };
}
