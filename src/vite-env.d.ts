/// <reference types="vite/client" />

export {}

declare global {
    interface ImportMetaEnv {
        readonly VITE_SUPABASE_URL: string
        readonly VITE_SUPABASE_ANON_KEY: string
        readonly VITE_APP_URL: string
        readonly VITE_API_URL: string
        readonly VITE_FEATURE_SIGNUP?: string
    }

    interface ImportMeta {
        readonly env: ImportMetaEnv
    }
}
