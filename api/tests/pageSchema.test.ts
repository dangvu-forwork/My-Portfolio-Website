import assert from "node:assert/strict"
import { test } from "node:test"
import { webpageDocumentSchema } from "../lib/pageSchema"

const canvas = {
    width: 100,
    height: 100,
    unit: "window-percent",
    background: { color: "#ffffff", imageUrl: "", showGrid: false },
}

const transformV4 = {
    position: {
        x: { scale: 10, offset: 4 },
        y: { scale: 20, offset: 8 },
    },
    size: {
        width: { scale: 50, offset: 0 },
        height: { scale: 25, offset: 12 },
    },
}

test("page schema accepts recursive nodes with parent-relative scale and offset", () => {
    const result = webpageDocumentSchema.safeParse({
        version: 4,
        canvas,
        components: [{
            type: "component",
            id: "box",
            assetKey: "level2/Box",
            zIndex: 0,
            locked: false,
            props: {},
            transform: transformV4,
            children: [{
                type: "component",
                id: "text",
                assetKey: "level2/Text",
                zIndex: 0,
                locked: false,
                props: { text: "Nested text" },
                transform: transformV4,
            }],
        }],
    })

    assert.equal(result.success, true)
})

test("page schema accepts image effects on component props and page background", () => {
    const imageEffects = { hue: 25, saturation: 150, brightness: 90, opacity: 75 }
    const result = webpageDocumentSchema.safeParse({
        version: 4,
        canvas: {
            ...canvas,
            background: { ...canvas.background, imageEffects },
        },
        components: [{
            type: "component",
            id: "image",
            assetKey: "level2/Image",
            zIndex: 0,
            locked: false,
            props: { imageEffects },
            transform: transformV4,
            children: [],
        }],
    })

    assert.equal(result.success, true)
})

test("page schema accepts legacy version 3 documents", () => {
    const result = webpageDocumentSchema.safeParse({
        version: 3,
        canvas,
        components: [{
            type: "component",
            id: "legacy-image",
            assetKey: "level2/Image",
            zIndex: 0,
            locked: false,
            props: { src: "https://example.test/image.png", imageFile: null },
            transform: {
                position: { x: 10, y: 20, unit: "canvas-percent" },
                size: { width: 50, height: 30, unit: "window-percent" },
            },
        }],
    })

    assert.equal(result.success, true)
})

test("page schema rejects duplicate IDs in a nested hierarchy", () => {
    const result = webpageDocumentSchema.safeParse({
        version: 4,
        canvas,
        components: [{
            type: "component",
            id: "same",
            assetKey: "level2/Box",
            zIndex: 0,
            locked: false,
            props: {},
            transform: transformV4,
            children: [{
                type: "group",
                id: "same",
                name: "Group",
                zIndex: 0,
                locked: false,
                transform: transformV4,
                children: [],
            }],
        }],
    })

    assert.equal(result.success, false)
})

test("page schema rejects hierarchy deeper than twenty levels", () => {
    let node: Record<string, unknown> = {
        type: "component",
        id: "node-0",
        assetKey: "level2/Box",
        zIndex: 0,
        locked: false,
        props: {},
        transform: transformV4,
        children: [],
    }
    for (let depth = 1; depth <= 20; depth += 1) {
        node = {
            ...node,
            id: `node-${depth}`,
            children: [node],
        }
    }

    const result = webpageDocumentSchema.safeParse({
        version: 4,
        canvas,
        components: [node],
    })

    assert.equal(result.success, false)
})
