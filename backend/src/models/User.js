import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema(
  {
    // Links this profile to the Supabase auth.users record. Optional/sparse so
    // existing rows created before the Supabase migration remain valid.
    supabaseId: { type: String, unique: true, sparse: true, index: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // No longer required: Supabase Auth owns credentials now. Kept for any
    // legacy accounts created before the migration.
    password: { type: String, minlength: 8, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    avatar: { type: String, default: null },
    avatarPublicId: { type: String, default: null },
    refreshToken: { type: String, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    isActive: { type: Boolean, default: true },
    settings: {
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      emailNotifications: { type: Boolean, default: true },
      notifyOnParticipantAdd: { type: Boolean, default: true },
      notifyOnFileUpload: { type: Boolean, default: true },
      notifyOnActionItem: { type: Boolean, default: true },
      notifyOnSummaryReady: { type: Boolean, default: true },
      aiAutoSummary: { type: Boolean, default: false },
      language: { type: String, default: 'en' },
    },
  },
  { timestamps: true }
)

// Hash password before save (only relevant for legacy/local-password accounts)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false
  return bcrypt.compare(candidatePassword, this.password)
}

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject()
  delete obj.password
  delete obj.refreshToken
  delete obj.passwordResetToken
  delete obj.passwordResetExpires
  return obj
}

export default mongoose.model('User', userSchema)
