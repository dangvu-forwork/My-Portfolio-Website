import type { ComponentType } from "react"
import FileInput from "./inputBehaviors/FileInput"
import SwitchInput from "./inputBehaviors/SwitchInput"
import TextInput from "./inputBehaviors/TextInput"
import { parseSwitchInputOptions } from "./inputBehaviors/types"
import type {
    EditablePropertyBehavior,
    InputBehaviorName,
    InputBehaviorProps,
    InputValue,
} from "./inputBehaviors/types"

const inputBehaviors: Record<InputBehaviorName, ComponentType<InputBehaviorProps>> = {
    TextInput,
    FileInput,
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
                const behaviorName: InputBehaviorName =
                    definition === "TextInput" || definition === "FileInput"
                        ? definition
                        : "SwitchInput"
                const options = definition.startsWith("SwitchInput:")
                    ? parseSwitchInputOptions(definition)
                    : undefined
                const InputBehavior = inputBehaviors[behaviorName]

                return (
                    <label className="property-editor__field" key={propertyName}>
                        <span>{propertyName}</span>
                        <InputBehavior
                            label={propertyName}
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
