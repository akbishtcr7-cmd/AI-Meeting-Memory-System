import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiUsers, FiPlus, FiX, FiMail } from 'react-icons/fi'
import toast from 'react-hot-toast'
import meetingService from '../../services/meetingService'
import { getInitials } from '../../utils/helpers'
import { Spinner } from '../common/Loader'

export default function ParticipantsManager({ meeting, onChange, canManage = true }) {
  const [email, setEmail] = useState('')
  const [adding, setAdding] = useState(false)
  const [removingEmail, setRemovingEmail] = useState(null)

  const participants = meeting.participants || []

  const handleAdd = async (e) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error('Enter a valid email address')
      return
    }
    setAdding(true)
    try {
      const updated = await meetingService.addParticipant(meeting._id, trimmed)
      onChange?.(updated)
      setEmail('')
      toast.success('Participant added')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add participant')
    } finally {
      setAdding(false)
    }
  }

  const handleRemove = async (participantEmail) => {
    setRemovingEmail(participantEmail)
    try {
      const updated = await meetingService.removeParticipant(meeting._id, participantEmail)
      onChange?.(updated)
      toast.success('Participant removed')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove participant')
    } finally {
      setRemovingEmail(null)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-2">
        <FiUsers size={16} className="text-brand-400" />
        <h2 className="font-semibold text-slate-200">Participants</h2>
        <span className="text-xs text-slate-500">({participants.length})</span>
      </div>

      {participants.length === 0 ? (
        <p className="text-sm text-slate-500">No participants added yet.</p>
      ) : (
        <div className="space-y-2">
          {participants.map((p) => (
            <div key={p} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white/5 text-sm">
              <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-semibold shrink-0">
                {getInitials(p.split('@')[0])}
              </div>
              <span className="text-slate-300 truncate flex-1">{p}</span>
              {canManage && (
                <button
                  onClick={() => handleRemove(p)}
                  disabled={removingEmail === p}
                  title="Remove participant"
                  className="text-slate-600 hover:text-red-400 transition-colors shrink-0"
                >
                  {removingEmail === p ? <Spinner size="sm" /> : <FiX size={15} />}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2 border-t border-white/5">
          <div className="relative flex-1">
            <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@example.com"
              className="input-field pl-8 py-1.5 text-sm"
            />
          </div>
          <button type="submit" disabled={adding} className="btn-secondary text-sm shrink-0">
            {adding ? <Spinner size="sm" /> : <FiPlus size={14} />}
            Add
          </button>
        </form>
      )}
    </motion.div>
  )
}
