import type { ComponentType } from "react"
import {
    defaultImageEffects,
    parseSwitchInputOptions,
    type EditablePropertyBehavior,
    type InputValue,
} from "../../../level1/inputBehaviors/types"
import type { ComponentAsset } from "./types"

type AssetModule = Record<string, unknown>

const assetModules = import.meta.glob<AssetModule>("../../../level*/assets/*.tsx", {
    eager: true,
})

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isComponentType(value: unknown): value is ComponentType<Record<string, unknown>> {
    return typeof value === "function" ||
        (typeof value === "object" && value !== null && "$$typeof" in value)
}

function isInputValue(value: unknown): value is InputValue {
    if (typeof value === "string" || value === null) {
        return true
    }

    if (!isRecord(value)) {
        return false
    }

    const isImageEffectsValue = ["hue", "saturation", "brightness", "opacity"].every(
        key => typeof value[key] === "number" && Number.isFinite(value[key]),
    )
    return isImageEffectsValue || (
        typeof value.name === "string" &&
        typeof value.type === "string" &&
        typeof value.dataUrl === "string"
    )
}

function isInputValueRecord(value: unknown): value is Record<string, InputValue> {
    return isRecord(value) && Object.values(value).every(isInputValue)
}

function isEditablePropertyBehavior(value: unknown): value is EditablePropertyBehavior {
    if (
        value === "AlignmentInput" ||
        value === "ColorInput" ||
        value === "TextInput" ||
        value === "TextAreaInput" ||
        value === "FileInput" ||
        value === "ImageInput" ||
        value === "ImageEffectsInput"
    ) {
        return true
    }

    return typeof value === "string" &&
        value.startsWith("SwitchInput:") &&
        parseSwitchInputOptions(value).length > 0
}

function isEditableProperties(value: unknown): value is Record<string, EditablePropertyBehavior> {
    return isRecord(value) &&
        Object.keys(value).length > 0 &&
        Object.values(value).every(isEditablePropertyBehavior)
}

function discoverAssets() {
    const assets: ComponentAsset[] = []
    const issues: string[] = []

    for (const [path, module] of Object.entries(assetModules)) {
        const pathMatch = path.match(/(?:^|\/)level(\d+)\/assets\/([^/]+)\.tsx$/)
        const localLevelTwoMatch = path.match(/^\.\.\/\.\.\/assets\/([^/]+)\.tsx$/)
        const levelNumber = pathMatch ? Number(pathMatch[1]) : localLevelTwoMatch ? 2 : 0
        const assetName = pathMatch?.[2] ?? localLevelTwoMatch?.[1]
        if (levelNumber < 2 || !assetName) {
            continue
        }

        const levelName = `level${levelNumber}`
        if (!isComponentType(module.default) || !isEditableProperties(module.editableProperties)) {
            issues.push(`${levelName}/assets/${assetName}.tsx must export a component and editableProperties.`)
            continue
        }

        const defaultProps = module.defaultProps
        if (defaultProps !== undefined && !isInputValueRecord(defaultProps)) {
            issues.push(`${levelName}/assets/${assetName}.tsx exports invalid defaultProps.`)
            continue
        }

        assets.push({
            id: `${levelName}/${assetName}`,
            levelName,
            name: assetName,
            Component: module.default,
            editableProperties: {
                ...module.editableProperties,
                componentOpacity: module.editableProperties.componentOpacity ?? "TextInput",
            },
            defaultProps: {
                ...(isInputValueRecord(defaultProps) ? defaultProps : {}),
                componentOpacity: isInputValueRecord(defaultProps)
                    ? defaultProps.componentOpacity ?? defaultProps.opacity ?? "100"
                    : "100",
            },
        })
    }

    assets.sort((first, second) =>
        first.levelName.localeCompare(second.levelName) || first.name.localeCompare(second.name),
    )
    return { assets, issues }
}

export const { assets: componentAssets, issues: componentAssetIssues } = discoverAssets()
export const assetsById = Object.fromEntries(componentAssets.map(asset => [asset.id, asset]))

export function getComponentOpacity(value: InputValue | undefined) {
    const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : 100
    return (Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 100) / 100
}

export function getDefaultProps(asset: ComponentAsset): Record<string, InputValue> {
    const props = { ...asset.defaultProps }

    for (const [propertyName, behavior] of Object.entries(asset.editableProperties)) {
        if (propertyName in props) {
            continue
        }

        if (behavior === "FileInput" || behavior === "ImageInput") {
            props[propertyName] = null
        } else if (behavior === "AlignmentInput") {
            props[propertyName] = "Left"
        } else if (behavior === "ImageEffectsInput") {
            props[propertyName] = defaultImageEffects
        } else if (behavior.startsWith("SwitchInput:")) {
            props[propertyName] = parseSwitchInputOptions(behavior)[0] ?? ""
        } else if (behavior === "ColorInput") {
            props[propertyName] = "#000000"
        } else {
            props[propertyName] = ""
        }
    }

    return props
}
