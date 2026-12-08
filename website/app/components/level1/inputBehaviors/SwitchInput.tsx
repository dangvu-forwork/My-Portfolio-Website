import type { InputBehaviorProps } from "./types"

export default function SwitchInput({ label, value, onChange, options = [], disabled }: InputBehaviorProps) {
    if (options.length === 0) {
        throw new Error(`SwitchInput "${label}" requires at least one option.`)
    }

    const selectedValue = typeof value === "string" && options.includes(value)
        ? value
        : options[0]

    return (
        <select
            aria-label={label}
            value={selectedValue}
            disabled={disabled}
            onChange={event => onChange(event.currentTarget.value)}
        >
            {options.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
    )
}
