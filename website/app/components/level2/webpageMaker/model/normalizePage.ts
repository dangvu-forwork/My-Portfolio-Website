import { resolveImageEffects } from "../../../level1/inputBehaviors/ImageEffectsInput"
import { defaultImageEffects, type InputValue } from "../../../level1/inputBehaviors/types"
import type { ElementTransform, PageComponent, PageGroup, PageNode, WebpageDocument } from "./types"

interface LegacyTransform {
    position: { x: number; y: number; unit: "canvas-percent" | "group-percent" }
    size: { width: number; height: number; unit: "window-percent" | "pixel" | "group-percent" }
}

interface LegacyComponent {
    type: "component"
    id: string
    assetKey: string
    zIndex: number
    locked: boolean
    groupedSizeUnit?: "window-percent" | "pixel"
    props: Record<string, InputValue>
    transform: LegacyTransform
}

interface LegacyGroup {
    type: "group"
    id: string
    name: string
    zIndex: number
    locked: boolean
    children: LegacyComponent[]
    transform: LegacyTransform
}

export interface LegacyWebpageDocument {
    version: 3
    canvas: WebpageDocument["canvas"]
    components: (LegacyComponent | LegacyGroup)[]
}

type VersionedDocument = WebpageDocument | LegacyWebpageDocument

function axis(scale: number, offset = 0) {
    return { scale, offset }
}

function normalizeTransform(transform: LegacyTransform): ElementTransform {
    return {
        position: {
            x: axis(transform.position.x),
            y: axis(transform.position.y),
        },
        size: {
            width: axis(
                transform.size.unit === "pixel" ? 0 : transform.size.width,
                transform.size.unit === "pixel" ? transform.size.width : 0,
            ),
            height: axis(
                transform.size.unit === "pixel" ? 0 : transform.size.height,
                transform.size.unit === "pixel" ? transform.size.height : 0,
            ),
        },
    }
}

function normalizeProps(props: Record<string, InputValue>, assetKey: string) {
    const next = { ...props }
    const hasImageEffects = assetKey.endsWith("/Image") || assetKey.endsWith("/Box")
    if (assetKey.endsWith("/Image") && !("image" in next)) {
        next.image = next.imageFile ?? next.src ?? null
    }
    if (assetKey.endsWith("/Box") && !("background" in next)) {
        next.background = next.backgroundFile ?? next.backgroundImage ?? null
    }
    if (hasImageEffects && !("imageEffects" in next)) {
        next.imageEffects = resolveImageEffects(undefined, {
            hue: next.hue,
            saturation: next.saturation,
            brightness: next.brightness,
        })
    }
    if (hasImageEffects) {
        delete next.hue
        delete next.saturation
        delete next.brightness
    }
    delete next.src
    delete next.imageFile
    delete next.backgroundImage
    delete next.backgroundFile
    return next
}

function normalizeComponent(component: LegacyComponent): PageComponent {
    return {
        type: "component",
        id: component.id,
        assetKey: component.assetKey,
        zIndex: component.zIndex,
        locked: component.locked,
        props: normalizeProps(component.props, component.assetKey),
        transform: normalizeTransform(component.transform),
        children: [],
    }
}

function normalizeNode(node: LegacyComponent | LegacyGroup): PageNode {
    if (node.type === "component") {
        return normalizeComponent(node)
    }

    const group: PageGroup = {
        type: "group",
        id: node.id,
        name: node.name,
        zIndex: node.zIndex,
        locked: node.locked,
        transform: normalizeTransform(node.transform),
        children: node.children.map(normalizeComponent),
    }
    return group
}

export function normalizePageDocument(document: VersionedDocument): WebpageDocument {
    if (document.version === 4) {
        return {
            ...document,
            canvas: {
                ...document.canvas,
                background: {
                    ...document.canvas.background,
                    imageEffects: document.canvas.background.imageEffects ?? defaultImageEffects,
                },
            },
            components: document.components.map(normalizeCurrentNode),
        }
    }

    return {
        ...document,
        version: 4,
        canvas: {
            ...document.canvas,
            background: {
                ...document.canvas.background,
                imageEffects: document.canvas.background.imageEffects ?? defaultImageEffects,
            },
        },
        components: document.components.map(normalizeNode),
    }
}

function normalizeCurrentNode(node: PageNode): PageNode {
    if (node.type === "component") {
        return {
            ...node,
            props: normalizeProps(node.props, node.assetKey),
            children: node.children.map(normalizeCurrentNode),
        }
    }
    return { ...node, children: node.children.map(normalizeCurrentNode) }
}
