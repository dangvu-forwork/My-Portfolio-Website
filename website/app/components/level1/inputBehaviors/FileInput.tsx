import { useState } from "react"
import type { FileInputValue, InputBehaviorProps } from "./types"

function isFileInputValue(value: InputBehaviorProps["value"]): value is FileInputValue {
    return typeof value === "object" && value !== null && "dataUrl" in value
}

export default function FileInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    const [error, setError] = useState<string | null>(null)

    function handleFileChange(file: File | undefined) {
        setError(null)
        if (!file) {
            return
        }

        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== "string") {
                setError("The selected file could not be read.")
                return
            }

            onChange({
                name: file.name,
                type: file.type,
                dataUrl: reader.result,
            })
        }
        reader.onerror = () => {
            setError(reader.error?.message ?? "The selected file could not be read.")
        }

        try {
            reader.readAsDataURL(file)
        } catch (readError) {
            setError(
                readError instanceof Error
                    ? readError.message
                    : "The selected file could not be read.",
            )
        }
    }

    return (
        <>
            <input
                type="file"
                aria-label={label}
                disabled={disabled}
                onChange={event => handleFileChange(event.currentTarget.files?.[0])}
            />
            {isFileInputValue(value) && <span>{value.name}</span>}
            {error && <span role="alert">{error}</span>}
        </>
    )
}
