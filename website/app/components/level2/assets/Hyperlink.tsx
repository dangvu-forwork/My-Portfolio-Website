import Text, {
    defaultProps as textDefaultProps,
    editableProperties as textEditableProperties,
    type TextComponentProps,
} from "./Text"
import type { EditablePropertyBehavior } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    ...textEditableProperties,
    href: "TextInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface HyperlinkProps extends TextComponentProps {
    href: string
    isEditing?: boolean
}

export const defaultProps: HyperlinkProps = {
    ...textDefaultProps,
    href: "https://example.com",
}

function safeHref(value: string) {
    const href = value.trim()
    const scheme = href.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase()
    if (scheme && !["http", "https", "mailto", "tel"].includes(scheme)) {
        return "#"
    }
    return href || "#"
}

export default function Hyperlink({
    href,
    isEditing = false,
    ...textProps
}: HyperlinkProps) {
    return (
        <a
            href={safeHref(href)}
            onClick={event => {
                if (isEditing) {
                    event.preventDefault()
                }
            }}
            style={{
                display: "block",
                width: "100%",
                height: "100%",
                color: "inherit",
                textDecoration: "underline",
            }}
        >
            <Text {...textProps} />
        </a>
    )
}
