import { useEffect, useState } from "react"
import type { FileInputValue, InputBehaviorProps } from "./types"

function isFileInputValue(value: InputBehaviorProps["value"]): value is FileInputValue {
    return typeof value === "object" && value !== null && "dataUrl" in value
}

export default function ImageInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    const [mode, setMode] = useState<"url" | "file">(
        isFileInputValue(value) ? "file" : "url",
    )
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (typeof value === "string") {
            setMode("url")
        } else if (isFileInputValue(value)) {
            setMode("file")
        }
    }, [value])

    function handleModeChange(nextMode: "url" | "file") {
        setMode(nextMode)
        setError(null)
        if (nextMode === "url" && typeof value !== "string") {
            onChange("")
        } else if (nextMode === "file" && typeof value === "string") {
            onChange(null)
        }
    }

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
        <div className="image-input">
            <select
                aria-label={`${label} source`}
                value={mode}
                disabled={disabled}
                onChange={event => handleModeChange(event.currentTarget.value as "url" | "file")}
            >
                <option value="url">URL</option>
                <option value="file">Local file</option>
            </select>
            {mode === "url" ? (
                <input
                    type="url"
                    aria-label={`${label} URL`}
                    value={typeof value === "string" ? value : ""}
                    disabled={disabled}
                    onChange={event => onChange(event.currentTarget.value)}
                />
            ) : (
                <>
                    <input
                        type="file"
                        accept="image/*"
                        aria-label={`${label} local file`}
                        disabled={disabled}
                        onChange={event => handleFileChange(event.currentTarget.files?.[0])}
                    />
                    {isFileInputValue(value) && <span>{value.name}</span>}
                </>
            )}
            {error && <span role="alert">{error}</span>}
        </div>
    )
}
