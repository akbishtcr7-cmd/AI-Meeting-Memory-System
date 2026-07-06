import express from 'express'
import {
  getProfile, updateProfile, uploadAvatar, setAvatarUrl,
  getSettings, updateSettings,
  getAllUsers, getUserStats, deleteUser
} from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'
import { adminOnly } from '../middleware/adminMiddleware.js'
import { uploadAvatar as avatarUpload } from '../middleware/uploadMiddleware.js'

const router = express.Router()

router.use(protect)

router.get('/profile', getProfile)
router.put('/profile', updateProfile)
router.post('/avatar', avatarUpload, uploadAvatar)
router.put('/avatar-url', setAvatarUrl)
router.get('/settings', getSettings)
router.put('/settings', updateSettings)

// Admin
router.get('/', adminOnly, getAllUsers)
router.get('/stats', adminOnly, getUserStats)
router.delete('/:id', adminOnly, deleteUser)

export default router
