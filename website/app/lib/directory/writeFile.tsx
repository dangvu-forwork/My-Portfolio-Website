import "./server-only.server"
import fs from "node:fs"
import { resolveSafePath } from "./pathSafety"

export default function(path: string, data: string) {
    fs.writeFileSync(resolveSafePath(path), data, "utf-8")
}
