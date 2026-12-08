import { config } from "dotenv"
import { createServer } from "node:http"
import { handleApiRequest } from "./index"

const envResult = config({ path: ".env.development" })
if (envResult.error) {
    throw new Error(`Unable to load local API environment from .env.development: ${envResult.error.message}`)
}

const port = Number(process.env.API_PORT ?? 3001)

const server = createServer((incoming, outgoing) => {
    const chunks: Buffer[] = []
    let byteLength = 0

    incoming.on("data", chunk => {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        byteLength += bytes.length
        if (byteLength > 1_000_000) {
            outgoing.writeHead(413, { "Content-Type": "application/json" })
            outgoing.end(JSON.stringify({ error: "The request body is too large." }))
            incoming.destroy()
            return
        }
        chunks.push(bytes)
    })

    incoming.on("end", async () => {
        if (outgoing.headersSent) {
            return
        }
        try {
            const host = incoming.headers.host ?? `localhost:${port}`
            const requestUrl = new URL(incoming.url ?? "/", `http://${host}`)
            const method = incoming.method ?? "GET"
            const body = Buffer.concat(chunks)
            const request = new Request(requestUrl, {
                method,
                headers: incoming.headers as HeadersInit,
                ...(body.length > 0 ? { body } : {}),
            })
            const response = await handleApiRequest(request)
            outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()))
            outgoing.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
            console.error("Local API server request failed:", error)
            if (!outgoing.headersSent) {
                outgoing.writeHead(500, { "Content-Type": "application/json" })
            }
            outgoing.end(JSON.stringify({ error: "The local API server failed." }))
        }
    })
})

server.listen(port, "127.0.0.1", () => {
    console.log(`Local API listening on http://127.0.0.1:${port}`)
})
