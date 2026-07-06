import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiBell, FiSliders, FiMoon, FiSun } from 'react-icons/fi'
import toast from 'react-hot-toast'
import settingsService from '../services/settingsService'
import Toggle from '../components/common/Toggle'
import { Spinner } from '../components/common/Loader'

const NOTIFICATION_OPTIONS = [
  { key: 'notifyOnParticipantAdd', label: 'Added to a meeting', description: 'When someone adds or removes you as a participant' },
  { key: 'notifyOnFileUpload', label: 'New files', description: 'When a document is uploaded to a meeting you\'re part of' },
  { key: 'notifyOnSummaryReady', label: 'AI summaries', description: 'When an AI summary finishes generating' },
  { key: 'notifyOnActionItem', label: 'Action items', description: 'When action items are extracted or assigned' },
]

// Keeps the <html> class and localStorage cache (read synchronously in index.html
// on next load, before React mounts) in sync with whatever theme is active.
const applyTheme = (theme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  localStorage.setItem('theme', theme)
}

export default function Settings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState(null)

  useEffect(() => {
    settingsService.getSettings()
      .then((data) => {
        setSettings(data)
        applyTheme(data.theme || 'dark')
      })
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false))
  }, [])

  const updateSetting = async (key, value) => {
    setSavingKey(key)
    const previous = settings
    setSettings((s) => ({ ...s, [key]: value }))
    if (key === 'theme') applyTheme(value)
    try {
      const updated = await settingsService.updateSettings({ [key]: value })
      setSettings(updated)
    } catch {
      setSettings(previous)
      if (key === 'theme') applyTheme(previous.theme)
      toast.error('Failed to update setting')
    } finally {
      setSavingKey(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold text-slate-100">Settings</h1>

      {/* Appearance */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          {settings.theme === 'dark' ? <FiMoon size={16} className="text-brand-400" /> : <FiSun size={16} className="text-brand-400" />}
          <h2 className="font-semibold text-slate-200">Appearance</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-200">Dark mode</p>
            <p className="text-xs text-slate-500">Switch between light and dark themes</p>
          </div>
          <Toggle
            checked={settings.theme === 'dark'}
            disabled={savingKey === 'theme'}
            onChange={(checked) => updateSetting('theme', checked ? 'dark' : 'light')}
          />
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <FiBell size={16} className="text-brand-400" />
          <h2 className="font-semibold text-slate-200">Notifications</h2>
        </div>
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/5">
          <div>
            <p className="text-sm text-slate-200">Email notifications</p>
            <p className="text-xs text-slate-500">Master switch for all email alerts</p>
          </div>
          <Toggle
            checked={settings.emailNotifications}
            disabled={savingKey === 'emailNotifications'}
            onChange={(checked) => updateSetting('emailNotifications', checked)}
          />
        </div>
        <div className="space-y-4">
          {NOTIFICATION_OPTIONS.map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-200">{label}</p>
                <p className="text-xs text-slate-500">{description}</p>
              </div>
              <Toggle
                checked={settings[key]}
                disabled={savingKey === key}
                onChange={(checked) => updateSetting(key, checked)}
              />
            </div>
          ))}
        </div>
      </motion.div>

      {/* AI preferences */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <FiSliders size={16} className="text-brand-400" />
          <h2 className="font-semibold text-slate-200">AI Assistant</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-200">Auto-generate summaries</p>
            <p className="text-xs text-slate-500">Automatically summarize meetings once they're marked completed</p>
          </div>
          <Toggle
            checked={settings.aiAutoSummary}
            disabled={savingKey === 'aiAutoSummary'}
            onChange={(checked) => updateSetting('aiAutoSummary', checked)}
          />
        </div>
      </motion.div>
    </div>
  )
}