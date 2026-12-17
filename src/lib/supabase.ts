import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL.trim(),
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim(),
  { auth: { detectSessionInUrl: false, storageKey: 'code-gallery-auth' } },
)
