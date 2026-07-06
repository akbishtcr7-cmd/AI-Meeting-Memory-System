import Meeting from '../models/Meeting.js'
import cloudinary from '../config/cloudinary.js'
import { sendSuccess, sendError } from '../utils/sendResponse.js'
import { extractTextFromFile } from '../services/fileExtractionService.js'
import { notifyUsersByEmail } from '../services/notificationService.js'

export const uploadMeetingFile = async (req, res) => {
  try {
    if (!req.file) return sendError(res, 'No file provided', 400)

    const meeting = await Meeting.findOne({
      _id: req.params.meetingId,
      $or: [{ createdBy: req.user._id }, { participants: req.user.email?.toLowerCase() }],
    })
    if (!meeting) return sendError(res, 'Meeting not found', 404)

    // Try to pull readable text out of documents (PDF/DOCX/TXT) so the AI
    // assistant can answer questions using their content. Never blocks the upload.
    const extractedText = await extractTextFromFile({
      url: req.file.path,
      mimetype: req.file.mimetype,
      originalName: req.file.originalname,
      publicId: req.file.filename,
    })

    meeting.files.push({
      url: req.file.path,
      publicId: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
      extractedText: extractedText || undefined,
      aiIndexed: !!extractedText,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    })
    await meeting.save()

    // Let other participants know a new file landed, so they can review it too.
    if (meeting.participants?.length) {
      notifyUsersByEmail({
        emails: meeting.participants,
        type: 'file_uploaded',
        title: 'New file added to a meeting',
        message: `${req.user.name} uploaded "${req.file.originalname}" to "${meeting.title}"`,
        meetingId: meeting._id,
        excludeUserId: req.user._id,
      }).catch(() => {})
    }

    return sendSuccess(res, { url: req.file.path, meeting, aiIndexed: !!extractedText }, 'File uploaded')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}

export const deleteFile = async (req, res) => {
  try {
    await cloudinary.uploader.destroy(req.params.publicId)
    return sendSuccess(res, null, 'File deleted')
  } catch (err) {
    return sendError(res, err.message, 500)
  }
}
