import { supabaseClient } from './supabaseClient.js';
import { showToast } from './ui.js';

// Sign up new user
export async function signUp(email, password, fullName) {
  try {
    // Sign up user with metadata (trigger will create profile automatically)
    const { data: authData, error: authError } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (authError) throw authError;

    if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
      showToast('This email is already registered. Please sign in instead.', 'warning');
      return { success: false, error: 'Email already exists' };
    }

    showToast('Account created! Check your email to confirm, or disable email confirmation in Supabase settings.', 'success');
    return { success: true, user: authData.user };
  } catch (error) {
    console.error('Sign up error:', error);
    showToast(error.message || 'Failed to create account', 'error');
    return { success: false, error };
  }
}

// Sign in user
export async function signIn(email, password) {
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    showToast('Signed in successfully!', 'success');
    return { success: true, user: data.user };
  } catch (error) {
    console.error('Sign in error:', error);
    let message = error.message || 'Failed to sign in';
    
    if (message.includes('Invalid login credentials')) {
      message = 'Invalid email or password. If you just signed up, please confirm your email first or disable email confirmation in Supabase.';
    } else if (message.includes('Email not confirmed')) {
      message = 'Please confirm your email before signing in, or disable email confirmation in Supabase settings.';
    }
    
    showToast(message, 'error');
    return { success: false, error };
  }
}

// Sign out user
export async function signOut() {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;

    showToast('Signed out successfully!', 'success');
    window.location.href = '/index.html';
    return { success: true };
  } catch (error) {
    console.error('Sign out error:', error);
    showToast(error.message || 'Failed to sign out', 'error');
    return { success: false, error };
  }
}

// Get current session
export async function getSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  return session;
}

// Listen to auth state changes
export function onAuthStateChange(callback) {
  return supabaseClient.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
}

// Update user profile
export async function updateProfile(userId, updates) {
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    showToast('Profile updated successfully!', 'success');
    return { success: true, data };
  } catch (error) {
    console.error('Update profile error:', error);
    showToast(error.message || 'Failed to update profile', 'error');
    return { success: false, error };
  }
}
