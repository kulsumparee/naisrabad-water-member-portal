const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim()
const anonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim()

export const supabaseUrl = url
export const supabaseAnonKey = anonKey

export const isConfigured = url.startsWith('https://') && anonKey.length > 20

// Without Supabase settings the app runs on bundled sample data so the screens can be
// reviewed before the real project is connected. Nothing is sent anywhere in demo mode.
export const isDemo = !isConfigured
