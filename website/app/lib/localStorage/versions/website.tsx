import { z } from "zod"
import type { PersistedWindow } from "~/behaviors/types"
import * as Behavior from "./behavior"

export const v0 = z.object({
    version: z.literal(0).default(0),
    fileName: z.string().default("Website"),
    fileIcon: z.string().default("/favicon.ico"),
    behavior: z.literal("website").default("website"),
    behaviorProps: z.object({
        url: z.string().default("/about"),
        newTab: z.boolean().default(false),
    }).default({ url: "/about", newTab: false }),
})

export const v1 = z.object({
    version: z.literal(1).default(1),
    fileName: z.string().default("Website"),
    fileIcon: z.string().default("/favicon.ico"),
    behavior: z.literal("website").default("website"),
    isMinimized: z.boolean().default(false),
    behaviorProps: z.object({
        url: z.string().default("/"),
        newTab: z.boolean().default(false),
        tabs: z.array(z.object({
            id: z.string().min(1),
            url: z.string(),
        })).default([]),
        selectedTabId: z.string().default(""),
    }).default({ url: "/", newTab: false, tabs: [], selectedTabId: "" }),
})

export const v2 = Behavior.v1({
    version: 2,
    fileName: "Website",
    behavior: "website",
}).extend({
    behaviorProps: z.object({
        url: z.string().default("/"),
        newTab: z.boolean().default(false),
        tabs: z.array(z.object({
            id: z.string().min(1),
            url: z.string(),
        })).default([]),
        selectedTabId: z.string().default(""),
    }).default({ url: "/", newTab: false, tabs: [], selectedTabId: "" }),
})

export const v3 = v2.extend({
    version: z.literal(3).default(3),
})

export const v4 = v3.extend({
    version: z.literal(4).default(4),
    behaviorProps: z.object({
        url: z.string().default("/"),
        newTab: z.boolean().default(false),
        tabs: z.array(z.object({
            id: z.string().min(1),
            url: z.string(),
            history: z.array(z.string()).default([]),
            historyIndex: z.number().int().nonnegative().default(0),
        })).default([]),
        selectedTabId: z.string().default(""),
    }).default({ url: "/", newTab: false, tabs: [], selectedTabId: "" }),
})

export const schemas = [v0, v1, v2, v3, v4] as const satisfies readonly z.ZodType<PersistedWindow>[]
export const migrations: Readonly<Record<number, (value: PersistedWindow) => unknown>> = {
    1: value => {
        if (value.behavior !== "website") {
            throw new Error("The website migration received mismatched data")
        }

        const tabId = "tab-1"
        const url = value.behaviorProps.url === "/about"
            ? "about_me.html"
            : value.behaviorProps.url
        return {
            ...value,
            version: 1,
            behaviorProps: {
                url,
                newTab: false,
                tabs: [{ id: tabId, url }],
                selectedTabId: tabId,
            },
        }
    },
    2: value => ({ ...value, version: 2 }),
    3: value => {
        if (value.behavior !== "website") {
            throw new Error("The website migration received mismatched data")
        }

        const replaceMovedPage = (url: string) =>
            url.replace(/^\/?webpage_maker\.html$/, "/")

        return {
            ...value,
            version: 3,
            behaviorProps: {
                ...value.behaviorProps,
                url: replaceMovedPage(value.behaviorProps.url),
                tabs: (value.behaviorProps.tabs ?? []).map(tab => ({
                    ...tab,
                    url: replaceMovedPage(tab.url),
                })),
            },
        }
    },
    4: value => {
        if (value.behavior !== "website") {
            throw new Error("The website history migration received mismatched data")
        }

        return {
            ...value,
            version: 4,
            behaviorProps: {
                ...value.behaviorProps,
                tabs: (value.behaviorProps.tabs ?? []).map(tab => ({
                    ...tab,
                    history: [tab.url],
                    historyIndex: 0,
                })),
            },
        }
    },
}
