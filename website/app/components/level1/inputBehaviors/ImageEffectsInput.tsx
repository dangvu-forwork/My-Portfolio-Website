import type { CSSProperties } from "react"
import type { ImageEffectsValue, InputBehaviorProps, InputValue } from "./types"
import { defaultImageEffects } from "./types"

const controls = [
    { key: "hue", label: "Hue", min: -180, max: 180, unit: "°" },
    { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%" },
    { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
    { key: "opacity", label: "Opacity", min: 0, max: 100, unit: "%" },
] as const

type LegacyImageEffects = Partial<Record<keyof ImageEffectsValue, InputValue>>

function numericValue(value: unknown, fallback: number) {
    if (value === null || value === undefined || typeof value === "object" ||
        typeof value === "string" && value.trim() === "") {
        return fallback
    }
    const parsed = typeof value === "number" ? value : Number(value)
    return Number.isFinite(parsed) ? parsed : fallback
}

export function resolveImageEffects(
    value: InputValue | undefined,
    legacy?: LegacyImageEffects,
): ImageEffectsValue {
    const stored = value !== null && typeof value === "object" && "hue" in value ? value : undefined
    const source = stored ?? legacy

    return {
        hue: numericValue(source?.hue, defaultImageEffects.hue),
        saturation: numericValue(source?.saturation, defaultImageEffects.saturation),
        brightness: numericValue(source?.brightness, defaultImageEffects.brightness),
        opacity: Math.min(100, Math.max(0, numericValue(source?.opacity, defaultImageEffects.opacity))),
    }
}

export function imageEffectsStyle(effects: ImageEffectsValue): CSSProperties {
    return {
        filter: [
            `hue-rotate(${effects.hue}deg)`,
            `saturate(${Math.max(0, effects.saturation)}%)`,
            `brightness(${Math.max(0, effects.brightness)}%)`,
        ].join(" "),
        opacity: effects.opacity / 100,
    }
}

export default function ImageEffectsInput({ label, value, onChange, disabled }: InputBehaviorProps) {
    const effects = resolveImageEffects(value)

    return (
        <div className="image-effects-input" role="group" aria-label={label}>
            {controls.map(({ key, label: controlLabel, min, max, unit }) => {
                const currentValue = Math.min(max, Math.max(min, effects[key]))
                return (
                    <div className="image-effects-input__control" key={key}>
                        <span>{controlLabel}</span>
                        <input
                            type="range"
                            aria-label={`${label} ${controlLabel}`}
                            min={min}
                            max={max}
                            step="1"
                            value={currentValue}
                            disabled={disabled}
                            onChange={event => onChange({
                                ...effects,
                                [key]: Number(event.currentTarget.value),
                            })}
                        />
                        <output>{currentValue}{unit}</output>
                    </div>
                )
            })}
        </div>
    )
}
