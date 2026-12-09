import { imageEffectsStyle, resolveImageEffects } from "../../level1/inputBehaviors/ImageEffectsInput"
import { defaultImageEffects, type EditablePropertyBehavior, type InputValue } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    image: "ImageInput",
    altText: "TextInput",
    fit: 'SwitchInput:"stretch"|"contain"|"cover"',
    imageEffects: "ImageEffectsInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface ImageComponentProps {
    image?: InputValue
    src?: InputValue
    imageFile?: InputValue
    imageEffects?: InputValue
    altText: string
    fit: "stretch" | "contain" | "cover"
    hue?: string
    saturation?: string
    brightness?: string
}

export const defaultProps: ImageComponentProps = {
    image: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=80",
    altText: "A cat sitting and looking toward the camera",
    fit: "contain",
    imageEffects: defaultImageEffects,
}

export default function Image({
    image,
    src,
    imageFile,
    imageEffects,
    altText,
    fit,
    hue,
    saturation,
    brightness,
}: ImageComponentProps) {
    const imageValue = image !== undefined
        ? image
        : imageFile !== undefined && imageFile !== null
            ? imageFile
            : src
    const imageSrc = typeof imageValue === "object" &&
        imageValue !== null &&
        "dataUrl" in imageValue
        ? imageValue.dataUrl
        : typeof imageValue === "string"
            ? imageValue
            : undefined
    const objectFit = fit === "stretch" ? "fill" : fit
    const effects = resolveImageEffects(imageEffects, { hue, saturation, brightness })
    return (
        <img
            src={imageSrc}
            alt={altText}
            style={{
                display: "block",
                width: "100%",
                height: "100%",
                objectFit,
                ...imageEffectsStyle(effects),
            }}
        />
    )
}
