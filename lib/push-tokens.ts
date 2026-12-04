import { supabase } from '@/lib/supabase';

// The Expo push token registered for this device in the current session.
let registeredToken: string | null = null;

/** Save this device's push token for the signed-in user (moves it from any previous user). */
export async function registerPushToken(token: string, platform: 'ios' | 'android') {
  const { error } = await supabase.rpc('register_push_token', {
    p_token: token,
    p_platform: platform,
  });
  if (!error) {
    registeredToken = token;
  }
  return { error };
}

/**
 * Remove this device's push token so it stops receiving web-unlock requests.
 * Must run while the session is still valid (before supabase.auth.signOut()).
 */
export async function unregisterPushToken() {
  const token = registeredToken;
  if (!token) return;
  registeredToken = null;

  const { error } = await supabase.from('push_tokens').delete().eq('token', token);
  if (error) {
    console.warn('[PushTokens] Failed to remove push token on sign-out:', error.message);
  }
}
