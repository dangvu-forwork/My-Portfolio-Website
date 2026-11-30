import "./server-only.server"
import fs from "node:fs"
import { resolveSafePath } from "./pathSafety"

export default function(path: string): string {
    return fs.readFileSync(resolveSafePath(path), "utf-8")
}