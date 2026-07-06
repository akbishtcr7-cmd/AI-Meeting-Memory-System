import { supabase } from '../lib/supabaseClient'
import api from '../utils/api'

// After Supabase confirms the credentials, ask the backend to find-or-create
// the matching Mongo profile (meetings/settings/notifications all hang off this).
// api.js automatically attaches the current Supabase access token to this request.
const syncProfile = async () => {
  const { data } = await api.post('/auth/sync')
  return data.data
}

const authService = {
  async register({ name, email, password }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    if (error) throw error

    // If email confirmation is required, there may be no session yet.
    if (!data.session) {
      throw new Error('Check your email to confirm your account, then sign in.')
    }
    return syncProfile()
  },

  async login({ email, password }) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return syncProfile()
  },

  async logout() {
    await supabase.auth.signOut()
    localStorage.removeItem('user')
  },

  // Restores a persisted Supabase session (e.g. after a page refresh) and re-syncs the profile.
  async restoreSession() {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return null
    return syncProfile()
  },

  async forgotPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  },

  async resetPassword(newPassword) {
    // Called on the /reset-password page after the user follows the emailed link
    // (Supabase places a recovery session in the URL/session automatically).
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  },

  async changePassword({ currentPassword, newPassword, email }) {
    // Re-verify the current password before allowing the change.
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    })
    if (verifyError) throw new Error('Current password is incorrect')

    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  },
}

export default authService
