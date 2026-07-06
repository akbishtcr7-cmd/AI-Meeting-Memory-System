import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiBell, FiCheck, FiTrash2, FiFileText, FiUserPlus, FiUserMinus, FiCheckSquare, FiInfo } from 'react-icons/fi'
import { useNotifications } from '../../hooks/useNotifications'
import { timeAgo } from '../../utils/helpers'

const ICONS = {
  participant_added: FiUserPlus,
  participant_removed: FiUserMinus,
  file_uploaded: FiFileText,
  summary_ready: FiInfo,
  action_items_ready: FiCheckSquare,
  action_item_assigned: FiCheckSquare,
  meeting_updated: FiInfo,
  general: FiInfo,
}

const POLL_INTERVAL_MS = 30000

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const ref = useRef()
  const {
    notifications, unreadCount, fetchNotifications,
    fetchUnreadCount, markAsRead, markAllAsRead, deleteNotification,
  } = useNotifications()

  useEffect(() => {
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (open) fetchNotifications({ limit: 15 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleClick = (notification) => {
    if (!notification.read) markAsRead(notification._id)
    if (notification.meeting?._id) {
      navigate(`/meetings/${notification.meeting._id}`)
      setOpen(false)
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors relative"
      >
        <FiBell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-500 text-white text-[10px] font-semibold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="absolute right-0 top-full mt-2 w-80 max-h-[28rem] overflow-y-auto glass-card shadow-xl shadow-black/30 py-1 z-50"
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
              <p className="text-sm font-semibold text-slate-200">Notifications</p>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1"
                >
                  <FiCheck size={12} /> Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">You're all caught up</p>
            ) : (
              notifications.map((n) => {
                const Icon = ICONS[n.type] || FiInfo
                return (
                  <div
                    key={n._id}
                    onClick={() => handleClick(n)}
                    className={`group flex gap-2.5 px-3 py-2.5 text-sm cursor-pointer hover:bg-white/5 transition-colors ${!n.read ? 'bg-brand-500/5' : ''}`}
                  >
                    <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center ${!n.read ? 'bg-brand-500/20 text-brand-400' : 'bg-white/5 text-slate-500'}`}>
                      <Icon size={13} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`leading-snug ${!n.read ? 'text-slate-100 font-medium' : 'text-slate-400'}`}>{n.title}</p>
                      {n.message && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>}
                      <p className="text-[11px] text-slate-600 mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteNotification(n._id) }}
                      className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-opacity shrink-0"
                    >
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                )
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
