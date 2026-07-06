import Notification from '../models/Notification.js'
import { sendSuccess, sendError } from '../utils/sendResponse.js'

export const getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query
    const query = { user: req.user._id }
    if (unreadOnly === 'true') query.read = false

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate('meeting', 'title')
        .lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ])

    return sendSuccess(res, {
      notifications,
      unreadCount,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false })
    return sendSuccess(res, { unreadCount })
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true, readAt: new Date() },
      { new: true }
    )
    if (!notification) return sendError(res, 'Notification not found', 404)
    return sendSuccess(res, notification, 'Notification marked as read')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, read: false },
      { read: true, readAt: new Date() }
    )
    return sendSuccess(res, null, 'All notifications marked as read')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id })
    if (!notification) return sendError(res, 'Notification not found', 404)
    return sendSuccess(res, null, 'Notification deleted')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const clearAllNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user._id, read: true })
    return sendSuccess(res, null, 'Read notifications cleared')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}
