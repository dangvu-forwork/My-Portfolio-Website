import { z } from "zod"

export function v1<const TBehavior extends string>(options: {
    version: number
    fileName: string
    behavior: TBehavior
}) {
    return z.object({
        version: z.literal(options.version).default(options.version),
        fileName: z.string().default(options.fileName),
        fileIcon: z.string().default("/favicon.ico"),
        behavior: z.literal(options.behavior).default(options.behavior),
        isMinimized: z.boolean().default(false),
    })
}
