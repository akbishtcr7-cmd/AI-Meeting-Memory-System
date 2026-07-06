import { sendSuccess } from '../utils/sendResponse.js'

// Called by the frontend right after a Supabase sign-in/sign-up succeeds.
// The `protect` middleware has already verified the Supabase access token and
// found-or-created the matching local Mongo profile (req.user), so we just return it.
export const syncProfile = async (req, res) => {
  return sendSuccess(res, req.user, 'Profile synced')
}
