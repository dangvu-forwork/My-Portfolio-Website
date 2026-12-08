import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { after, test } from "node:test"
import { ADMIN_SESSION_TTL_SECONDS, hasAdminSession } from "../lib/adminSession"
import { handleApiRequest } from "../index"

const originalEnvironment = {
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    NODE_ENV: process.env.NODE_ENV,
}
const testPassword = randomBytes(32).toString("base64url")

process.env.ADMIN_PASSWORD = testPassword
process.env.ADMIN_SESSION_SECRET = randomBytes(32).toString("base64url")
process.env.NODE_ENV = "test"

after(() => {
    for (const [key, value] of Object.entries(originalEnvironment)) {
        if (value === undefined) {
            delete process.env[key]
        } else {
            process.env[key] = value
        }
    }
})

test("admin login issues an HttpOnly cookie accepted by the session endpoint", async () => {
    const response = await handleApiRequest(new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: testPassword }),
    }))

    assert.equal(response.status, 200)
    const cookie = response.headers.get("set-cookie")
    assert.ok(cookie?.includes("HttpOnly"))
    assert.ok(cookie?.includes("SameSite=Strict"))
    const cookiePair = cookie?.split(";", 1)[0]
    assert.ok(cookiePair)

    const session = await handleApiRequest(new Request("http://localhost/api/admin/session", {
        headers: { Cookie: cookiePair },
    }))
    assert.deepEqual(await session.json(), { authenticated: true })
})

test("admin session cookies expire after twelve hours", async () => {
    const response = await handleApiRequest(new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: testPassword }),
    }))
    const cookiePair = response.headers.get("set-cookie")?.split(";", 1)[0]
    assert.ok(cookiePair)

    const request = new Request("http://localhost/api/admin/session", {
        headers: { Cookie: cookiePair },
    })
    assert.equal(
        hasAdminSession(request, Date.now() + ADMIN_SESSION_TTL_SECONDS * 1_000 + 1_000),
        false,
    )
})

test("incorrect password is rejected without creating a session", async () => {
    const response = await handleApiRequest(new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: `${testPassword}-incorrect` }),
    }))

    assert.equal(response.status, 401)
    assert.equal(response.headers.has("set-cookie"), false)
})

test("image upload signing requires an administrator session", async () => {
    const response = await handleApiRequest(new Request("http://localhost/api/assets/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "cat.png", type: "image/png", size: 100 }),
    }))

    assert.equal(response.status, 401)
})

test("publishing rejects image data before the page document is stored", async () => {
    const login = await handleApiRequest(new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: testPassword }),
    }))
    const cookiePair = login.headers.get("set-cookie")?.split(";", 1)[0]
    assert.ok(cookiePair)

    const response = await handleApiRequest(new Request("http://localhost/api/pages", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Cookie: cookiePair,
        },
        body: JSON.stringify({
            title: "Test page",
            slug: "test-page",
            document: {
                version: 3,
                canvas: {
                    width: 100,
                    height: 100,
                    unit: "window-percent",
                    background: { color: "#fff", imageUrl: "", showGrid: false },
                },
                components: [{
                    type: "component",
                    id: "image-1",
                    assetKey: "level2/Image",
                    zIndex: 0,
                    locked: false,
                    props: {
                        imageFile: {
                            name: "cat.png",
                            type: "image/png",
                            dataUrl: "data:image/png;base64,ZmFrZQ==",
                        },
                    },
                    transform: {
                        position: { x: 0, y: 0, unit: "canvas-percent" },
                        size: { width: 50, height: 50, unit: "window-percent" },
                    },
                }],
            },
        }),
    }))

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
        error: "Upload local images before publishing the page.",
    })
})
