import { randomUUID } from "node:crypto"
import { z } from "zod"
import {
    clearAdminCookie,
    createAdminCookie,
    hasAdminSession,
    requireAdminSession,
    verifyAdminPassword,
} from "./lib/adminSession"
import { ApiError, isRecord, jsonResponse, methodNotAllowed, readJson } from "./lib/http"
import { assetUploadSchema, publishPageSchema } from "./lib/pageSchema"
import { ASSET_BUCKET, getSupabaseClient } from "./lib/supabase"

const loginSchema = z.object({ password: z.string().min(1).max(1_000) }).strict()
const assetExtensions: Record<string, string> = {
    "image/avif": "avif",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

function isDataUrl(value: unknown): value is string {
    return typeof value === "string" && value.startsWith("data:")
}

function containsEmbeddedImage(value: unknown): boolean {
    if (Array.isArray(value)) {
        return value.some(containsEmbeddedImage)
    }
    if (!isRecord(value)) {
        return false
    }
    if (isDataUrl(value.dataUrl)) {
        return true
    }
    return Object.values(value).some(containsEmbeddedImage)
}

async function getPublishedPages() {
    const { data, error } = await getSupabaseClient()
        .from("published_pages")
        .select("title, slug, published_at")
        .order("published_at", { ascending: false })

    if (error) {
        console.error("Failed to load published pages from Supabase:", error)
        throw new ApiError("Published pages could not be loaded.", 502)
    }

    return (data ?? []).map(page => ({
        title: page.title,
        slug: page.slug,
        publishedAt: page.published_at,
    }))
}

async function getPublishedPage(slug: string) {
    const { data, error } = await getSupabaseClient()
        .from("published_pages")
        .select("title, slug, published_at, document")
        .eq("slug", slug)
        .maybeSingle()

    if (error) {
        console.error("Failed to load a published page from Supabase:", error)
        throw new ApiError("The published page could not be loaded.", 502)
    }
    if (!data) {
        throw new ApiError("Published page not found.", 404)
    }

    const document = publishPageSchema.shape.document.safeParse(data.document)
    if (!document.success) {
        console.error(`Stored published page "${slug}" has an invalid document:`, document.error)
        throw new ApiError("The published page contains invalid data.", 500)
    }

    return {
        title: data.title,
        slug: data.slug,
        publishedAt: data.published_at,
        document: document.data,
    }
}

async function createAssetUploadUrl(request: Request) {
    requireAdminSession(request)
    const input = assetUploadSchema.safeParse(await readJson(request))
    if (!input.success) {
        throw new ApiError("Invalid image upload request.", 400)
    }

    const extension = assetExtensions[input.data.type]
    const path = `published/${randomUUID()}.${extension}`
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.storage
        .from(ASSET_BUCKET)
        .createSignedUploadUrl(path, { upsert: false })

    if (error) {
        console.error("Failed to create a signed image upload URL:", error)
        throw new ApiError("A secure image upload could not be started.", 502)
    }

    const { data: publicUrl } = supabase.storage.from(ASSET_BUCKET).getPublicUrl(path)
    return jsonResponse({
        path: data.path,
        token: data.token,
        publicUrl: publicUrl.publicUrl,
    })
}

async function publishPage(request: Request) {
    requireAdminSession(request)
    const parsed = publishPageSchema.safeParse(await readJson(request))
    if (!parsed.success) {
        throw new ApiError("Invalid published page data.", 400)
    }
    if (containsEmbeddedImage(parsed.data.document)) {
        throw new ApiError("Upload local images before publishing the page.", 400)
    }

    const { data, error } = await getSupabaseClient()
        .from("published_pages")
        .insert({
            title: parsed.data.title,
            slug: parsed.data.slug,
            document: parsed.data.document,
        })
        .select("title, slug, published_at")
        .single()

    if (error?.code === "23505") {
        throw new ApiError("That published URL is already in use.", 409)
    }
    if (error) {
        console.error("Failed to publish a page to Supabase:", error)
        throw new ApiError("The page could not be published.", 502)
    }

    return jsonResponse({
        title: data.title,
        slug: data.slug,
        publishedAt: data.published_at,
    }, 201)
}

async function handleRequest(request: Request) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, "") || "/"

    if (path === "/api/health") {
        return request.method === "GET"
            ? jsonResponse({ status: "ok" })
            : methodNotAllowed(["GET"])
    }

    if (path === "/api/admin/session") {
        return request.method === "GET"
            ? jsonResponse({ authenticated: hasAdminSession(request) })
            : methodNotAllowed(["GET"])
    }

    if (path === "/api/admin/login") {
        if (request.method !== "POST") {
            return methodNotAllowed(["POST"])
        }
        const parsed = loginSchema.safeParse(await readJson(request))
        if (!parsed.success) {
            throw new ApiError("A password is required.", 400)
        }
        if (!verifyAdminPassword(parsed.data.password)) {
            throw new ApiError("Incorrect administrator password.", 401)
        }
        return jsonResponse(
            { authenticated: true },
            200,
            new Headers({ "Set-Cookie": createAdminCookie() }),
        )
    }

    if (path === "/api/admin/logout") {
        return request.method === "POST"
            ? jsonResponse({ authenticated: false }, 200, new Headers({ "Set-Cookie": clearAdminCookie() }))
            : methodNotAllowed(["POST"])
    }

    if (path === "/api/assets/upload-url") {
        return request.method === "POST"
            ? createAssetUploadUrl(request)
            : methodNotAllowed(["POST"])
    }

    if (path === "/api/pages") {
        if (request.method === "GET") {
            return jsonResponse({ pages: await getPublishedPages() })
        }
        if (request.method === "POST") {
            return publishPage(request)
        }
        return methodNotAllowed(["GET", "POST"])
    }

    const publishedPageMatch = path.match(/^\/api\/pages\/([^/]+)$/)
    if (publishedPageMatch) {
        if (request.method !== "GET") {
            return methodNotAllowed(["GET"])
        }
        let slug: string
        try {
            slug = decodeURIComponent(publishedPageMatch[1])
        } catch {
            throw new ApiError("The published page URL is invalid.", 400)
        }
        return jsonResponse(await getPublishedPage(slug))
    }

    return jsonResponse({ error: "API endpoint not found." }, 404)
}

export async function handleApiRequest(request: Request) {
    try {
        return await handleRequest(request)
    } catch (error) {
        if (error instanceof ApiError) {
            return jsonResponse({ error: error.message }, error.status)
        }
        console.error("Unexpected API request failure:", error)
        return jsonResponse({ error: "An unexpected API error occurred." }, 500)
    }
}

export default { fetch: handleApiRequest }
