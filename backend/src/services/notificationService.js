import User from '../models/User.js'
import Notification from '../models/Notification.js'
import logger from '../utils/logger.js'
import { sendMeetingInviteEmail } from './emailService.js'

// Notification types that should also trigger a real email, not just an in-app one.
const EMAIL_ENABLED_TYPES = new Set(['participant_added'])

// Maps a notification type to the user settings flag that gates it.
// If a type isn't in this map, the notification is always created.
const SETTING_FOR_TYPE = {
  participant_added: 'notifyOnParticipantAdd',
  participant_removed: 'notifyOnParticipantAdd',
  file_uploaded: 'notifyOnFileUpload',
  summary_ready: 'notifyOnSummaryReady',
  action_items_ready: 'notifyOnSummaryReady',
  action_item_assigned: 'notifyOnActionItem',
}

export const createNotification = async ({ userId, type = 'general', title, message, meetingId }) => {
  try {
    return await Notification.create({
      user: userId,
      type,
      title,
      message,
      meeting: meetingId || undefined,
    })
  } catch (err) {
    logger.error(`Failed to create notification: ${err.message}`)
    return null
  }
}

/**
 * Notify a set of users (found by email) about an event on a meeting,
 * skipping the user who triggered the action and respecting their settings.
 */
export const notifyUsersByEmail = async ({
  emails = [],
  type,
  title,
  message,
  meetingId,
  excludeUserId,
  // Extra context used only for building the invite email (participant_added).
  meetingTitle,
  meetingDate,
  inviterName,
}) => {
  const uniqueEmails = [...new Set((emails || []).filter(Boolean).map(e => e.toLowerCase()))]
  if (uniqueEmails.length === 0) return []

  const users = await User.find({ email: { $in: uniqueEmails }, isActive: true })
  const settingKey = SETTING_FOR_TYPE[type]

  const targets = users.filter(u => {
    if (excludeUserId && u._id.toString() === excludeUserId.toString()) return false
    if (settingKey && u.settings && u.settings[settingKey] === false) return false
    return true
  })

  // Some invited emails may not have a MeetMind account yet — invite them directly too,
  // since they still need to know they've been added to the meeting. Compare against
  // ALL matched users here (not just `targets`), so someone filtered out by
  // excludeUserId or a notification-preference setting is correctly recognized as
  // "registered" and doesn't get double-classified as unregistered and emailed anyway.
  const registeredEmails = new Set(users.map(u => u.email))
  const targetEmails = new Set(targets.map(u => u.email))
  const unregisteredEmails = uniqueEmails.filter(e => !registeredEmails.has(e))

  if (EMAIL_ENABLED_TYPES.has(type)) {
    const recipientEmails = [...targetEmails, ...unregisteredEmails]
    recipientEmails.forEach(email => {
      sendMeetingInviteEmail({
        to: email,
        meetingTitle: meetingTitle || title,
        meetingDate,
        inviterName,
        meetingId,
      }).catch(err => logger.error(`Failed to send invite email to ${email}: ${err.message}`))
    })
  }

  return Promise.all(
    targets.map(u => createNotification({ userId: u._id, type, title, message, meetingId }))
  )
}

export default { createNotification, notifyUsersByEmail }