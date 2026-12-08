import { existsSync, realpathSync } from "node:fs"
import path from "node:path"
import "./server-only.server"

export function isEnvironmentPath(filePath: string): boolean {
    return filePath
        .split(/[\\/]+/)
        .some(segment => segment.toLowerCase().startsWith(".env"))
}

export function assertNotEnvironmentPath(filePath: string): void {
    if (isEnvironmentPath(filePath)) {
        throw new Error("Access to .env files is not allowed")
    }
}

export function resolveSafePath(filePath: string): string {
    const absolutePath = path.resolve(filePath)
    assertNotEnvironmentPath(absolutePath)

    const canonicalPath = existsSync(absolutePath)
        ? realpathSync(absolutePath)
        : existsSync(path.dirname(absolutePath))
            ? path.join(realpathSync(path.dirname(absolutePath)), path.basename(absolutePath))
            : absolutePath

    assertNotEnvironmentPath(canonicalPath)
    return canonicalPath
}
