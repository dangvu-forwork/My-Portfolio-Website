export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message)
        this.name = "ApiError"
    }
}

export function jsonResponse(
    payload: unknown,
    status = 200,
    headers = new Headers(),
) {
    headers.set("Content-Type", "application/json; charset=utf-8")
    headers.set("Cache-Control", "no-store")
    return new Response(JSON.stringify(payload), { status, headers })
}

export async function readJson(request: Request) {
    const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim()
    if (contentType !== "application/json") {
        throw new ApiError("Content-Type must be application/json.", 415)
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0)
    if (contentLength > 1_000_000) {
        throw new ApiError("The request body is too large.", 413)
    }

    try {
        const reader = request.body?.getReader()
        if (!reader) {
            throw new ApiError("The request body is required.", 400)
        }

        const chunks: Uint8Array[] = []
        let totalBytes = 0
        while (true) {
            const { done, value } = await reader.read()
            if (done) {
                break
            }
            totalBytes += value.byteLength
            if (totalBytes > 1_000_000) {
                await reader.cancel()
                throw new ApiError("The request body is too large.", 413)
            }
            chunks.push(value)
        }
        const body = new Uint8Array(totalBytes)
        let offset = 0
        for (const chunk of chunks) {
            body.set(chunk, offset)
            offset += chunk.byteLength
        }
        return JSON.parse(new TextDecoder().decode(body)) as unknown
    } catch (error) {
        if (error instanceof ApiError) {
            throw error
        }
        if (error instanceof SyntaxError) {
            throw new ApiError("The request body must contain valid JSON.", 400)
        }
        throw error
    }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function methodNotAllowed(allowed: string[]) {
    return jsonResponse(
        { error: "Method not allowed." },
        405,
        new Headers({ Allow: allowed.join(", ") }),
    )
}
