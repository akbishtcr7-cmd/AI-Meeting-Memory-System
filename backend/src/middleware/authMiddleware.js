import User from '../models/User.js'
import supabaseAdmin from '../config/supabase.js'
import { sendError } from '../utils/sendResponse.js'
import logger from '../utils/logger.js'

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return sendError(res, 'Not authorized. No token.', 401)
    }
    const token = authHeader.split(' ')[1]

    if (!supabaseAdmin) {
      logger.error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_JWT_KEY.')
      return sendError(res, 'Authentication is not configured on the server', 500)
    }

    // Verify the token against Supabase Auth (this also confirms it hasn't expired/been revoked).
    const { data, error } = await supabaseAdmin.auth.getUser(token)
    if (error || !data?.user) {
      return sendError(res, 'Not authorized', 401)
    }

    const supabaseUser = data.user
    const email = supabaseUser.email?.toLowerCase()
    const name = supabaseUser.user_metadata?.name || supabaseUser.user_metadata?.full_name || email?.split('@')[0]

    // Find (or create) the local profile that the rest of the app's data (meetings,
    // notifications, settings) is linked to via ObjectId.
    let user = await User.findOne({ supabaseId: supabaseUser.id }).select('+supabaseId')
    if (!user) {
      // Might already exist from before the Supabase migration, matched by email.
      user = await User.findOne({ email }).select('+supabaseId')
      if (user) {
        user.supabaseId = supabaseUser.id
        await user.save({ validateBeforeSave: false })
      }
    }
    if (!user) {
      user = await User.create({ supabaseId: supabaseUser.id, email, name: name || 'New User' })
    }

    if (!user.isActive) return sendError(res, 'Account deactivated', 403)

    req.user = user
    req.supabaseUser = supabaseUser
    next()
  } catch (err) {
    logger.error(`Auth error: ${err.message}`)
    return sendError(res, 'Not authorized', 401)
  }
}
