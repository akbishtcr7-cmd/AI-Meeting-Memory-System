import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import AppRoutes from './routes/AppRoutes'
import { restoreSession } from './store/slices/authSlice'
import { supabase } from './lib/supabaseClient'
import { useAuth } from './hooks/useAuth'
import Loader from './components/common/Loader'

export default function App() {
  const dispatch = useDispatch()
  const { isInitializing } = useAuth()

  useEffect(() => {
    dispatch(restoreSession())

    // Keep redux in sync if the session changes in another tab, or Supabase
    // signs the user out on its own (e.g. expired refresh token).
    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        dispatch(restoreSession())
      }
    })

    return () => subscription?.subscription?.unsubscribe()
  }, [dispatch])

  if (isInitializing) return <Loader message="Checking your session…" />

  return <AppRoutes />
}
