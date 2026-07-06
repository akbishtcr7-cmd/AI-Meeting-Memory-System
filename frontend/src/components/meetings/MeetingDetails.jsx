import { FiCalendar, FiFileText, FiPaperclip, FiFile, FiImage, FiFilm, FiMusic, FiCpu } from 'react-icons/fi'
import { formatDateTime, formatFileSize } from '../../utils/helpers'
import { STATUS_COLORS } from '../../utils/constants'

const getFileIcon = (fileType = '') => {
  if (fileType.startsWith('image/')) return FiImage
  if (fileType.startsWith('video/')) return FiFilm
  if (fileType.startsWith('audio/')) return FiMusic
  return FiFile
}

export default function MeetingDetails({ meeting }) {
  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <span className={`badge ${STATUS_COLORS[meeting.status] || 'bg-white/10 text-slate-400'}`}>
          {meeting.status?.replace('_', ' ')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2.5 text-slate-400">
          <FiCalendar size={15} className="text-brand-400 flex-shrink-0" />
          <span>{formatDateTime(meeting.date)}</span>
        </div>
      </div>

      {meeting.description && (
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FiFileText size={12} /> Description
          </h4>
          <p className="text-slate-400 text-sm leading-relaxed">{meeting.description}</p>
        </div>
      )}

      {meeting.files?.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FiPaperclip size={12} /> Documents & Files
          </h4>
          <div className="space-y-2">
            {meeting.files.map((file, i) => {
              const Icon = getFileIcon(file.fileType)
              return (
                <a
                  key={i}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-sm text-slate-300"
                >
                  <Icon size={15} className="text-slate-500 flex-shrink-0" />
                  <span className="truncate flex-1">{file.originalName || file.url.split('/').pop()}</span>
                  {file.size && <span className="text-xs text-slate-600 shrink-0">{formatFileSize(file.size)}</span>}
                  {file.aiIndexed && (
                    <span
                      title="This document's content is available to the AI assistant"
                      className="badge bg-accent-500/10 text-accent-400 shrink-0 flex items-center gap-1"
                    >
                      <FiCpu size={10} /> AI-ready
                    </span>
                  )}
                </a>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
