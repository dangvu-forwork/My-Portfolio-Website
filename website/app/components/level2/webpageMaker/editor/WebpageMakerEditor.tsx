import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react"
import { registerTemporaryDesktopFile } from "../../../level1/TemporaryDesktopFiles"
import { registerWebpagePreview } from "../preview/previewStore"
import { initialPage } from "../model/initialPage"
import { assetsById, componentAssets, componentAssetIssues, getDefaultProps } from "../model/assetCatalog"
import type {
    ComponentAsset,
    ElementTransform,
    PageComponent,
    PageGroup,
    PageNode,
    SelectionRectangle,
    SnapGuides,
    ToolMode,
    WebpageDocument,
} from "../model/types"
import type { InputValue } from "../../../level1/inputBehaviors/types"
import { clamp, isSizeUnit, pixelsToSize, sizeToPixels } from "../geometry/geometry"
import { uploadPageImages } from "~/lib/admin/publish"
import WebpageMakerFrame from "../canvas/WebpageMakerFrame"
import ToolDock from "./ToolDock"
import ToolPanel from "./ToolPanel"
import "../../apps/WebpageMaker.css"

interface SelectionGesture {
    pointerId: number
    startX: number
    startY: number
    currentX: number
    currentY: number
    shiftKey: boolean
    previousSelection: string[]
}

interface ContextMenuState {
    x: number
    y: number
    nodeIds: string[]
}


