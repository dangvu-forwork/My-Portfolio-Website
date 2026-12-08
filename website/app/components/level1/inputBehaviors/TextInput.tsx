import type { InputBehaviorProps } from "./types"

export default function TextInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    return (
        <input
            type="text"
            aria-label={label}
            value={typeof value === "string" ? value : ""}
            disabled={disabled}
            onChange={event => onChange(event.currentTarget.value)}
        />
    )
}
