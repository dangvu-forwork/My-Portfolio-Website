import { z } from "zod"
import type { PersistedWindow } from "~/behaviors/types"
import * as Behavior from "./behavior"

export const v0 = z.object({
    version: z.literal(0).default(0),
    fileName: z.string().default("Minesweeper"),
    fileIcon: z.string().default("/favicon.ico"),
    behavior: z.literal("minesweeper").default("minesweeper"),
    isMinimized: z.boolean().default(false),
    behaviorProps: z.object({
        gridWidth: z.number().int().positive().default(10),
        gridHeight: z.number().int().positive().default(10),
        mineCount: z.number().int().nonnegative().default(10),
    }).default({ gridWidth: 10, gridHeight: 10, mineCount: 10 }),
})

export const v1 = Behavior.v1({
    version: 1,
    fileName: "Minesweeper",
    behavior: "minesweeper",
}).extend({
    behaviorProps: z.object({
        gridWidth: z.number().int().positive().default(10),
        gridHeight: z.number().int().positive().default(10),
        mineCount: z.number().int().nonnegative().default(10),
    }).default({ gridWidth: 10, gridHeight: 10, mineCount: 10 }),
})

export const schemas = [v0, v1] as const satisfies readonly z.ZodType<PersistedWindow>[]
export const migrations: Readonly<Record<number, (value: PersistedWindow) => unknown>> = {
    1: value => ({ ...value, version: 1 }),
}
