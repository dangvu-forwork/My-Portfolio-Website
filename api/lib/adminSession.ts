import { createHmac, timingSafeEqual } from "node:crypto"
import { ApiError } from "./http"

export const ADMIN_SESSION_TTL_SECONDS = 12 * 60 * 60
const DEVELOPMENT_COOKIE_NAME = "portfolio_admin"
const PRODUCTION_COOKIE_NAME = "__Host-portfolio_admin"

function isProduction() {
    return process.env.NODE_ENV === "production"
}

function getCookieName() {
    return isProduction() ? PRODUCTION_COOKIE_NAME : DEVELOPMENT_COOKIE_NAME
}

function getSessionSecret() {
    const secret = process.env.ADMIN_SESSION_SECRET
    if (!secret || secret.length < 32) {
        throw new ApiError("Admin sessions are not configured on the server.", 503)
    }
    return secret
}

function getAdminPassword() {
    const password = process.env.ADMIN_PASSWORD
    if (!password || password.length < 16) {
        throw new ApiError("Administrator login is not configured on the server.", 503)
    }
    return password
}

function sign(payload: string, secret: string) {
    return createHmac("sha256", secret).update(payload).digest("base64url")
}

function getCookie(request: Request, name: string) {
    const cookies = request.headers.get("cookie")?.split(";") ?? []
    for (const cookie of cookies) {
        const separator = cookie.indexOf("=")
        if (separator < 0 || cookie.slice(0, separator).trim() !== name) {
            continue
        }
        return cookie.slice(separator + 1).trim()
    }
    return null
}

export function verifyAdminPassword(candidate: string) {
    const secret = getSessionSecret()
    const expected = createHmac("sha256", secret).update(getAdminPassword()).digest()
    const actual = createHmac("sha256", secret).update(candidate).digest()
    return timingSafeEqual(expected, actual)
}

export function createAdminCookie(now = Date.now()) {
    const secret = getSessionSecret()
    const payload = Buffer.from(JSON.stringify({
        expiresAt: Math.floor(now / 1000) + ADMIN_SESSION_TTL_SECONDS,
    })).toString("base64url")
    const token = `${payload}.${sign(payload, secret)}`
    const secure = isProduction() ? "; Secure" : ""
    return `${getCookieName()}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ADMIN_SESSION_TTL_SECONDS}${secure}`
}

export function clearAdminCookie() {
    const secure = isProduction() ? "; Secure" : ""
    return `${getCookieName()}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`
}

export function hasAdminSession(request: Request, now = Date.now()) {
    const token = getCookie(request, getCookieName())
    if (!token) {
        return false
    }

    const [payload, signature, extra] = token.split(".")
    if (!payload || !signature || extra !== undefined) {
        return false
    }

    let expectedSignature: Buffer
    try {
        expectedSignature = Buffer.from(sign(payload, getSessionSecret()), "base64url")
    } catch (error) {
        if (error instanceof ApiError) {
            return false
        }
        throw error
    }
    const suppliedSignature = Buffer.from(signature, "base64url")
    if (
        expectedSignature.length !== suppliedSignature.length ||
        !timingSafeEqual(expectedSignature, suppliedSignature)
    ) {
        return false
    }

    try {
        const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as unknown
        return typeof decoded === "object" &&
            decoded !== null &&
            "expiresAt" in decoded &&
            typeof decoded.expiresAt === "number" &&
            decoded.expiresAt > Math.floor(now / 1000)
    } catch (error) {
        if (error instanceof SyntaxError) {
            return false
        }
        throw error
    }
}

export function requireAdminSession(request: Request) {
    if (!hasAdminSession(request)) {
        throw new ApiError("Administrator login is required.", 401)
    }
}
