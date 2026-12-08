import "./server-only.server"
import fs from "node:fs"
import path from "node:path"
import readFile from "./readFile"
import { isEnvironmentPath, resolveSafePath } from "./pathSafety"

export default function(
    directoryPath: string,
    transform?: (input: string) => any,
    rawPaths: boolean = false
): string[] {
    const safeDirectory = resolveSafePath(directoryPath)
    return fs.readdirSync(safeDirectory)
        .filter(val => !isEnvironmentPath(val))
        .map((val) => {
        if (!rawPaths) {
            const filePath = resolveSafePath(path.join(safeDirectory, val))
            return transform ? transform(readFile(filePath)) : readFile(filePath)
        }
        return val
    })
}
