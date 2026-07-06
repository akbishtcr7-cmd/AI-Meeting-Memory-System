const REQUIRED_ENV_VARS = [
  'MONGODB_URI',
  'SUPABASE_URL',
  'SUPABASE_JWT_KEY',
  'GEMINI_API_KEY',
]

export const validateEnv = () => {
  const missingVars = REQUIRED_ENV_VARS.filter((key) => !process.env[key]?.trim())

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`)
  }
}
