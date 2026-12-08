import { createClient } from "@supabase/supabase-js"
import type { WebpageDocument } from "~/components/level2/webpageMaker/model/types"

const ASSET_BUCKET = "webpage-assets"
const allowedImageTypes = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/avif",
])

interface SignedUploadResponse {
    path: string
    token: string
    publicUrl: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readErrorMessage(value: unknown, fallback: string) {
    return isRecord(value) && typeof value.error === "string" ? value.error : fallback
}

function parseSignedUploadResponse(value: unknown): SignedUploadResponse {
    if (
        !isRecord(value) ||
        typeof value.path !== "string" ||
        typeof value.token !== "string" ||
        typeof value.publicUrl !== "string"
    ) {
        throw new Error("The server returned an invalid image upload URL.")
    }
    return { path: value.path, token: value.token, publicUrl: value.publicUrl }
}

async function uploadImage(value: Record<string, unknown>) {
    const dataUrl = value.dataUrl
    const name = value.name
    const type = value.type
    if (typeof dataUrl !== "string" || typeof name !== "string" || typeof type !== "string") {
        throw new Error("An image file has incomplete data.")
    }
    if (!dataUrl.startsWith("data:image/")) {
        if (dataUrl.startsWith("https://") || dataUrl.startsWith("http://")) {
            return value
        }
        throw new Error("Only image files can be published.")
    }
    if (!allowedImageTypes.has(type)) {
        throw new Error(`The image format "${type || "unknown"}" is not supported.`)
    }

    const imageResponse = await fetch(dataUrl)
    if (!imageResponse.ok) {
        throw new Error(`The selected image "${name}" could not be read.`)
    }
    const image = await imageResponse.blob()
    if (image.size > 25 * 1024 * 1024) {
        throw new Error(`The selected image "${name}" exceeds the 25 MB limit.`)
    }

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!supabaseUrl || !anonKey) {
        throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in website/.env.")
    }

    const signingResponse = await fetch("/api/assets/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, size: image.size }),
    })
    const signingData: unknown = await signingResponse.json()
    if (!signingResponse.ok) {
        throw new Error(readErrorMessage(signingData, "The image upload could not be started."))
    }
    const signedUpload = parseSignedUploadResponse(signingData)

    const supabase = createClient(supabaseUrl, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    })
    const { error } = await supabase.storage
        .from(ASSET_BUCKET)
        .uploadToSignedUrl(signedUpload.path, signedUpload.token, image, {
            contentType: type,
            upsert: false,
        })
    if (error) {
        throw new Error(`The image "${name}" could not be uploaded: ${error.message}`)
    }

    return { ...value, dataUrl: signedUpload.publicUrl }
}

async function replaceLocalImages(value: unknown): Promise<unknown> {
    if (Array.isArray(value)) {
        return Promise.all(value.map(replaceLocalImages))
    }
    if (!isRecord(value)) {
        return value
    }

    if ("dataUrl" in value && "name" in value && "type" in value) {
        return uploadImage(value)
    }

    const entries = await Promise.all(
        Object.entries(value).map(async ([key, child]) => [key, await replaceLocalImages(child)] as const),
    )
    return Object.fromEntries(entries)
}

export async function uploadPageImages(document: WebpageDocument) {
    return await replaceLocalImages(document) as WebpageDocument
}
