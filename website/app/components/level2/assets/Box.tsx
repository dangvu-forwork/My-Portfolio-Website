import { imageEffectsStyle, resolveImageEffects } from "../../level1/inputBehaviors/ImageEffectsInput"
import { defaultImageEffects, type EditablePropertyBehavior, type InputValue } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    fillColor: "ColorInput",
    borderColor: "ColorInput",
    borderWidth: "TextInput",
    borderRadius: "TextInput",
    background: "ImageInput",
    imageEffects: "ImageEffectsInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface BoxComponentProps {
    fillColor: string
    borderColor: string
    borderWidth: string
    borderRadius: string
    background?: InputValue
    backgroundImage?: string
    backgroundFile?: InputValue
    imageEffects?: InputValue
    hue?: string
    saturation?: string
    brightness?: string
}

export const defaultProps: BoxComponentProps = {
    fillColor: "#4f9bd9",
    borderColor: "#23618f",
    borderWidth: "2",
    borderRadius: "0",
    background: "",
    imageEffects: defaultImageEffects,
}

function nonNegativeNumber(value: string) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

export default function Box({
    fillColor,
    borderColor,
    borderWidth,
    borderRadius,
    background,
    backgroundImage,
    backgroundFile,
    imageEffects,
    hue,
    saturation,
    brightness,
}: BoxComponentProps) {
    const backgroundValue = background !== undefined
        ? background
        : backgroundFile !== undefined && backgroundFile !== null
            ? backgroundFile
            : backgroundImage ?? ""
    const backgroundUrl = typeof backgroundValue === "object" &&
        backgroundValue !== null &&
        "dataUrl" in backgroundValue
        ? backgroundValue.dataUrl
        : typeof backgroundValue === "string"
            ? backgroundValue.replace(/["\\\n\r]/g, "")
            : ""
    const effects = resolveImageEffects(imageEffects, { hue, saturation, brightness })
    return (
        <div
            style={{
                position: "relative",
                boxSizing: "border-box",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                backgroundColor: fillColor,
                border: `${nonNegativeNumber(borderWidth)}px solid ${borderColor}`,
                borderRadius: `${nonNegativeNumber(borderRadius)}px`,
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage: backgroundUrl ? `url("${backgroundUrl}")` : undefined,
                    backgroundPosition: "center",
                    backgroundRepeat: "no-repeat",
                    backgroundSize: "cover",
                    ...imageEffectsStyle(effects),
                }}
            />
        </div>
    )
}
