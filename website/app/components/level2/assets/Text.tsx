import type { EditablePropertyBehavior } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    text: "TextInput",
    fontSize: "TextInput",
    bold: 'SwitchInput:"Off"|"On"',
    italic: 'SwitchInput:"Off"|"On"',
} as const satisfies Record<string, EditablePropertyBehavior>

export interface TextComponentProps {
    text: string
    fontSize: string
    bold: string
    italic: string
}

export const defaultProps: TextComponentProps = {
    text: "Text",
    fontSize: "24",
    bold: "Off",
    italic: "Off",
}

export default function Text({ text, fontSize, bold, italic }: TextComponentProps) {
    const parsedFontSize = Number.parseFloat(fontSize)
    return (
        <p
            style={{
                margin: 0,
                fontSize: `${Number.isFinite(parsedFontSize) && parsedFontSize > 0 ? parsedFontSize : 24}px`,
                fontWeight: bold === "On" ? "bold" : "normal",
                fontStyle: italic === "On" ? "italic" : "normal",
            }}
        >
            {text}
        </p>
    )
}
