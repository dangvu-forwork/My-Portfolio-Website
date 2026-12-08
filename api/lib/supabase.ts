import { createClient } from "@supabase/supabase-js"
import { ApiError } from "./http"

export const ASSET_BUCKET = "webpage-assets"

export function getSupabaseClient() {
    const url = process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceRoleKey) {
        throw new ApiError("Supabase server credentials are not configured.", 503)
    }

    let parsedUrl: URL
    try {
        parsedUrl = new URL(url)
    } catch {
        throw new ApiError("SUPABASE_URL is invalid.", 503)
    }
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
        throw new ApiError("SUPABASE_URL must use HTTPS except for local development.", 503)
    }

    return createClient(url, serviceRoleKey, {
        auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false,
        },
    })
}
