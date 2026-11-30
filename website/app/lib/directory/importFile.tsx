import "./server-only.server"
import readFile from "./readFile"
import { existsSync } from "node:fs"
import { resolveSafePath } from "./pathSafety"

export default async function(fileUrl: string): Promise<any | null> {
    const safePath = resolveSafePath(fileUrl)
    if (!existsSync(safePath)) { return }
    return import(readFile(safePath))
}
