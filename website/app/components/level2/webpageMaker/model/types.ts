import type { ComponentType } from "react"
import type { EditablePropertyBehavior, InputValue } from "../../../level1/inputBehaviors/types"

export interface ElementTransform {
    position: { x: number; y: number; unit: "canvas-percent" | "group-percent" }
    size: { width: number; height: number; unit: "window-percent" | "pixel" | "group-percent" }
}

export interface PageComponent {
    type: "component"
    id: string
    assetKey: string
    zIndex: number
    locked: boolean
    groupedSizeUnit?: "window-percent" | "pixel"
    props: Record<string, InputValue>
    transform: ElementTransform
}

export interface PageGroup {
    type: "group"
    id: string
    name: string
    zIndex: number
    locked: boolean
    children: PageComponent[]
    transform: ElementTransform
}

export type PageNode = PageComponent | PageGroup

export interface WebpageDocument {
    version: 3
    canvas: {
        width: 100
        height: number
        unit: "window-percent"
        background: {
            color: string
            imageUrl: string
            showGrid: boolean
        }
    }
    components: PageNode[]
}

export type ToolMode = "edit" | "components" | "options"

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
