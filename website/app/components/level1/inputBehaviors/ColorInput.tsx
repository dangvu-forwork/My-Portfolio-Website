import type { InputBehaviorProps } from "./types"

function pickerColor(value: InputBehaviorProps["value"]) {
    if (typeof value !== "string") {
        return "#000000"
    }

    if (/^#[0-9a-f]{6}$/i.test(value)) {
        return value
    }

    if (/^#[0-9a-f]{3}$/i.test(value)) {
        return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
    }

    return "#000000"
}

export default function ColorInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    return (
        <div className="color-input">
            <input
                type="text"
                aria-label={`${label} hex value`}
                value={typeof value === "string" ? value : ""}
                placeholder="#000000"
                disabled={disabled}
                onChange={event => onChange(event.currentTarget.value)}
            />
            <details>
                <summary>Choose color</summary>
                <input
                    type="color"
                    aria-label={`${label} color picker`}
                    value={pickerColor(value)}
                    disabled={disabled}
                    onChange={event => onChange(event.currentTarget.value)}
                />
            </details>
        </div>
    )
}