export default function WebpageMaker() {
    const [page, setPage] = useState(initialPage)
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [activeTool, setActiveTool] = useState<ToolMode>("edit")
    const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>(["image-1"])
    const [snapEnabled, setSnapEnabled] = useState(true)
    const [snapGuides, setSnapGuides] = useState<SnapGuides | null>(null)
    const [selectionRectangle, setSelectionRectangle] = useState<SelectionRectangle | null>(null)
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
    const [backgroundUrlInput, setBackgroundUrlInput] = useState(initialPage.canvas.background.imageUrl)
    const [backgroundUrlError, setBackgroundUrlError] = useState<string | null>(null)
    const [canvasHeightInput, setCanvasHeightInput] = useState(String(initialPage.canvas.height))
    const [canvasHeightError, setCanvasHeightError] = useState<string | null>(null)
    const [adminAuthenticated, setAdminAuthenticated] = useState(false)
    const [publishTitle, setPublishTitle] = useState("")
    const [publishSlug, setPublishSlug] = useState("")
    const [publishError, setPublishError] = useState<string | null>(null)
    const [publishMessage, setPublishMessage] = useState<string | null>(null)
    const [publishedUrl, setPublishedUrl] = useState<string | null>(null)
    const [isPublishing, setIsPublishing] = useState(false)
    const appRef = useRef<HTMLElement>(null)
    const canvasRef = useRef<HTMLDivElement>(null)
    const nextComponentId = useRef(2)
    const selectionGestureRef = useRef<SelectionGesture | null>(null)
    const selectedNodes = page.components.filter(node => selectedNodeIds.includes(node.id))
    const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : undefined
    const selectedComponent = selectedNode?.type === "component" ? selectedNode : undefined
    const selectedAsset = selectedComponent ? assetsById[selectedComponent.assetKey] : undefined

    useEffect(() => {
        let controller = new AbortController()
        async function refreshAdminSession() {
            controller.abort()
            const requestController = new AbortController()
            controller = requestController
            try {
                const response = await fetch("/api/admin/session", { signal: requestController.signal })
                if (!response.ok) {
                    throw new Error("Administrator status could not be checked.")
                }
                const result: unknown = await response.json()
                setAdminAuthenticated(
                    typeof result === "object" &&
                    result !== null &&
                    "authenticated" in result &&
                    result.authenticated === true,
                )
            } catch (error) {
                if (!requestController.signal.aborted) {
                    setAdminAuthenticated(false)
                    setPublishError(error instanceof Error ? error.message : "Administrator status could not be checked.")
                }
            }
        }

        window.addEventListener("admin-session-change", refreshAdminSession)
        void refreshAdminSession()
        return () => {
            window.removeEventListener("admin-session-change", refreshAdminSession)
            controller.abort()
        }
    }, [])

    useEffect(() => {
        function handleDeleteKey(event: KeyboardEvent) {
            if (
                event.key !== "Delete" ||
                selectedNodeIds.length === 0 ||
                page.components.some(node => selectedNodeIds.includes(node.id) && node.locked) ||
                !(event.target instanceof Node) ||
                !appRef.current?.contains(event.target)
            ) {
                return
            }

            const target = event.target
            if (
                target instanceof HTMLElement &&
                (target.isContentEditable || target.matches("input, textarea, select, [contenteditable='true']"))
            ) {
                return
            }

            event.preventDefault()
            const idsToDelete = new Set(selectedNodeIds)
            setPage(current => ({
                ...current,
                components: current.components.filter(node => !idsToDelete.has(node.id)),
            }))
            setSelectedNodeIds([])
        }

        window.addEventListener("keydown", handleDeleteKey)
        return () => window.removeEventListener("keydown", handleDeleteKey)
    }, [page.components, selectedNodeIds])

    function selectNode(nodeId: string, addToSelection = false) {
        setSelectedNodeIds(current => {
            if (!addToSelection) {
                return [nodeId]
            }
            return current.includes(nodeId)
                ? current.filter(id => id !== nodeId)
                : [...current, nodeId]
        })
        setContextMenu(null)
        appRef.current?.focus()
    }

    function deleteNodes(nodeIds: string[]) {
        if (
            nodeIds.length === 0 ||
            page.components.some(node => nodeIds.includes(node.id) && node.locked)
        ) {
            return
        }

        const idsToDelete = new Set(nodeIds)
        setPage(current => ({
            ...current,
            components: current.components.filter(node => !idsToDelete.has(node.id)),
        }))
        setSelectedNodeIds([])
        setContextMenu(null)
        appRef.current?.focus()
    }

    function getSizeBounds() {
        return canvasRef.current?.getBoundingClientRect()
    }

    function updateComponentProperty(propertyName: string, value: InputValue) {
        if (!selectedComponent || selectedComponent.locked) {
            return
        }

        setPage(current => ({
            ...current,
            components: current.components.map(component =>
                component.id === selectedComponent.id &&
                component.type === "component" &&
                !component.locked
                    ? { ...component, props: { ...component.props, [propertyName]: value } }
                    : component,
            ),
        }))
    }

    function updateComponentZIndex(value: string) {
        if (!selectedNode || selectedNode.locked) {
            return
        }

        const zIndex = Number(value)
        if (!Number.isInteger(zIndex)) {
            return
        }

        setPage(current => ({
            ...current,
            components: current.components.map(component => component.id === selectedNode.id
                ? component.locked ? component : { ...component, zIndex }
                : component),
        }))
    }

    function updateComponentLock(locked: boolean) {
        if (!selectedNode) {
            return
        }

        setPage(current => ({
            ...current,
            components: current.components.map(node =>
                node.id === selectedNode.id ? { ...node, locked } : node,
            ),
        }))
    }

    function updateComponentSize(axis: "width" | "height", value: string) {
        if (!selectedNode || selectedNode.locked) {
            return
        }

        const sizeValue = Number(value)
        if (!Number.isFinite(sizeValue) || sizeValue <= 0) {
            return
        }

        const appBounds = getSizeBounds()
        const canvasBounds = canvasRef.current?.getBoundingClientRect()
        if (
            !appBounds ||
            !canvasBounds ||
            appBounds.width === 0 ||
            appBounds.height === 0 ||
            canvasBounds.width === 0 ||
            canvasBounds.height === 0
        ) {
            return
        }

        setPage(current => ({
            ...current,
            components: current.components.map(component => {
                if (component.id !== selectedNode.id || component.locked) {
                    return component
                }

                const size = { ...component.transform.size, [axis]: sizeValue }
                const widthPixels = sizeToPixels(size.width, "width", size.unit, appBounds)
                const heightPixels = sizeToPixels(size.height, "height", size.unit, appBounds)
                const maxX = Math.max(0, 100 - widthPixels / canvasBounds.width * 100)
                const maxY = Math.max(0, 100 - heightPixels / canvasBounds.height * 100)

                return {
                    ...component,
                    transform: {
                        ...component.transform,
                        position: {
                            ...component.transform.position,
                            x: clamp(component.transform.position.x, 0, maxX),
                            y: clamp(component.transform.position.y, 0, maxY),
                        },
                        size,
                    },
                }
            }),
        }))
    }

    function updateComponentSizeUnit(unit: ElementTransform["size"]["unit"]) {
        if (!selectedNode || selectedNode.locked) {
            return
        }

        const appBounds = getSizeBounds()
        if (!appBounds || appBounds.width === 0 || appBounds.height === 0) {
            return
        }

        setPage(current => ({
            ...current,
            components: current.components.map(component => {
                if (
                    component.id !== selectedNode.id ||
                    component.locked ||
                    component.transform.size.unit === unit
                ) {
                    return component
                }

                return {
                    ...component,
                    transform: {
                        ...component.transform,
                        size: {
                            width: pixelsToSize(
                                sizeToPixels(component.transform.size.width, "width", component.transform.size.unit, appBounds),
                                "width",
                                unit,
                                appBounds,
                            ),
                            height: pixelsToSize(
                                sizeToPixels(component.transform.size.height, "height", component.transform.size.unit, appBounds),
                                "height",
                                unit,
                                appBounds,
                            ),
                            unit,
                        },
                    },
                }
            }),
        }))
    }

    function updateComponentTransform(componentId: string, transform: ElementTransform) {
        setPage(current => ({
            ...current,
            components: current.components.map(node => {
                if (node.id === componentId) {
                    return node.locked ? node : { ...node, transform }
                }
                if (
                    node.type === "group" &&
                    !node.locked &&
                    node.children.some(child => child.id === componentId)
                ) {
                    return {
                        ...node,
                        children: node.children.map(child => child.id === componentId
                            ? child.locked ? child : { ...child, transform }
                            : child),
                    }
                }
                return node
            }),
        }))
    }

    function openContextMenu(nodeId: string | null, event: MouseEvent<HTMLElement>) {
        event.preventDefault()
        const nodeIds = nodeId && !selectedNodeIds.includes(nodeId) ? [nodeId] : selectedNodeIds
        if (nodeId && !selectedNodeIds.includes(nodeId)) {
            setSelectedNodeIds(nodeIds)
        }

        const bounds = appRef.current?.getBoundingClientRect()
        if (!bounds) {
            return
        }

        setContextMenu({
            x: clamp(event.clientX - bounds.left, 0, Math.max(0, bounds.width - 180)),
            y: clamp(event.clientY - bounds.top, 0, Math.max(0, bounds.height - 150)),
            nodeIds,
        })
    }

    function getSelectionRectangle(gesture: SelectionGesture, canvasBounds: DOMRect): SelectionRectangle {
        const left = Math.min(gesture.startX, gesture.currentX)
        const top = Math.min(gesture.startY, gesture.currentY)
        return {
            left: left - canvasBounds.left,
            top: top - canvasBounds.top,
            width: Math.abs(gesture.currentX - gesture.startX),
            height: Math.abs(gesture.currentY - gesture.startY),
        }
    }

    function beginSelection(event: PointerEvent<HTMLDivElement>) {
        if (event.button !== 0 || event.target !== event.currentTarget) {
            return
        }

        event.preventDefault()
        const gesture: SelectionGesture = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            currentX: event.clientX,
            currentY: event.clientY,
            shiftKey: event.shiftKey,
            previousSelection: selectedNodeIds,
        }
        selectionGestureRef.current = gesture
        event.currentTarget.setPointerCapture(event.pointerId)
        setContextMenu(null)
        setSelectionRectangle(null)
    }

    function moveSelection(event: PointerEvent<HTMLDivElement>) {
        const gesture = selectionGestureRef.current
        if (!gesture || gesture.pointerId !== event.pointerId) {
            return
        }

        gesture.currentX = event.clientX
        gesture.currentY = event.clientY
        if (Math.hypot(gesture.currentX - gesture.startX, gesture.currentY - gesture.startY) > 3) {
            const canvasBounds = canvasRef.current?.getBoundingClientRect()
            if (canvasBounds) {
                setSelectionRectangle(getSelectionRectangle(gesture, canvasBounds))
            }
        }
    }

    function endSelection(event: PointerEvent<HTMLDivElement>) {
        const gesture = selectionGestureRef.current
        const canvasBounds = canvasRef.current?.getBoundingClientRect()
        if (!gesture || gesture.pointerId !== event.pointerId || !canvasBounds) {
            return
        }

        gesture.currentX = event.clientX
        gesture.currentY = event.clientY
        const isDrag = Math.hypot(gesture.currentX - gesture.startX, gesture.currentY - gesture.startY) > 3
        if (isDrag) {
            const selectionBounds = getSelectionRectangle(gesture, canvasBounds)
            const selectionClientRect = {
                left: Math.min(gesture.startX, gesture.currentX),
                right: Math.max(gesture.startX, gesture.currentX),
                top: Math.min(gesture.startY, gesture.currentY),
                bottom: Math.max(gesture.startY, gesture.currentY),
            }
            const intersectedIds = Array.from(
                canvasRef.current?.querySelectorAll<HTMLElement>("[data-page-node-id]") ?? [],
            ).filter(element => {
                const bounds = element.getBoundingClientRect()
                return bounds.left <= selectionClientRect.right &&
                    bounds.right >= selectionClientRect.left &&
                    bounds.top <= selectionClientRect.bottom &&
                    bounds.bottom >= selectionClientRect.top
            }).map(element => element.dataset.pageNodeId).filter((id): id is string => Boolean(id))

            setSelectedNodeIds(gesture.shiftKey
                ? Array.from(new Set([...gesture.previousSelection, ...intersectedIds]))
                : intersectedIds)
            if (selectionBounds.width < 3 || selectionBounds.height < 3) {
                setSelectedNodeIds(gesture.shiftKey ? gesture.previousSelection : [])
            }
        } else if (!gesture.shiftKey) {
            setSelectedNodeIds([])
        }

        selectionGestureRef.current = null
        setSelectionRectangle(null)
    }

    function groupSelectedNodes(nodeIds: string[]) {
        if (nodeIds.length < 2) {
            return
        }

        const appBounds = getSizeBounds()
        const canvasBounds = canvasRef.current?.getBoundingClientRect()
        if (!appBounds || !canvasBounds || appBounds.width === 0 || appBounds.height === 0) {
            return
        }

        const selected = page.components.filter(
            (node): node is PageComponent => nodeIds.includes(node.id) && node.type === "component",
        )
        if (selected.length !== nodeIds.length || selected.some(component => component.locked)) {
            return
        }

        const bounds = selected.map(component => {
            const left = component.transform.position.x * canvasBounds.width / 100
            const top = component.transform.position.y * canvasBounds.height / 100
            const width = sizeToPixels(component.transform.size.width, "width", component.transform.size.unit, appBounds)
            const height = sizeToPixels(component.transform.size.height, "height", component.transform.size.unit, appBounds)
            return { component, left, top, width, height }
        })
        const left = Math.min(...bounds.map(bound => bound.left))
        const top = Math.min(...bounds.map(bound => bound.top))
        const right = Math.max(...bounds.map(bound => bound.left + bound.width))
        const bottom = Math.max(...bounds.map(bound => bound.top + bound.height))
        const width = Math.max(1, right - left)
        const height = Math.max(1, bottom - top)
        const groupId = `group-${nextComponentId.current++}`
        const group: PageGroup = {
            type: "group",
            id: groupId,
            name: "Group",
            zIndex: Math.max(...selected.map(component => component.zIndex)),
            locked: selected.some(component => component.locked),
            transform: {
                position: { x: left / canvasBounds.width * 100, y: top / canvasBounds.height * 100, unit: "canvas-percent" },
                size: { width: width / canvasBounds.width * 100, height: height / canvasBounds.height * 100, unit: "window-percent" },
            },
            children: bounds.map(({ component, left: childLeft, top: childTop, width: childWidth, height: childHeight }) => ({
                ...component,
                groupedSizeUnit: component.transform.size.unit === "group-percent"
                    ? component.groupedSizeUnit
                    : component.transform.size.unit,
                transform: {
                    position: {
                        x: (childLeft - left) / width * 100,
                        y: (childTop - top) / height * 100,
                        unit: "group-percent",
                    },
                    size: {
                        width: childWidth / width * 100,
                        height: childHeight / height * 100,
                        unit: "group-percent",
                    },
                },
            })),
        }

        const firstSelectedIndex = page.components.findIndex(node => nodeIds.includes(node.id))
        setPage(current => {
            const remaining = current.components.filter(node => !nodeIds.includes(node.id))
            remaining.splice(Math.min(firstSelectedIndex, remaining.length), 0, group)
            return { ...current, components: remaining }
        })
        setSelectedNodeIds([groupId])
        setContextMenu(null)
    }

    function ungroupSelectedNodes(nodeIds: string[]) {
        const appBounds = getSizeBounds()
        const canvasBounds = canvasRef.current?.getBoundingClientRect()
        if (!appBounds || !canvasBounds || appBounds.width === 0 || canvasBounds.width === 0 || canvasBounds.height === 0) {
            return
        }

        const groups = page.components.filter(
            (node): node is PageGroup => nodeIds.includes(node.id) && node.type === "group",
        )
        if (groups.length === 0 || groups.some(group => group.locked)) {
            return
        }

        const expanded = groups.flatMap(group => {
            const groupLeft = group.transform.position.x * canvasBounds.width / 100
            const groupTop = group.transform.position.y * canvasBounds.height / 100
            const groupWidth = sizeToPixels(group.transform.size.width, "width", group.transform.size.unit, appBounds)
            const groupHeight = sizeToPixels(group.transform.size.height, "height", group.transform.size.unit, appBounds)
            return group.children.map(child => {
                const childWidth = child.transform.size.width / 100 * groupWidth
                const childHeight = child.transform.size.height / 100 * groupHeight
                const sizeUnit = child.groupedSizeUnit ?? "window-percent"
                return {
                    ...child,
                    groupedSizeUnit: undefined,
                    transform: {
                        position: {
                            x: (groupLeft + child.transform.position.x / 100 * groupWidth) / canvasBounds.width * 100,
                            y: (groupTop + child.transform.position.y / 100 * groupHeight) / canvasBounds.height * 100,
                            unit: "canvas-percent",
                        },
                        size: {
                            width: pixelsToSize(childWidth, "width", sizeUnit, appBounds),
                            height: pixelsToSize(childHeight, "height", sizeUnit, appBounds),
                            unit: sizeUnit,
                        },
                    },
                } satisfies PageComponent
            })
        })

        setPage(current => {
            const next: PageNode[] = []
            for (const node of current.components) {
                if (!nodeIds.includes(node.id)) {
                    next.push(node)
                    continue
                }

                if (node.type === "group") {
                    next.push(...node.children.map(child => expanded.find(item => item.id === child.id) ?? child))
                }
            }
            return { ...current, components: next }
        })
        setSelectedNodeIds(expanded.map(component => component.id))
        setContextMenu(null)
    }

    function updatePageBackground(field: "color" | "imageUrl" | "showGrid", value: string | boolean) {
        if (field === "imageUrl" && typeof value === "string" && value.trim()) {
            setBackgroundUrlInput(value)
            let url: URL
            try {
                url = new URL(value)
            } catch {
                setBackgroundUrlError("Enter a valid external http or https image URL.")
                return
            }
            if (url.protocol !== "http:" && url.protocol !== "https:") {
                setBackgroundUrlError("Background images must use an external http or https URL.")
                return
            }
            setBackgroundUrlError(null)
            value = url.href
        } else if (field === "imageUrl" && typeof value === "string") {
            setBackgroundUrlInput(value)
            setBackgroundUrlError(null)
        }

        setPage(current => ({
            ...current,
            canvas: {
                ...current.canvas,
                background: {
                    ...current.canvas.background,
                    [field]: value,
                },
            },
        }))
    }

    function addAsset(asset: ComponentAsset) {
        const id = `component-${nextComponentId.current++}`
        const positionOffset = page.components.length * 5 % 40
        const newComponent: PageComponent = {
            type: "component",
            id,
            assetKey: asset.id,
            zIndex: page.components.reduce((highest, component) => Math.max(highest, component.zIndex), -1) + 1,
            locked: false,
            props: getDefaultProps(asset),
            transform: {
                position: { x: 10 + positionOffset, y: 10 + positionOffset, unit: "canvas-percent" },
                size: { width: 24, height: 30, unit: "window-percent" },
            },
        }

        setPage(current => ({ ...current, components: [...current.components, newComponent] }))
        selectNode(id)
    }

    function updateCanvasHeight(value: string) {
        setCanvasHeightInput(value)
        const height = Number(value)
        if (!Number.isFinite(height) || height < 100) {
            setCanvasHeightError("Canvas height must be at least 100%.")
            return
        }

        setCanvasHeightError(null)
        setPage(current => ({
            ...current,
            canvas: { ...current.canvas, height },
        }))
    }

    function downloadPage() {
        const file = new Blob([JSON.stringify(page, null, 2)], { type: "application/json" })
        const url = URL.createObjectURL(file)
        const link = document.createElement("a")
        link.href = url
        link.download = "webpage.json"
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 0)
    }

    function createPreview() {
        const previewId = registerWebpagePreview(page)
        registerTemporaryDesktopFile({
            id: "webpage-maker-preview",
            fileName: "Webpage preview",
            fileIcon: "/favicon.ico",
            behavior: "website",
            behaviorProps: {
                url: `webpage-preview/${previewId}`,
                newTab: true,
            },
        })
    }

    async function publishPage() {
        setPublishError(null)
        setPublishMessage(null)
        setPublishedUrl(null)
        if (!publishTitle.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(publishSlug.trim())) {
            setPublishError("Enter a page title and a lowercase URL slug using letters, numbers, and hyphens.")
            return
        }

        setIsPublishing(true)
        try {
            const document = await uploadPageImages(page)
            const response = await fetch("/api/pages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: publishTitle.trim(),
                    slug: publishSlug.trim(),
                    document,
                }),
            })
            const result: unknown = await response.json()
            if (!response.ok) {
                if (response.status === 401) {
                    setAdminAuthenticated(false)
                }
                const message = typeof result === "object" &&
                    result !== null &&
                    "error" in result &&
                    typeof result.error === "string"
                    ? result.error
                    : "The page could not be published."
                throw new Error(message)
            }

            setPublishedUrl(`/published/${publishSlug.trim()}`)
            setPublishMessage("Published successfully. It is now listed on Timeline.")
            window.dispatchEvent(new Event("published-pages-changed"))
        } catch (error) {
            setPublishError(error instanceof Error ? error.message : "The page could not be published.")
        } finally {
            setIsPublishing(false)
        }
    }

    const editorProps = selectedComponent && selectedAsset
        ? {
            editableProperties: selectedAsset.editableProperties,
            values: selectedComponent.props,
            onChange: updateComponentProperty,
            disabled: selectedComponent.locked,
        }
        : null

    const groupedAssets = componentAssets.reduce<Record<string, ComponentAsset[]>>((groups, asset) => {
        groups[asset.levelName] ??= []
        groups[asset.levelName].push(asset)
        return groups
    }, {})

    function renderAsset(component: PageComponent) {
        const asset = assetsById[component.assetKey]
        if (!asset) {
            return (
                <div className="webpage-maker__missing-asset" role="alert">
                    Missing asset: {component.assetKey}
                </div>
            )
        }

        const AssetComponent = asset.Component
        return <AssetComponent {...component.props} />
    }

    function renderNode(node: PageNode) {
        const contents = node.type === "group"
            ? (
                <div className="webpage-maker__group-content">
                    {node.children.map(child => (
                        <div
                            key={child.id}
                            className="webpage-maker__group-child"
                            style={{
                                left: `${child.transform.position.x}%`,
                                top: `${child.transform.position.y}%`,
                                width: `${child.transform.size.width}%`,
                                height: `${child.transform.size.height}%`,
                                zIndex: child.zIndex,
                            }}
                        >
                            {renderAsset(child)}
                        </div>
                    ))}
                </div>
            )
            : renderAsset(node)

        return (
            <WebpageMakerFrame
                key={node.id}
                id={node.id}
                transform={node.transform}
                zIndex={node.zIndex}
                selected={selectedNodeIds.includes(node.id)}
                locked={node.locked}
                snapEnabled={snapEnabled}
                otherNodes={page.components.filter(other => other.id !== node.id)}
                canvasRef={canvasRef}
                onSelect={addToSelection => selectNode(node.id, addToSelection)}
                onContextMenu={openContextMenu}
                onTransformChange={transform => updateComponentTransform(node.id, transform)}
                onSnapGuidesChange={setSnapGuides}
            >
                {contents}
            </WebpageMakerFrame>
        )
    }

    const contextNodes = page.components.filter(node => contextMenu?.nodeIds.includes(node.id))
    const contextCanDelete = contextNodes.length > 0 && contextNodes.every(node => !node.locked)
    const contextCanGroup = contextNodes.length > 1 &&
        contextNodes.every(node => node.type === "component" && !node.locked)
    const contextCanUngroup = contextNodes.length > 0 &&
        contextNodes.every(node => node.type === "group" && !node.locked)
    const safeBackgroundUrl = page.canvas.background.imageUrl.replace(/["\\\n\r]/g, "")
    const backgroundLayers = [
        page.canvas.background.showGrid
            ? "linear-gradient(rgba(67, 93, 108, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(67, 93, 108, .06) 1px, transparent 1px)"
            : "",
        safeBackgroundUrl ? `url("${safeBackgroundUrl}")` : "",
    ].filter(Boolean).join(", ")

    return (
        <main
            className="webpage-maker-app"
            ref={appRef}
            tabIndex={-1}
            onPointerDown={event => {
                if (!(event.target instanceof Element) || !event.target.closest(".webpage-maker__context-menu")) {
                    setContextMenu(null)
                }
            }}
            onContextMenu={event => {
                if (event.target === event.currentTarget || (event.target instanceof Element && event.target.classList.contains("webpage-maker__canvas"))) {
                    openContextMenu(null, event)
                }
            }}
        >
            <div className={`webpage-maker__canvas-viewport${sidebarOpen ? " webpage-maker__canvas-viewport--panel-open" : ""}`} aria-label="Webpage canvas">
                <div
                    className="webpage-maker__canvas"
                    ref={canvasRef}
                    style={{
                        width: `${page.canvas.width}%`,
                        height: `${page.canvas.height}%`,
                        backgroundColor: page.canvas.background.color,
                        backgroundImage: backgroundLayers || "none",
                        backgroundSize: [
                            ...(page.canvas.background.showGrid ? ["20px 20px"] : []),
                            ...(safeBackgroundUrl ? ["cover"] : []),
                        ].join(", ") || undefined,
                        backgroundRepeat: [
                            ...(page.canvas.background.showGrid ? ["repeat"] : []),
                            ...(safeBackgroundUrl ? ["no-repeat"] : []),
                        ].join(", ") || undefined,
                    }}
                    onPointerDown={beginSelection}
                    onPointerMove={moveSelection}
                    onPointerUp={endSelection}
                    onPointerCancel={endSelection}
                >
                    {snapGuides?.x !== null && snapGuides?.x !== undefined && (
                        <div className="webpage-maker__snap-guide webpage-maker__snap-guide--vertical" style={{ left: snapGuides.x }} />
                    )}
                    {snapGuides?.y !== null && snapGuides?.y !== undefined && (
                        <div className="webpage-maker__snap-guide webpage-maker__snap-guide--horizontal" style={{ top: snapGuides.y }} />
                    )}
                    {page.components.map(renderNode)}
                    {selectionRectangle && (
                        <div
                            className="webpage-maker__selection-marquee"
                            style={{
                                left: selectionRectangle.left,
                                top: selectionRectangle.top,
                                width: selectionRectangle.width,
                                height: selectionRectangle.height,
                            }}
                        />
                    )}
                </div>
            </div>
            <ToolDock
                activeTool={activeTool}
                onToolChange={tool => {
                    setActiveTool(tool)
                    setSidebarOpen(true)
                }}
            />

            {contextMenu && (
                <div
                    className="webpage-maker__context-menu"
                    role="menu"
                    aria-label="Selected component actions"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onPointerDown={event => event.stopPropagation()}
                >
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanDelete}
                        onClick={() => deleteNodes(contextMenu.nodeIds)}
                    >
                        Delete
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanGroup}
                        onClick={() => groupSelectedNodes(contextMenu.nodeIds)}
                    >
                        Group
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanUngroup}
                        onClick={() => ungroupSelectedNodes(contextMenu.nodeIds)}
                    >
                        Ungroup
                    </button>
                </div>
            )}

            {sidebarOpen && (
                <ToolPanel
                    activeTool={activeTool}
                    onToolChange={setActiveTool}
                    onClose={() => setSidebarOpen(false)}
                    selectedNode={selectedNode}
                    selectedAsset={selectedAsset}
                    editorProps={editorProps}
                    groupedAssets={groupedAssets}
                    componentAssetIssues={componentAssetIssues}
                    page={page}
                    snapEnabled={snapEnabled}
                    backgroundUrlInput={backgroundUrlInput}
                    backgroundUrlError={backgroundUrlError}
                    canvasHeightInput={canvasHeightInput}
                    canvasHeightError={canvasHeightError}
                    adminAuthenticated={adminAuthenticated}
                    publishTitle={publishTitle}
                    publishSlug={publishSlug}
                    publishError={publishError}
                    publishMessage={publishMessage}
                    publishedUrl={publishedUrl}
                    isPublishing={isPublishing}
                    onSizeUnitChange={updateComponentSizeUnit}
                    onSizeChange={updateComponentSize}
                    onZIndexChange={updateComponentZIndex}
                    onLockChange={updateComponentLock}
                    onAssetAdd={addAsset}
                    onSnapChange={setSnapEnabled}
                    onBackgroundChange={updatePageBackground}
                    onCanvasHeightChange={updateCanvasHeight}
                    onDownload={downloadPage}
                    onPreview={createPreview}
                    onPublish={publishPage}
                    onPublishTitleChange={setPublishTitle}
                    onPublishSlugChange={setPublishSlug}
                />
            )}
        </main>
    )
}
