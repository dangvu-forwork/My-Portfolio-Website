import { z } from "zod"
import type { PersistedWindow } from "~/behaviors/types"
import * as Behavior from "./behavior"

export const v0 = Behavior.v1({
    version: 0,
    fileName: "Webpage Maker",
    behavior: "webpageMaker",
}).extend({
    behaviorProps: z.object({}).default({}),
})

export const schemas = [v0] as const satisfies readonly z.ZodType<PersistedWindow>[]
export const migrations: Readonly<Record<number, (value: PersistedWindow) => unknown>> = {}
