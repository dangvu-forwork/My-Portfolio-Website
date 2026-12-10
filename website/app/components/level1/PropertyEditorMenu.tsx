import type { ComponentType } from "react"
import AlignmentInput from "./inputBehaviors/AlignmentInput"
import ColorInput from "./inputBehaviors/ColorInput"
import FileInput from "./inputBehaviors/FileInput"
import ImageEffectsInput from "./inputBehaviors/ImageEffectsInput"
import ImageInput from "./inputBehaviors/ImageInput"
import SwitchInput from "./inputBehaviors/SwitchInput"
import TextAreaInput from "./inputBehaviors/TextAreaInput"
import TextInput from "./inputBehaviors/TextInput"
import { parseSwitchInputOptions } from "./inputBehaviors/types"
import type {
    EditablePropertyBehavior,
    InputBehaviorName,
    InputBehaviorProps,
    InputValue,
} from "./inputBehaviors/types"

const inputBehaviors: Record<InputBehaviorName, ComponentType<InputBehaviorProps>> = {
    AlignmentInput,
    ColorInput,
    TextInput,
    TextAreaInput,
    FileInput,
    ImageInput,
    ImageEffectsInput,
    SwitchInput,
}

export interface EditableComponentProps {
    editableProperties: Record<string, EditablePropertyBehavior>
    values: Record<string, InputValue>
    onChange: (propertyName: string, value: InputValue) => void
    disabled?: boolean
}

interface Props {
    componentProps: EditableComponentProps
}

export default function PropertyEditorMenu({ componentProps }: Props) {
    return (
        <div className="property-editor">
            {Object.entries(componentProps.editableProperties).map(([propertyName, definition]) => {
                const propertyLabel = propertyName === "componentOpacity" ? "Component opacity" : propertyName
                const behaviorName: InputBehaviorName =
                    definition === "AlignmentInput" ||
                    definition === "ColorInput" ||
                    definition === "TextInput" ||
                    definition === "TextAreaInput" ||
                    definition === "FileInput" ||
                    definition === "ImageInput" ||
                    definition === "ImageEffectsInput"
                        ? definition
                        : "SwitchInput"
                const options = definition.startsWith("SwitchInput:")
                    ? parseSwitchInputOptions(definition)
                    : undefined
                const InputBehavior = inputBehaviors[behaviorName]

                if (definition === "ImageEffectsInput") {
                    return (
                        <div className="property-editor__field" key={propertyName}>
                            <span>Image effects</span>
                            <ImageEffectsInput
                                label="Image effects"
                                value={componentProps.values[propertyName] ?? null}
                                onChange={value => componentProps.onChange(propertyName, value)}
                                disabled={componentProps.disabled}
                            />
                        </div>
                    )
                }

                return (
                    <label className="property-editor__field" key={propertyName}>
                        <span>{propertyLabel}</span>
                        <InputBehavior
                            label={propertyLabel}
                            value={componentProps.values[propertyName] ?? null}
                            onChange={value => componentProps.onChange(propertyName, value)}
                            options={options}
                            disabled={componentProps.disabled}
                        />
                    </label>
                )
            })}
        </div>
    )
}
