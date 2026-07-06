import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'participant_added',
        'participant_removed',
        'file_uploaded',
        'summary_ready',
        'action_items_ready',
        'action_item_assigned',
        'meeting_updated',
        'general',
      ],
      default: 'general',
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, trim: true, maxlength: 1000 },
    meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting' },
    read: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true }
)

notificationSchema.index({ user: 1, createdAt: -1 })
notificationSchema.index({ user: 1, read: 1 })

export default mongoose.model('Notification', notificationSchema)
