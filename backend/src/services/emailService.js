import { Resend } from 'resend'
import logger from '../utils/logger.js'

const { RESEND_API_KEY, EMAIL_FROM, CLIENT_URL } = process.env

let resend = null

if (RESEND_API_KEY) {
  resend = new Resend(RESEND_API_KEY)
} else {
  logger.warn('Email is not configured. Set RESEND_API_KEY (and EMAIL_FROM) to enable outgoing emails.')
}

// Low-level sender. Never throws into request handlers — callers decide whether
// a failed email should be logged-and-ignored (typical for background notifications).
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!resend) {
    logger.warn(`Email not sent (Resend not configured): "${subject}" -> ${to}`)
    return null
  }

  const { data, error } = await resend.emails.send({
    from: EMAIL_FROM || 'MeetMind <onboarding@resend.dev>',
    to,
    subject,
    html,
    text,
  })

  if (error) {
    logger.error(`Resend failed to send "${subject}" to ${to}: ${error.message || JSON.stringify(error)}`)
    throw new Error(error.message || 'Failed to send email')
  }

  return data
}

// Invite email sent to a participant when they're added to a meeting.
export const sendMeetingInviteEmail = async ({ to, meetingTitle, meetingDate, inviterName, meetingId }) => {
  const link = `${(CLIENT_URL || 'http://localhost:3000').replace(/\/+$/, '')}/meetings/${meetingId}`
  const formattedDate = meetingDate
    ? new Date(meetingDate).toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })
    : null

  const subject = `You've been added to "${meetingTitle}"`

  const html = `
    <div style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
      <h2 style="margin-bottom: 4px; font-size: 20px;">You're invited to a meeting</h2>
      <p style="color: #555; font-size: 14px; line-height: 1.5;">
        ${inviterName ? `<strong>${inviterName}</strong> added` : "You've been added"} you as a participant on MeetMind.
      </p>
      <div style="background: #f5f5f7; border-radius: 10px; padding: 16px 20px; margin: 20px 0;">
        <p style="margin: 0 0 6px; font-size: 16px; font-weight: 600;">${meetingTitle}</p>
        ${formattedDate ? `<p style="margin: 0; color: #555; font-size: 14px;">${formattedDate}</p>` : ''}
      </div>
      <a href="${link}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 22px; border-radius: 8px; font-weight: 600; font-size: 14px;">
        View meeting
      </a>
      <p style="color: #999; font-size: 12px; margin-top: 28px; line-height: 1.5;">
        Sign in to MeetMind to see the agenda, shared documents, and AI-generated summary for this meeting.
      </p>
    </div>
  `

  const text = `${inviterName ? `${inviterName} added` : "You've been added"} you to "${meetingTitle}"${
    formattedDate ? ` on ${formattedDate}` : ''
  }. View it here: ${link}`

  return sendEmail({ to, subject, html, text })
}

export default { sendEmail, sendMeetingInviteEmail }