import type { ElementTransform } from "../model/types"

export function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max))
}

export function sizeToPixels(
    value: number,
    axis: "width" | "height",
    unit: ElementTransform["size"]["unit"],
    bounds: DOMRect,
) {
    if (unit === "pixel") {
        return value
    }

    return value * (axis === "width" ? bounds.width : bounds.height) / 100
}

export function pixelsToSize(
    value: number,
    axis: "width" | "height",
    unit: ElementTransform["size"]["unit"],
    bounds: DOMRect,
) {
    if (unit === "pixel") {
        return value
    }

    return value / (axis === "width" ? bounds.width : bounds.height) * 100
}

export function isSizeUnit(value: string): value is "window-percent" | "pixel" {
    return value === "window-percent" || value === "pixel"
}
