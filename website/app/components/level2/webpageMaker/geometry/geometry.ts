export type AxisDimension = { scale: number; offset: number }

export function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max))
}

export function axisToPixels(value: AxisDimension, parentSize: number) {
    return value.scale * parentSize / 100 + value.offset
}

export function axisFromPixels(value: number, parentSize: number, scale: number): AxisDimension {
    return {
        scale,
        offset: value - scale * parentSize / 100,
    }
}

export function axisFromPixelsPreservingOffset(value: number, parentSize: number, offset: number): AxisDimension {
    return {
        scale: Math.max(0, (value - offset) / parentSize * 100),
        offset,
    }
}

export function dimensionCss(value: AxisDimension) {
    return `calc(${value.scale}% + ${value.offset}px)`
}
