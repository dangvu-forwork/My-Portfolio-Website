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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value)
}

function isImageEffects(value: unknown) {
    return isRecord(value) &&
        isFiniteNumber(value.hue) && value.hue >= -180 && value.hue <= 180 &&
        isFiniteNumber(value.saturation) && value.saturation >= 0 && value.saturation <= 200 &&
        isFiniteNumber(value.brightness) && value.brightness >= 0 && value.brightness <= 200 &&
        isFiniteNumber(value.opacity) && value.opacity >= 0 && value.opacity <= 100
}

function isInputValue(value: unknown): value is InputValue {
    if (value === null || typeof value === "string") {
        return typeof value !== "string" || value.length <= 100_000
    }
    if (!isRecord(value)) {
        return false
    }
    if ("hue" in value || "saturation" in value || "brightness" in value || "opacity" in value) {
        return isImageEffects(value)
    }
    return typeof value.name === "string" && value.name.length > 0 && value.name.length <= 255 &&
        typeof value.type === "string" && value.type.length > 0 && value.type.length <= 100 &&
        typeof value.dataUrl === "string" && value.dataUrl.length > 0 && value.dataUrl.length <= 2_000_000
}

function isProps(value: unknown): value is Record<string, InputValue> {
    return isRecord(value) && Object.values(value).every(isInputValue)
}

function isCurrentTransform(value: unknown): value is ElementTransform {
    if (!isRecord(value) || !isRecord(value.position) || !isRecord(value.size)) {
        return false
    }
    const positionIsValid = (axis: unknown) => isRecord(axis) &&
        isFiniteNumber(axis.scale) && axis.scale >= -10_000 && axis.scale <= 10_000 &&
        isFiniteNumber(axis.offset) && axis.offset >= -10_000_000 && axis.offset <= 10_000_000
    const sizeIsValid = (axis: unknown) => isRecord(axis) &&
        isFiniteNumber(axis.scale) && axis.scale >= 0 && axis.scale <= 10_000 &&
        isFiniteNumber(axis.offset) && axis.offset >= 0 && axis.offset <= 10_000_000
    return positionIsValid(value.position.x) && positionIsValid(value.position.y) &&
        sizeIsValid(value.size.width) && sizeIsValid(value.size.height)
}

function isLegacyTransform(value: unknown): value is LegacyTransform {
    if (!isRecord(value) || !isRecord(value.position) || !isRecord(value.size)) {
        return false
    }
    const position = value.position
    const size = value.size
    return isFiniteNumber(position.x) && isFiniteNumber(position.y) &&
        (position.unit === "canvas-percent" || position.unit === "group-percent") &&
        isFiniteNumber(size.width) && size.width > 0 && size.width <= 10_000 &&
        isFiniteNumber(size.height) && size.height > 0 && size.height <= 10_000 &&
        (size.unit === "window-percent" || size.unit === "pixel" || size.unit === "group-percent")
}

function isCanvas(value: unknown): value is WebpageDocument["canvas"] {
    if (
        !isRecord(value) ||
        value.width !== 100 ||
        !isFiniteNumber(value.height) ||
        value.height < 100 ||
        value.height > 10_000 ||
        value.unit !== "window-percent" ||
        !isRecord(value.background)
    ) {
        return false
    }
    const background = value.background
    return typeof background.color === "string" && background.color.length > 0 && background.color.length <= 32 &&
        typeof background.imageUrl === "string" && background.imageUrl.length <= 4_000 &&
        typeof background.showGrid === "boolean" &&
        (background.imageEffects === undefined || isImageEffects(background.imageEffects))
}

function validateNodes(value: unknown, version: 3 | 4) {
    const ids = new Set<string>()
    let nodeCount = 0

    function inspect(nodes: unknown, depth: number): boolean {
        if (!Array.isArray(nodes) || nodes.length > 200 || depth > 20) {
            return false
        }

        for (const candidate of nodes) {
            nodeCount++
            if (nodeCount > 500 || !isRecord(candidate)) {
                return false
            }
            if (
                (candidate.type !== "component" && candidate.type !== "group") ||
                typeof candidate.id !== "string" ||
                candidate.id.length === 0 ||
                candidate.id.length > 128 ||
                ids.has(candidate.id) ||
                !isFiniteNumber(candidate.zIndex) ||
                !Number.isInteger(candidate.zIndex) ||
                candidate.zIndex < -10_000 ||
                candidate.zIndex > 10_000 ||
                typeof candidate.locked !== "boolean" ||
                !isLegacyTransform(candidate.transform) && version === 3 ||
                !isCurrentTransform(candidate.transform) && version === 4
            ) {
                return false
            }
            ids.add(candidate.id)

            if (candidate.type === "component") {
                if (
                    typeof candidate.assetKey !== "string" ||
                    candidate.assetKey.length === 0 ||
                    candidate.assetKey.length > 128 ||
                    !isProps(candidate.props)
                ) {
                    return false
                }
                if (version === 3) {
                    if (candidate.children !== undefined || (candidate.groupedSizeUnit !== undefined &&
                        candidate.groupedSizeUnit !== "window-percent" && candidate.groupedSizeUnit !== "pixel")) {
                        return false
                    }
                } else if (!inspect(candidate.children, depth + 1)) {
                    return false
                }
            } else if (
                typeof candidate.name !== "string" ||
                candidate.name.length === 0 ||
                candidate.name.length > 128 ||
                !inspect(candidate.children, depth + 1)
            ) {
                return false
            }
        }
        return true
    }

    return inspect(value, 1)
}

function isVersionedDocument(value: unknown): value is VersionedDocument {
    if (
        !isRecord(value) ||
        (value.version !== 3 && value.version !== 4) ||
        !isCanvas(value.canvas) ||
        !validateNodes(value.components, value.version)
    ) {
        return false
    }
    return true
}

export function parsePageDocument(value: unknown): WebpageDocument {
    if (!isVersionedDocument(value)) {
        throw new Error("The selected JSON file is not a valid Webpage Maker page.")
    }
    return normalizePageDocument(value)
}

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
