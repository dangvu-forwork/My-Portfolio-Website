import type { InputBehaviorProps } from "./types"

export default function TextAreaInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    return (
        <textarea
            aria-label={label}
            value={typeof value === "string" ? value : ""}
            disabled={disabled}
            onChange={event => onChange(event.currentTarget.value)}
        />
    )
}
