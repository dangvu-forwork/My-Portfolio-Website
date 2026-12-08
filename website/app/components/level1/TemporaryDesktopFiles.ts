import type { WebsiteBehaviorProps } from "~/behaviors/types"

export interface TemporaryDesktopFile {
    id: string
    fileName: string
    fileIcon: string
    behavior: "website"
    behaviorProps: WebsiteBehaviorProps
}

let files: TemporaryDesktopFile[] = []
const listeners = new Set<() => void>()

export function getTemporaryDesktopFiles() {
    return files
}

export function subscribeToTemporaryDesktopFiles(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

export function registerTemporaryDesktopFile(file: TemporaryDesktopFile) {
    files = [...files.filter(existing => existing.id !== file.id), file]
    for (const listener of listeners) {
        listener()
    }
}
