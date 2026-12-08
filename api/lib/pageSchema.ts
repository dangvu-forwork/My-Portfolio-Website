import { z } from "zod"

const fileInputSchema = z.object({
    name: z.string().min(1).max(255),
    type: z.string().min(1).max(100),
    dataUrl: z.string().min(1).max(2_000_000),
}).strict()

const inputValueSchema = z.union([
    z.string().max(100_000),
    fileInputSchema,
    z.null(),
])

const transformSchema = z.object({
    position: z.object({
        x: z.number().finite().min(-10_000).max(10_000),
        y: z.number().finite().min(-10_000).max(10_000),
        unit: z.enum(["canvas-percent", "group-percent"]),
    }).strict(),
    size: z.object({
        width: z.number().finite().positive().max(10_000),
        height: z.number().finite().positive().max(10_000),
        unit: z.enum(["window-percent", "pixel", "group-percent"]),
    }).strict(),
}).strict()

const pageComponentSchema = z.object({
    type: z.literal("component"),
    id: z.string().min(1).max(128),
    assetKey: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    groupedSizeUnit: z.enum(["window-percent", "pixel"]).optional(),
    props: z.record(z.string(), inputValueSchema),
    transform: transformSchema,
}).strict()

const pageGroupSchema = z.object({
    type: z.literal("group"),
    id: z.string().min(1).max(128),
    name: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    children: z.array(pageComponentSchema).max(100),
    transform: transformSchema,
}).strict()

const pageNodeSchema = z.discriminatedUnion("type", [pageComponentSchema, pageGroupSchema])

export const webpageDocumentSchema = z.object({
    version: z.literal(3),
    canvas: z.object({
        width: z.literal(100),
        height: z.number().finite().min(100).max(10_000),
        unit: z.literal("window-percent"),
        background: z.object({
            color: z.string().min(1).max(32),
            imageUrl: z.string().max(4_000),
            showGrid: z.boolean(),
        }).strict(),
    }).strict(),
    components: z.array(pageNodeSchema).max(200),
}).strict()

export const publishPageSchema = z.object({
    title: z.string().trim().min(1).max(120),
    slug: z.string().trim().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    document: webpageDocumentSchema,
}).strict()

export const assetUploadSchema = z.object({
    name: z.string().min(1).max(255),
    type: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]),
    size: z.number().int().positive().max(25 * 1024 * 1024),
}).strict()

export type WebpageDocument = z.infer<typeof webpageDocumentSchema>
export type PublishPageInput = z.infer<typeof publishPageSchema>
