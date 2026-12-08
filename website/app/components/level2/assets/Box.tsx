import type { EditablePropertyBehavior, InputValue } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    fillColor: "TextInput",
    borderColor: "TextInput",
    borderWidth: "TextInput",
    borderRadius: "TextInput",
    backgroundImage: "TextInput",
    backgroundFile: "FileInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface BoxComponentProps {
    fillColor: string
    borderColor: string
    borderWidth: string
    borderRadius: string
    backgroundImage: string
    backgroundFile: InputValue
}

export const defaultProps: BoxComponentProps = {
    fillColor: "#4f9bd9",
    borderColor: "#23618f",
    borderWidth: "2",
    borderRadius: "0",
    backgroundImage: "",
    backgroundFile: null,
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
    backgroundImage,
    backgroundFile,
}: BoxComponentProps) {
    const backgroundUrl = (typeof backgroundFile === "object" && backgroundFile !== null
        ? backgroundFile.dataUrl
        : "") ||
        (backgroundImage ? backgroundImage.replace(/["\\\n\r]/g, "") : "")
    return (
        <div
            style={{
                boxSizing: "border-box",
                width: "100%",
                height: "100%",
                backgroundColor: fillColor,
                backgroundImage: backgroundUrl ? `url("${backgroundUrl}")` : undefined,
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                border: `${nonNegativeNumber(borderWidth)}px solid ${borderColor}`,
                borderRadius: `${nonNegativeNumber(borderRadius)}px`,
            }}
        />
    )
}
