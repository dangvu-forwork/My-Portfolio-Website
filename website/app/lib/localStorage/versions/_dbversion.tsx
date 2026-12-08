import { z } from "zod"

export interface DatabaseVersion {
    version: number
    openTabs: unknown[]
}

export const v0 = z.object({
    version: z.literal(0).default(0),
    openTabs: z.array(z.unknown()).default([]),
})

export const v1 = z.object({
    version: z.literal(1).default(1),
    openTabs: z.array(z.unknown()).default([]),
})

export const schemas = [v0, v1] as const satisfies readonly z.ZodType<DatabaseVersion>[]
export const migrations: Readonly<Record<number, (value: DatabaseVersion) => unknown>> = {
    1: value => ({ ...value, version: 1 }),
}
