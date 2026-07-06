import { useForm } from 'react-hook-form'
import { useEffect, useState } from 'react'
import { FiPaperclip, FiX, FiFile } from 'react-icons/fi'
import Button from '../common/Button'
import { formatFileSize } from '../../utils/helpers'

const STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled']

export default function MeetingForm({ onSubmit, initialData, isLoading }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [files, setFiles] = useState([])

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files || [])
    setFiles(prev => [...prev, ...selected])
    e.target.value = '' // allow re-selecting the same file if removed and re-added
  }

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  useEffect(() => {
    if (initialData) {
      reset({
        ...initialData,
        date: initialData.date ? new Date(initialData.date).toISOString().slice(0, 16) : '',
        participants: initialData.participants?.join(', ') || '',
      })
    }
  }, [initialData, reset])

  const handleFormSubmit = (data) => {
    onSubmit(
      {
        ...data,
        participants: data.participants ? data.participants.split(',').map(p => p.trim()).filter(Boolean) : [],
      },
      files
    )
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <label className="label">Title *</label>
        <input
          {...register('title', { required: 'Title is required' })}
          placeholder="Q4 Planning Meeting"
          className={`input-field ${errors.title ? 'border-red-500/50' : ''}`}
        />
        {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title.message}</p>}
      </div>

      <div>
        <label className="label">Description</label>
        <textarea
          {...register('description')}
          rows={3}
          placeholder="What is this meeting about?"
          className="input-field resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Date & Time *</label>
          <input
            {...register('date', { required: 'Date is required' })}
            type="datetime-local"
            className={`input-field ${errors.date ? 'border-red-500/50' : ''}`}
          />
          {errors.date && <p className="text-red-400 text-xs mt-1">{errors.date.message}</p>}
        </div>
        <div>
          <label className="label">Status</label>
          <select {...register('status')} className="input-field">
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s} className="bg-dark-800">
                {s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Participants (comma-separated emails)</label>
        <input
          {...register('participants')}
          placeholder="alice@company.com, bob@company.com"
          className="input-field"
        />
      </div>

      <div>
        <label className="label">Documents</label>
        <label className="flex items-center justify-center gap-2 border border-dashed border-white/15 rounded-lg py-3 text-sm text-slate-400 hover:border-white/30 hover:text-slate-300 cursor-pointer transition-colors">
          <FiPaperclip size={14} />
          Attach files for participants to view & download
          <input type="file" multiple className="hidden" onChange={handleFilesSelected} />
        </label>
        {files.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {files.map((file, i) => (
              <li
                key={`${file.name}-${i}`}
                className="flex items-center gap-2 text-sm text-slate-300 bg-white/5 rounded-lg px-2.5 py-1.5"
              >
                <FiFile size={13} className="text-slate-500 flex-shrink-0" />
                <span className="truncate flex-1">{file.name}</span>
                <span className="text-xs text-slate-600 shrink-0">{formatFileSize(file.size)}</span>
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  className="text-slate-500 hover:text-red-400 transition-colors shrink-0"
                >
                  <FiX size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <label className="label">Meeting Notes / Transcript</label>
        <textarea
          {...register('transcript')}
          rows={5}
          placeholder="Paste transcript or notes here for AI analysis…"
          className="input-field resize-none font-mono text-sm"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={isLoading} className="flex-1 justify-center">
          {initialData ? 'Save changes' : 'Create meeting'}
        </Button>
      </div>
    </form>
  )
}