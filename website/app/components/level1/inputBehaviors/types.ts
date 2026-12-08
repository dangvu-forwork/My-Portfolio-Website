export interface FileInputValue {
    name: string
    type: string
    dataUrl: string
}

export type InputValue = string | FileInputValue | null
export type InputBehaviorName = "TextInput" | "FileInput" | "SwitchInput"
export type EditablePropertyBehavior =
    | "TextInput"
    | "FileInput"
    | `SwitchInput:${string}`

export interface InputBehaviorProps {
    label: string
    value: InputValue
    onChange: (value: InputValue) => void
    options?: string[]
    disabled?: boolean
}

export function parseSwitchInputOptions(definition: string): string[] {
    if (!definition.startsWith("SwitchInput:")) {
        return []
    }

    const options: string[] = []
    for (const rawOption of definition.slice("SwitchInput:".length).split("|")) {
        const option = rawOption.trim()
        if (!option) {
            return []
        }

        const quote = option[0]
        if (quote === "\"" || quote === "'") {
            if (option[option.length - 1] !== quote || option.length < 2) {
                return []
            }
            options.push(option.slice(1, -1))
        } else {
            if (option.includes("\"") || option.includes("'")) {
                return []
            }
            options.push(option)
        }
    }

    return options.length > 0 && options.every(Boolean) ? options : []
}
