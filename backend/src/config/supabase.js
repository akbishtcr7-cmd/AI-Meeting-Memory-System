import { createClient } from '@supabase/supabase-js'

// Service-role client: used only server-side to verify user access tokens
// (auth.getUser) and never exposed to the frontend.
const supabaseUrl = process.env.SUPABASE_URL
const jwtKey = process.env.SUPABASE_JWT_KEY

let supabaseAdmin = null

if (supabaseUrl && jwtKey) {
  supabaseAdmin = createClient(supabaseUrl, jwtKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export default supabaseAdmin
