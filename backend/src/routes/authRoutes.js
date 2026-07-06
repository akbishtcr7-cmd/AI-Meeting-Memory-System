import express from 'express'
import { syncProfile } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

// Frontend calls this once right after supabase.auth.signIn/signUp succeeds,
// sending the Supabase access token as a Bearer header.
router.post('/sync', protect, syncProfile)

export default router
