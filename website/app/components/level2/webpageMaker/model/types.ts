import type { ComponentType } from "react"
import type { EditablePropertyBehavior, ImageEffectsValue, InputValue } from "../../../level1/inputBehaviors/types"

export interface ElementTransform {
    position: {
        x: { scale: number; offset: number }
        y: { scale: number; offset: number }
    }
    size: {
        width: { scale: number; offset: number }
        height: { scale: number; offset: number }
    }
}

export interface PageComponent {
    type: "component"
    id: string
    assetKey: string
    zIndex: number
    locked: boolean
    props: Record<string, InputValue>
    transform: ElementTransform
    children: PageNode[]
}

export interface PageGroup {
    type: "group"
    id: string
    name: string
    zIndex: number
    locked: boolean
    children: PageNode[]
    transform: ElementTransform
}

export type PageNode = PageComponent | PageGroup

export interface WebpageDocument {
    version: 4
    canvas: {
        width: 100
        height: number
        unit: "window-percent"
        background: {
            color: string
            imageUrl: string
            imageEffects: ImageEffectsValue
            showGrid: boolean
        }
    }
    components: PageNode[]
}

export type ToolMode = "edit" | "components" | "hierarchy" | "options"

export interface ComponentAsset {
    id: string
    levelName: string
    name: string
    Component: ComponentType<Record<string, unknown>>
    editableProperties: Record<string, EditablePropertyBehavior>
    defaultProps: Record<string, InputValue>
}

export interface SnapGuides {
    x: number | null
    y: number | null
}

export interface SelectionRectangle {
    left: number
    top: number
    width: number
    height: number
}

export interface WebpageSelection {
    selectedNodeIds: string[]
    setSelectedNodeIds: (nodeIds: string[]) => void
}
