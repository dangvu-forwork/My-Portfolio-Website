import "./server-only.server"
import readFile from "./readFile"
import readDir from "./readDir"
import { fileURLToPath } from "node:url"
import { assertNotEnvironmentPath, resolveSafePath } from "./pathSafety"

export class UtilURL extends URL {
    constructor(url: string | URL, base?: string | URL) {
        super(url, base)
        assertNotEnvironmentPath(fileURLToPath(this))
    }

    add(path: string): UtilURL {
        let urlPath = this.toString()

        urlPath.trim()
        path.trim()

        if (urlPath.charAt(urlPath.length - 1) == "/") {
            urlPath = urlPath.slice(0, -1)
        }

        if (path.charAt(0) != "/") {
            path = "/" + path
        }

        return new UtilURL(urlPath + path)
    }

    ascendDir(count: number = 1) {
        let urlPath = this.toString()
        urlPath = urlPath.split("/").slice(0, -count).toString()

        return new UtilURL(urlPath)
    }

    clean() {
        return resolveSafePath(fileURLToPath(this))
    }

    filename() {
        return this.clean().split("/")[-1].split(".")[0]
    }
}

export const absoluteRootURL = new UtilURL("../../../../", import.meta.url)
export const serverRootURL = new UtilURL("../../", import.meta.url)
export const applicationRootURL = new UtilURL("../../../", import.meta.url)
export const commandsURL = new UtilURL(serverRootURL).add("lib/commands")

/** Defaults to applicationRootURL, or the root of your project. */
export function makePathFromRoot(path: string, root: UtilURL = absoluteRootURL): string {
    return resolveSafePath(root.add(path).clean())
}

export function getCurrentPath(moduleUrl: string | URL): UtilURL {
    return new UtilURL(".", moduleUrl)
}

/** Returns a UTF-8 string containing file data. */
export { readFile, readDir }
