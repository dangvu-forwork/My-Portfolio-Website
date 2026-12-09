import { z } from "zod"

const fileInputSchema = z.object({
    name: z.string().min(1).max(255),
    type: z.string().min(1).max(100),
    dataUrl: z.string().min(1).max(2_000_000),
}).strict()

const imageEffectsSchema = z.object({
    hue: z.number().finite().min(-180).max(180),
    saturation: z.number().finite().min(0).max(200),
    brightness: z.number().finite().min(0).max(200),
    opacity: z.number().finite().min(0).max(100),
}).strict()

const inputValueSchema = z.union([
    z.string().max(100_000),
    fileInputSchema,
    imageEffectsSchema,
    z.null(),
])

const transformV3Schema = z.object({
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

const transformSchema = z.object({
    position: z.object({
        x: z.object({
            scale: z.number().finite().min(-10_000).max(10_000),
            offset: z.number().finite().min(-10_000_000).max(10_000_000),
        }).strict(),
        y: z.object({
            scale: z.number().finite().min(-10_000).max(10_000),
            offset: z.number().finite().min(-10_000_000).max(10_000_000),
        }).strict(),
    }).strict(),
    size: z.object({
        width: z.object({
            scale: z.number().finite().min(0).max(10_000),
            offset: z.number().finite().min(0).max(10_000_000),
        }).strict(),
        height: z.object({
            scale: z.number().finite().min(0).max(10_000),
            offset: z.number().finite().min(0).max(10_000_000),
        }).strict(),
    }).strict(),
}).strict()

type PageTransform = z.infer<typeof transformSchema>
type PageInputValue = z.infer<typeof inputValueSchema>

interface PageComponentV4 {
    type: "component"
    id: string
    assetKey: string
    zIndex: number
    locked: boolean
    props: Record<string, PageInputValue>
    transform: PageTransform
    children: PageNodeV4[]
}

interface PageGroupV4 {
    type: "group"
    id: string
    name: string
    zIndex: number
    locked: boolean
    transform: PageTransform
    children: PageNodeV4[]
}

type PageNodeV4 = PageComponentV4 | PageGroupV4

const pageComponentV3Schema = z.object({
    type: z.literal("component"),
    id: z.string().min(1).max(128),
    assetKey: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    groupedSizeUnit: z.enum(["window-percent", "pixel"]).optional(),
    props: z.record(z.string(), inputValueSchema),
    transform: transformV3Schema,
}).strict()

const pageGroupV3Schema = z.object({
    type: z.literal("group"),
    id: z.string().min(1).max(128),
    name: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    children: z.array(pageComponentV3Schema).max(100),
    transform: transformV3Schema,
}).strict()

const pageNodeV3Schema = z.discriminatedUnion("type", [pageComponentV3Schema, pageGroupV3Schema])

const canvasSchema = z.object({
    width: z.literal(100),
    height: z.number().finite().min(100).max(10_000),
    unit: z.literal("window-percent"),
    background: z.object({
        color: z.string().min(1).max(32),
        imageUrl: z.string().max(4_000),
        imageEffects: imageEffectsSchema.default({
            hue: 0,
            saturation: 100,
            brightness: 100,
            opacity: 100,
        }),
        showGrid: z.boolean(),
    }).strict(),
}).strict()

const webpageDocumentV3Schema = z.object({
    version: z.literal(3),
    canvas: canvasSchema,
    components: z.array(pageNodeV3Schema).max(200),
}).strict()

const pageComponentBaseSchema = z.object({
    type: z.literal("component"),
    id: z.string().min(1).max(128),
    assetKey: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    props: z.record(z.string(), inputValueSchema),
    transform: transformSchema,
}).strict()

const pageGroupBaseSchema = z.object({
    type: z.literal("group"),
    id: z.string().min(1).max(128),
    name: z.string().min(1).max(128),
    zIndex: z.number().int().min(-10_000).max(10_000),
    locked: z.boolean().default(false),
    transform: transformSchema,
}).strict()

const pageNodeSchemas = new Map<number, z.ZodType<PageNodeV4>>()

function pageNodeSchemaAtDepth(depth: number): z.ZodType<PageNodeV4> {
    const existing = pageNodeSchemas.get(depth)
    if (existing) {
        return existing
    }

    const schema: z.ZodType<PageNodeV4> = z.lazy(() => {
        const children = depth < 20
            ? z.array(pageNodeSchemaAtDepth(depth + 1)).max(200).default([])
            : z.array(z.never()).max(0).default([])
        const componentSchema: z.ZodType<PageComponentV4> = pageComponentBaseSchema.extend({ children }).strict()
        const groupSchema: z.ZodType<PageGroupV4> = pageGroupBaseSchema.extend({ children }).strict()
        return z.union([componentSchema, groupSchema])
    })
    pageNodeSchemas.set(depth, schema)
    return schema
}

const pageNodeSchema = pageNodeSchemaAtDepth(1)

const webpageDocumentV4Schema = z.object({
    version: z.literal(4),
    canvas: canvasSchema,
    components: z.array(pageNodeSchema).max(200),
}).strict().superRefine((document, context) => {
    const ids = new Set<string>()
    let nodeCount = 0

    function inspect(nodes: PageNodeV4[], depth: number) {
        for (const node of nodes) {
            nodeCount += 1
            if (nodeCount > 500) {
                context.addIssue({ code: "custom", message: "A page may contain at most 500 elements." })
                return
            }
            if (depth > 20) {
                context.addIssue({ code: "custom", message: "Page element nesting cannot exceed 20 levels." })
                return
            }
            if (ids.has(node.id)) {
                context.addIssue({ code: "custom", message: `Duplicate page element id "${node.id}".` })
            }
            ids.add(node.id)
            inspect(node.children, depth + 1)
        }
    }

    inspect(document.components, 1)
})

export const webpageDocumentSchema = z.union([
    webpageDocumentV3Schema,
    webpageDocumentV4Schema,
])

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
