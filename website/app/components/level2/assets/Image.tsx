import type { EditablePropertyBehavior, InputValue } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    src: "TextInput",
    imageFile: "FileInput",
    altText: "TextInput",
    fit: 'SwitchInput:"stretch"|"contain"|"cover"',
    hue: "TextInput",
    saturation: "TextInput",
    brightness: "TextInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface ImageComponentProps {
    src: InputValue
    imageFile: InputValue
    altText: string
    fit: "stretch" | "contain" | "cover"
    hue: string
    saturation: string
    brightness: string
}

export const defaultProps: ImageComponentProps = {
    src: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=80",
    imageFile: null,
    altText: "A cat sitting and looking toward the camera",
    fit: "contain",
    hue: "0",
    saturation: "100",
    brightness: "100",
}

function filterAmount(value: string, fallback: number) {
    const amount = Number(value)
    return Number.isFinite(amount) ? amount : fallback
}

export default function Image({
    src,
    imageFile,
    altText,
    fit,
    hue,
    saturation,
    brightness,
}: ImageComponentProps) {
    const imageSrc = typeof imageFile === "object" && imageFile !== null
        ? imageFile.dataUrl
        : typeof src === "string" ? src : src?.dataUrl
    const objectFit = fit === "stretch" ? "fill" : fit
    const imageFilter = [
        `hue-rotate(${filterAmount(hue, 0)}deg)`,
        `saturate(${Math.max(0, filterAmount(saturation, 100))}%)`,
        `brightness(${Math.max(0, filterAmount(brightness, 100))}%)`,
    ].join(" ")
    return <img src={imageSrc} alt={altText} style={{ objectFit, filter: imageFilter }} />
}
