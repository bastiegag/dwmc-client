import { vi } from 'vitest'

vi.stubEnv('VITE_FEATURE_SIGNUP', 'true')
vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:8788')
