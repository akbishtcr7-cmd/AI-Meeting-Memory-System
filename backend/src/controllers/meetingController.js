import Meeting from '../models/Meeting.js'
import { sendSuccess, sendError } from '../utils/sendResponse.js'
import { notifyUsersByEmail } from '../services/notificationService.js'

// A meeting is accessible to a user if they created it OR are listed as a participant.
const accessQuery = (user, extra = {}) => ({
  $or: [{ createdBy: user._id }, { participants: user.email?.toLowerCase() }],
  ...extra,
})

export const getMeetings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query
    const query = accessQuery(req.user)
    if (status) query.status = status
    if (search) query.$text = { $search: search }

    const [meetings, total] = await Promise.all([
      Meeting.find(query)
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Meeting.countDocuments(query),
    ])

    return sendSuccess(res, {
      meetings,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const getMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne(accessQuery(req.user, { _id: req.params.id }))
    if (!meeting) return sendError(res, 'Meeting not found', 404)
    return sendSuccess(res, meeting)
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const createMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.create({ ...req.body, createdBy: req.user._id })

    if (meeting.participants?.length) {
     notifyUsersByEmail({
  emails: meeting.participants,
  type: 'participant_added',
  title: 'Added to a meeting',
  message: `${req.user.name} added you to "${meeting.title}"`,
  meetingId: meeting._id,
  excludeUserId: req.user._id,
  meetingTitle: meeting.title,
  meetingDate: meeting.date,
  inviterName: req.user.name,
}).catch(() => {})
    }

    return sendSuccess(res, meeting, 'Meeting created', 201)
  } catch (err) {
    return sendError(res, err.message, 400)
  }
}

export const updateMeeting = async (req, res) => {
  try {
    // Only the creator can edit meeting details; participants have read/collaborate access.
    const existing = await Meeting.findOne({ _id: req.params.id, createdBy: req.user._id })
    if (!existing) return sendError(res, 'Meeting not found', 404)

    const previousParticipants = new Set(existing.participants || [])

    const meeting = await Meeting.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body,
      { new: true, runValidators: true }
    )

    const newlyAdded = (meeting.participants || []).filter(p => !previousParticipants.has(p))
    if (newlyAdded.length) {
      notifyUsersByEmail({
        emails: newlyAdded,
        type: 'participant_added',
        title: 'Added to a meeting',
        message: `${req.user.name} added you to "${meeting.title}"`,
        meetingId: meeting._id,
        excludeUserId: req.user._id,
      }).catch(() => {})
    }

    return sendSuccess(res, meeting, 'Meeting updated')
  } catch (err) {
    return sendError(res, err.message, 400)
  }
}

export const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id })
    if (!meeting) return sendError(res, 'Meeting not found', 404)
    return sendSuccess(res, null, 'Meeting deleted')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const searchMeetings = async (req, res) => {
  try {
    const { q, date, participants } = req.query
    const query = accessQuery(req.user)
    if (q) query.$text = { $search: q }
    if (date) query.date = { $gte: new Date(date) }
    if (participants) query.participants = { $in: participants.split(',') }

    const meetings = await Meeting.find(query).sort({ date: -1 }).limit(20).lean()
    return sendSuccess(res, meetings)
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const toggleActionItem = async (req, res) => {
  try {
    const meeting = await Meeting.findOne(accessQuery(req.user, { _id: req.params.id }))
    if (!meeting) return sendError(res, 'Meeting not found', 404)

    const item = meeting.actionItems.id(req.params.itemId)
    if (!item) return sendError(res, 'Action item not found', 404)

    item.completed = !item.completed
    item.completedAt = item.completed ? new Date() : undefined
    await meeting.save()
    return sendSuccess(res, meeting, 'Action item updated')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

// --- Participant management ---

export const addParticipant = async (req, res) => {
  try {
    const { email } = req.body
    if (!email) return sendError(res, 'Email is required', 400)
    const normalizedEmail = email.trim().toLowerCase()

    const meeting = await Meeting.findOne({ _id: req.params.id, createdBy: req.user._id })
    if (!meeting) return sendError(res, 'Meeting not found', 404)

    if (meeting.participants.includes(normalizedEmail)) {
      return sendError(res, 'Participant already added', 400)
    }

    meeting.participants.push(normalizedEmail)
    await meeting.save()

    notifyUsersByEmail({
      emails: [normalizedEmail],
      type: 'participant_added',
      title: 'Added to a meeting',
      message: `${req.user.name} added you to "${meeting.title}"`,
      meetingId: meeting._id,
      excludeUserId: req.user._id,
    }).catch(() => {})

    return sendSuccess(res, meeting, 'Participant added')
  } catch (err) {
    return sendError(res, err.message, 400)
  }
}

export const removeParticipant = async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email).toLowerCase()

    const meeting = await Meeting.findOne({ _id: req.params.id, createdBy: req.user._id })
    if (!meeting) return sendError(res, 'Meeting not found', 404)

    meeting.participants = meeting.participants.filter(p => p !== email)
    await meeting.save()

    notifyUsersByEmail({
      emails: [email],
      type: 'participant_removed',
      title: 'Removed from a meeting',
      message: `You were removed from "${meeting.title}"`,
      meetingId: meeting._id,
      excludeUserId: req.user._id,
    }).catch(() => {})

    return sendSuccess(res, meeting, 'Participant removed')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export { accessQuery }
