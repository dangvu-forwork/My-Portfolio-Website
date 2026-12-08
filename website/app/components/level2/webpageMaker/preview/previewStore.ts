import type { WebpageDocument } from "../model/types"

const previews = new Map<string, WebpageDocument>()
let nextPreviewId = 1

export function registerWebpagePreview(document: WebpageDocument) {
    const id = `preview-${nextPreviewId++}`
    previews.set(id, document)
    return id
}

export function getWebpagePreview(id: string) {
    return previews.get(id)
}
