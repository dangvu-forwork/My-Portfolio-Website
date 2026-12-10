import type { InputBehaviorProps } from "./types"

const alignmentOptions = ["Left", "Center", "Right"] as const

export default function AlignmentInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    const selectedValue = value === "Center" || value === "Right" ? value : "Left"

    return (
        <select
            aria-label={label}
            value={selectedValue}
            disabled={disabled}
            onChange={event => onChange(event.currentTarget.value)}
        >
            {alignmentOptions.map(option => (
                <option key={option} value={option}>{option}</option>
            ))}
        </select>
    )
}
