import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react"
import { registerTemporaryDesktopFile } from "../../../level1/TemporaryDesktopFiles"
import { registerWebpagePreview } from "../preview/previewStore"
import { initialPage } from "../model/initialPage"
import { assetsById, componentAssets, componentAssetIssues, getComponentOpacity, getDefaultProps } from "../model/assetCatalog"
import { defaultImageEffects, type ImageEffectsValue } from "../../../level1/inputBehaviors/types"
import { imageEffectsStyle } from "../../../level1/inputBehaviors/ImageEffectsInput"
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
import { axisFromPixels, clamp } from "../geometry/geometry"
import { findNode, findParentId, flattenNodes, insertNode, isDescendant, removeNode, updateNode } from "../model/tree"
import { uploadPageImages } from "~/lib/admin/publish"
import WebpageMakerFrame, { type WebpageMakerFrameHandle } from "../canvas/WebpageMakerFrame"
import { parsePageDocument } from "../model/normalizePage"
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

interface PublishedPageSummary {
    title: string
    slug: string
    publishedAt: string
}

interface ClipboardEntry {
    node: PageNode
    parentId: string | null
}

function findFrame(root: HTMLElement, id: string) {
    return Array.from(root.querySelectorAll<HTMLElement>("[data-page-node-id]"))
        .find(element => element.dataset.pageNodeId === id)
}

function replaceSiblings(
    nodes: PageNode[],
    parentId: string | null,
    selectedIds: string[],
    replacements: PageNode[],
): PageNode[] {
    function replace(siblings: PageNode[]) {
        const selected = new Set(selectedIds)
        const firstIndex = siblings.findIndex(node => selected.has(node.id))
        if (firstIndex < 0) {
            return siblings
        }

        const result: PageNode[] = []
        siblings.forEach((node, index) => {
            if (index === firstIndex) {
                result.push(...replacements)
            }
            if (!selected.has(node.id)) {
                result.push(node)
            }
        })
        return result
    }

    return parentId === null
        ? replace(nodes)
        : updateNode(nodes, parentId, parent => ({ ...parent, children: replace(parent.children) }))
}

function transformFromRect(rect: DOMRect, parent: DOMRect): ElementTransform {
    const widthScale = parent.width > 0 ? rect.width / parent.width * 100 : 0
    const heightScale = parent.height > 0 ? rect.height / parent.height * 100 : 0
    return {
        position: {
            x: axisFromPixels(rect.left - parent.left, parent.width, 0),
            y: axisFromPixels(rect.top - parent.top, parent.height, 0),
        },
        size: {
            width: { scale: widthScale, offset: parent.width > 0 ? 0 : rect.width },
            height: { scale: heightScale, offset: parent.height > 0 ? 0 : rect.height },
        },
    }
}

function cloneValue<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
}

function advanceComponentId(components: PageNode[], nextComponentId: { current: number }) {
    const highestId = flattenNodes(components).reduce((highest, node) => {
        const match = node.id.match(/^(?:component|group)-(\d+)$/)
        return match ? Math.max(highest, Number(match[1])) : highest
    }, 1)
    nextComponentId.current = Math.max(nextComponentId.current, highestId + 1)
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
    const [publishedPages, setPublishedPages] = useState<PublishedPageSummary[]>([])
    const [publishedPagesError, setPublishedPagesError] = useState<string | null>(null)
    const [isImporting, setIsImporting] = useState(false)
    const [importMessage, setImportMessage] = useState<string | null>(null)
    const [localImportError, setLocalImportError] = useState<string | null>(null)
    const [localImportMessage, setLocalImportMessage] = useState<string | null>(null)
    const appRef = useRef<HTMLElement>(null)
    const canvasRef = useRef<HTMLDivElement>(null)
    const nextComponentId = useRef(2)
    const selectionGestureRef = useRef<SelectionGesture | null>(null)
    const frameHandlesRef = useRef<Map<string, WebpageMakerFrameHandle>>(new Map())
    const clipboardRef = useRef<ClipboardEntry[]>([])
    const allNodes = flattenNodes(page.components)
    const selectedNodes = allNodes.filter(node => selectedNodeIds.includes(node.id))
    const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : undefined
    const selectedComponent = selectedNode?.type === "component" ? selectedNode : undefined
    const selectedAsset = selectedComponent ? assetsById[selectedComponent.assetKey] : undefined

    function cloneNode(node: PageNode): PageNode {
        const id = node.type === "group"
            ? `group-${nextComponentId.current++}`
            : `component-${nextComponentId.current++}`
        return {
            ...cloneValue(node),
            id,
            children: node.children.map(cloneNode),
        }
    }

    function copyNodes(nodeIds: string[]) {
        const nodes = nodeIds
            .map(id => findNode(page.components, id))
            .filter((node): node is PageNode => Boolean(node))
        if (nodes.length === 0) {
            return
        }
        clipboardRef.current = nodes.map(node => ({
            node: cloneValue(node),
            parentId: findParentId(page.components, node.id) ?? null,
        }))
        setContextMenu(null)
        appRef.current?.focus()
    }

    function pasteNodes() {
        const entries = clipboardRef.current
        if (entries.length === 0) {
            return
        }
        const pasted = entries.map(entry => cloneNode(entry.node))
        setPage(current => {
            let components = current.components
            entries.forEach((entry, index) => {
                const parentId = entry.parentId
                if (parentId !== null && findNode(components, parentId)) {
                    components = insertNode(components, parentId, pasted[index])
                } else {
                    components = [...components, pasted[index]]
                }
            })
            return { ...current, components }
        })
        setSelectedNodeIds(pasted.map(node => node.id))
        setContextMenu(null)
    }

    function duplicateNodes(nodeIds: string[]) {
        if (nodeIds.length === 0) {
            return
        }
        const parentIds = nodeIds.map(id => findParentId(page.components, id))
        if (parentIds.some(parentId => parentId === undefined) || parentIds.some(parentId => parentId !== parentIds[0])) {
            return
        }
        const sourceNodes = nodeIds
            .map(id => findNode(page.components, id))
            .filter((node): node is PageNode => Boolean(node))
        if (sourceNodes.length === 0 || sourceNodes.some(node => node.locked)) {
            return
        }
        const clones = sourceNodes.map(cloneNode)
        const parentId = parentIds[0] ?? null
        setPage(current => {
            if (parentId === null) {
                return { ...current, components: [...current.components, ...clones] }
            }
            return {
                ...current,
                components: updateNode(current.components, parentId, parent => ({
                    ...parent,
                    children: [...parent.children, ...clones],
                })),
            }
        })
        setSelectedNodeIds(clones.map(node => node.id))
        setContextMenu(null)
    }

    function cutNodes(nodeIds: string[]) {
        if (nodeIds.length === 0 || nodeIds.some(id => findNode(page.components, id)?.locked)) {
            return
        }
        copyNodes(nodeIds)
        setPage(current => ({
            ...current,
            components: nodeIds.reduce(
                (nodes, id) => removeNode(nodes, id).nodes,
                current.components,
            ),
        }))
        setSelectedNodeIds([])
    }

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
        const controller = new AbortController()
        async function loadPublishedPages() {
            setPublishedPagesError(null)
            try {
                const response = await fetch("/api/pages", { signal: controller.signal })
                const result: unknown = await response.json()
                if (!response.ok) {
                    throw new Error(typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
                        ? result.error
                        : "Published pages could not be loaded.")
                }
                if (
                    typeof result !== "object" ||
                    result === null ||
                    !("pages" in result) ||
                    !Array.isArray(result.pages)
                ) {
                    throw new Error("The server returned an invalid published page list.")
                }
                const pages = result.pages.filter((item): item is PublishedPageSummary =>
                    typeof item === "object" &&
                    item !== null &&
                    typeof item.title === "string" &&
                    typeof item.slug === "string" &&
                    typeof item.publishedAt === "string",
                )
                setPublishedPages(pages)
            } catch (error) {
                if (!controller.signal.aborted) {
                    setPublishedPagesError(error instanceof Error ? error.message : "Published pages could not be loaded.")
                }
            }
        }
        void loadPublishedPages()
        window.addEventListener("published-pages-changed", loadPublishedPages)
        return () => {
            controller.abort()
            window.removeEventListener("published-pages-changed", loadPublishedPages)
        }
    }, [])

    useEffect(() => {
        function handleKeyboardShortcut(event: KeyboardEvent) {
            const target = event.target
            if (
                target instanceof HTMLElement &&
                (target.isContentEditable || target.matches("input, textarea, select, [contenteditable='true']"))
            ) {
                return
            }
            if (!(event.target instanceof Node) || !appRef.current?.contains(event.target)) {
                return
            }

            if (selectedNodeIds.length === 0) {
                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
                    event.preventDefault()
                    pasteNodes()
                }
                return
            }

            const key = event.key.toLowerCase()
            if ((event.ctrlKey || event.metaKey) && key === "c") {
                event.preventDefault()
                copyNodes(selectedNodeIds)
            } else if ((event.ctrlKey || event.metaKey) && key === "x") {
                event.preventDefault()
                cutNodes(selectedNodeIds)
            } else if ((event.ctrlKey || event.metaKey) && key === "v") {
                event.preventDefault()
                pasteNodes()
            } else if ((event.ctrlKey || event.metaKey) && key === "d") {
                event.preventDefault()
                duplicateNodes(selectedNodeIds)
            } else if (event.key === "Delete") {
                if (selectedNodes.some(node => node.locked)) {
                    return
                }
                event.preventDefault()
                setPage(current => ({
                    ...current,
                    components: selectedNodeIds.reduce(
                        (nodes, id) => removeNode(nodes, id).nodes,
                        current.components,
                    ),
                }))
                setSelectedNodeIds([])
            }
        }

        window.addEventListener("keydown", handleKeyboardShortcut)
        return () => window.removeEventListener("keydown", handleKeyboardShortcut)
    }, [selectedNodes, selectedNodeIds, page.components])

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

    function handleSelectionPriority(nodeId: string, event: PointerEvent<HTMLElement>) {
        if (selectedNodeIds.length !== 1 || selectedNodeIds[0] === nodeId) {
            return false
        }
        const selectedFrame = selectedNodeIds[0]
            ? appRef.current && findFrame(appRef.current, selectedNodeIds[0])
            : null
        if (!selectedFrame) {
            return false
        }
        const bounds = selectedFrame.getBoundingClientRect()
        if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
        ) {
            return false
        }
        frameHandlesRef.current.get(selectedNodeIds[0])?.beginPriorityTransform(event)
        return true
    }

    function selectNodeFromTree(nodeId: string) {
        selectNode(nodeId)
    }

    function deleteNodes(nodeIds: string[]) {
        if (nodeIds.length === 0 || nodeIds.some(id => findNode(page.components, id)?.locked)) {
            return
        }

        setPage(current => ({
            ...current,
            components: nodeIds.reduce(
                (nodes, id) => removeNode(nodes, id).nodes,
                current.components,
            ),
        }))
        setSelectedNodeIds([])
        setContextMenu(null)
        appRef.current?.focus()
    }

    function updateComponentProperty(propertyName: string, value: InputValue) {
        if (!selectedComponent || selectedComponent.locked) {
            return
        }

        setPage(current => ({
            ...current,
            components: updateNode(current.components, selectedComponent.id, node =>
                node.type === "component" && !node.locked
                    ? { ...node, props: { ...node.props, [propertyName]: value } }
                    : node,
            ),
        }))
    }

    function updateComponentZIndex(value: string) {
        if (!selectedNode || selectedNode.locked) {
            return
        }
        const zIndex = Number(value)
        if (!Number.isInteger(zIndex) || zIndex < -10_000 || zIndex > 10_000) {
            return
        }
        setPage(current => ({
            ...current,
            components: updateNode(current.components, selectedNode.id, node =>
                node.locked ? node : { ...node, zIndex },
            ),
        }))
    }

    function updateNodeLayout(
        group: "position" | "size",
        axis: "x" | "y" | "width" | "height",
        channel: "scale" | "offset",
        value: string,
    ) {
        if (!selectedNode || selectedNode.locked) {
            return
        }
        const numericValue = Number(value)
        if (!Number.isFinite(numericValue) || (group === "size" && numericValue < 0)) {
            return
        }
        setPage(current => ({
            ...current,
            components: updateNode(current.components, selectedNode.id, node => {
                if (group === "position") {
                    if (axis !== "x" && axis !== "y") {
                        return node
                    }
                    return {
                        ...node,
                        transform: {
                            ...node.transform,
                            position: {
                                ...node.transform.position,
                                [axis]: { ...node.transform.position[axis], [channel]: numericValue },
                            },
                        },
                    }
                }
                if (axis !== "width" && axis !== "height") {
                    return node
                }
                return {
                    ...node,
                    transform: {
                        ...node.transform,
                        size: {
                            ...node.transform.size,
                            [axis]: { ...node.transform.size[axis], [channel]: numericValue },
                        },
                    },
                }
            }),
        }))
    }

    function updateComponentTransform(componentId: string, transform: ElementTransform) {
        setPage(current => ({
            ...current,
            components: updateNode(current.components, componentId, node =>
                node.locked ? node : { ...node, transform },
            ),
        }))
    }

    function updateLocks(nodeIds: string[], locked: boolean) {
        setPage(current => ({
            ...current,
            components: nodeIds.reduce(
                (nodes, id) => updateNode(nodes, id, node => ({ ...node, locked })),
                current.components,
            ),
        }))
        setContextMenu(null)
    }

    function openContextMenu(nodeId: string | null, event: MouseEvent<HTMLElement>) {
        event.preventDefault()
        if (nodeId !== null && selectedNodeIds.length === 1) {
            const selectedId = selectedNodeIds[0]
            const selectedFrame = appRef.current && findFrame(appRef.current, selectedId)
            if (selectedId !== nodeId && selectedFrame) {
                const bounds = selectedFrame.getBoundingClientRect()
                if (
                    event.clientX >= bounds.left &&
                    event.clientX <= bounds.right &&
                    event.clientY >= bounds.top &&
                    event.clientY <= bounds.bottom
                ) {
                    nodeId = selectedId
                }
            }
        }
        const nodeIds = nodeId && !selectedNodeIds.includes(nodeId) ? [nodeId] : selectedNodeIds
        if (nodeId && !selectedNodeIds.includes(nodeId)) {
            setSelectedNodeIds(nodeIds)
        }

        const bounds = appRef.current?.getBoundingClientRect()
        if (!bounds) {
            return
        }
        setContextMenu({
            x: clamp(event.clientX - bounds.left, 0, Math.max(0, bounds.width - 190)),
            y: clamp(event.clientY - bounds.top, 0, Math.max(0, bounds.height - 300)),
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
        selectionGestureRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            currentX: event.clientX,
            currentY: event.clientY,
            shiftKey: event.shiftKey,
            previousSelection: selectedNodeIds,
        }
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
            if (selectionBounds.width < 3 || selectionBounds.height < 3) {
                setSelectedNodeIds(gesture.shiftKey ? gesture.previousSelection : [])
            } else {
                const rect = {
                    left: Math.min(gesture.startX, gesture.currentX),
                    right: Math.max(gesture.startX, gesture.currentX),
                    top: Math.min(gesture.startY, gesture.currentY),
                    bottom: Math.max(gesture.startY, gesture.currentY),
                }
                const intersected = Array.from(
                    canvasRef.current?.querySelectorAll<HTMLElement>("[data-page-node-id]") ?? [],
                ).filter(element => {
                    const bounds = element.getBoundingClientRect()
                    return bounds.left <= rect.right && bounds.right >= rect.left &&
                        bounds.top <= rect.bottom && bounds.bottom >= rect.top
                }).map(element => element.dataset.pageNodeId).filter((id): id is string => Boolean(id))
                setSelectedNodeIds(gesture.shiftKey
                    ? Array.from(new Set([...gesture.previousSelection, ...intersected]))
                    : intersected)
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
        const parentId = findParentId(page.components, nodeIds[0]!)
        if (parentId === undefined || nodeIds.some(id => findParentId(page.components, id) !== parentId)) {
            return
        }
        const selected = nodeIds.map(id => findNode(page.components, id))
        if (selected.some((node): node is undefined => !node || node.locked)) {
            return
        }
        const parentElement = parentId === null ? canvasRef.current : appRef.current && findFrame(appRef.current, parentId)
        const frames = nodeIds.map(id => appRef.current && findFrame(appRef.current, id))
        if (!parentElement || frames.some(frame => !frame)) {
            return
        }
        const parentBounds = parentElement.getBoundingClientRect()
        const rects = frames.map(frame => frame!.getBoundingClientRect())
        const left = Math.min(...rects.map(rect => rect.left))
        const top = Math.min(...rects.map(rect => rect.top))
        const right = Math.max(...rects.map(rect => rect.right))
        const bottom = Math.max(...rects.map(rect => rect.bottom))
        const groupRect = new DOMRect(left, top, Math.max(1, right - left), Math.max(1, bottom - top))
        const groupId = `group-${nextComponentId.current++}`
        const group: PageGroup = {
            type: "group",
            id: groupId,
            name: "Group",
            zIndex: Math.max(...selected.map(node => node!.zIndex)),
            locked: false,
            transform: transformFromRect(groupRect, parentBounds),
            children: selected.map((node, index) => ({
                ...node!,
                transform: transformFromRect(rects[index]!, groupRect),
            })),
        }
        setPage(current => ({
            ...current,
            components: replaceSiblings(current.components, parentId, nodeIds, [group]),
        }))
        setSelectedNodeIds([groupId])
        setContextMenu(null)
    }

    function ungroupSelectedNodes(nodeIds: string[]) {
        if (nodeIds.length === 0) {
            return
        }
        const parentId = findParentId(page.components, nodeIds[0]!)
        if (parentId === undefined || nodeIds.some(id => findParentId(page.components, id) !== parentId)) {
            return
        }
        const groups = nodeIds.map(id => findNode(page.components, id))
        if (groups.some(node => node?.type !== "group" || node.locked)) {
            return
        }
        const parentElement = parentId === null ? canvasRef.current : appRef.current && findFrame(appRef.current, parentId)
        if (!parentElement || !appRef.current) {
            return
        }
        const parentBounds = parentElement.getBoundingClientRect()
        const children = groups.flatMap(group => group!.children).map(child => {
            const frame = findFrame(appRef.current!, child.id)
            return frame ? { ...child, transform: transformFromRect(frame.getBoundingClientRect(), parentBounds) } : child
        })
        setPage(current => ({
            ...current,
            components: replaceSiblings(current.components, parentId, nodeIds, children),
        }))
        setSelectedNodeIds(children.map(child => child.id))
        setContextMenu(null)
    }

    function reparentNode(nodeId: string, parentId: string | null) {
        const node = findNode(page.components, nodeId)
        const oldParentId = findParentId(page.components, nodeId)
        if (
            !node ||
            node.locked ||
            oldParentId === undefined ||
            parentId === nodeId ||
            (parentId !== null && isDescendant(page.components, nodeId, parentId))
        ) {
            return
        }
        const sourceFrame = appRef.current && findFrame(appRef.current, nodeId)
        const targetFrame = parentId === null
            ? canvasRef.current
            : appRef.current && findFrame(appRef.current, parentId)
        if (!sourceFrame || !targetFrame) {
            return
        }
        const sourceBounds = sourceFrame.getBoundingClientRect()
        const parentBounds = targetFrame.getBoundingClientRect()
        if (parentBounds.width === 0 || parentBounds.height === 0) {
            return
        }
        const moved = { ...node, transform: transformFromRect(sourceBounds, parentBounds) }
        setPage(current => {
            const removed = removeNode(current.components, nodeId)
            return { ...current, components: insertNode(removed.nodes, parentId, moved) }
        })
        setSelectedNodeIds([nodeId])
    }

    function updatePageBackground(
        field: "color" | "imageUrl" | "imageEffects" | "showGrid",
        value: string | boolean | ImageEffectsValue,
    ) {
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
                background: { ...current.canvas.background, [field]: value },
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
            zIndex: Math.min(10_000, allNodes.reduce((highest, node) => Math.max(highest, node.zIndex), -1) + 1),
            locked: false,
            props: getDefaultProps(asset),
            transform: {
                position: {
                    x: { scale: 10 + positionOffset, offset: 0 },
                    y: { scale: 10 + positionOffset, offset: 0 },
                },
                size: {
                    width: { scale: 24, offset: 0 },
                    height: { scale: 30, offset: 0 },
                },
            },
            children: [],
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
        setPage(current => ({ ...current, canvas: { ...current.canvas, height } }))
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
            behaviorProps: { url: `webpage-preview/${previewId}`, newTab: true },
        })
    }

    async function importPublishedPage(slug: string) {
        setPublishedPagesError(null)
        setImportMessage(null)
        setIsImporting(true)
        try {
            const response = await fetch(`/api/pages/${encodeURIComponent(slug)}`)
            const result: unknown = await response.json()
            if (!response.ok) {
                throw new Error(typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
                    ? result.error
                    : "The published page could not be imported.")
            }
            if (
                typeof result !== "object" ||
                result === null ||
                !("document" in result)
            ) {
                throw new Error("The server returned an invalid published page.")
            }
            const imported = parsePageDocument(result.document)
            advanceComponentId(imported.components, nextComponentId)
            setPage(imported)
            setSelectedNodeIds([])
            setBackgroundUrlInput(imported.canvas.background.imageUrl)
            setBackgroundUrlError(null)
            setCanvasHeightInput(String(imported.canvas.height))
            setCanvasHeightError(null)
            setImportMessage(`Imported "${publishedPages.find(page => page.slug === slug)?.title ?? slug}".`)
        } catch (error) {
            setPublishedPagesError(error instanceof Error ? error.message : "The published page could not be imported.")
        } finally {
            setIsImporting(false)
        }
    }

    async function importLocalPage(file: File) {
        setLocalImportError(null)
        setLocalImportMessage(null)
        setIsImporting(true)
        try {
            if (file.size > 25 * 1024 * 1024) {
                throw new Error("The selected JSON file exceeds the 25 MB limit.")
            }
            const parsed: unknown = JSON.parse(await file.text())
            const imported = parsePageDocument(parsed)
            advanceComponentId(imported.components, nextComponentId)
            setPage(imported)
            setSelectedNodeIds([])
            setBackgroundUrlInput(imported.canvas.background.imageUrl)
            setBackgroundUrlError(null)
            setCanvasHeightInput(String(imported.canvas.height))
            setCanvasHeightError(null)
            setLocalImportMessage(`Imported "${file.name}".`)
        } catch (error) {
            setLocalImportError(error instanceof Error ? error.message : "The JSON page could not be imported.")
        } finally {
            setIsImporting(false)
        }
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
                body: JSON.stringify({ title: publishTitle.trim(), slug: publishSlug.trim(), document }),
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
            values: {
                ...selectedComponent.props,
                componentOpacity: selectedComponent.props.componentOpacity ??
                    selectedComponent.props.opacity ??
                    "100",
            },
            onChange: updateComponentProperty,
            disabled: selectedComponent.locked,
        }
        : null
    const groupedAssets = componentAssets.reduce<Record<string, ComponentAsset[]>>((groups, asset) => {
        groups[asset.levelName] ??= []
        groups[asset.levelName].push(asset)
        return groups
    }, {})

    function renderNode(node: PageNode, siblings: PageNode[]) {
        const asset = node.type === "component" ? assetsById[node.assetKey] : undefined
        const AssetComponent = asset?.Component
        return (
            <WebpageMakerFrame
                key={node.id}
                ref={handle => {
                    if (handle) {
                        frameHandlesRef.current.set(node.id, handle)
                    } else {
                        frameHandlesRef.current.delete(node.id)
                    }
                }}
                id={node.id}
                transform={node.transform}
                zIndex={node.zIndex}
                selected={selectedNodeIds.includes(node.id)}
                locked={node.locked}
                snapEnabled={snapEnabled}
                otherNodes={siblings.filter(other => other.id !== node.id)}
                canvasRef={canvasRef}
                onSelect={addToSelection => selectNode(node.id, addToSelection)}
                onContextMenu={openContextMenu}
                onSelectionPriority={handleSelectionPriority}
                onTransformChange={transform => updateComponentTransform(node.id, transform)}
                onSnapGuidesChange={setSnapGuides}
            >
                {node.type === "component" && AssetComponent
                    ? (
                        <div style={{
                            position: "absolute",
                            inset: 0,
                            opacity: getComponentOpacity(node.props.componentOpacity ?? node.props.opacity),
                        }}>
                            <AssetComponent {...node.props} isEditing />
                        </div>
                    )
                    : node.type === "component"
                        ? <div className="webpage-maker__missing-asset" role="alert">Missing asset: {node.assetKey}</div>
                        : null}
                {node.children.map(child => renderNode(child, node.children))}
            </WebpageMakerFrame>
        )
    }

    const contextNodes = allNodes.filter(node => contextMenu?.nodeIds.includes(node.id))
    const contextCanDelete = contextNodes.length > 0 && contextNodes.every(node => !node.locked)
    const contextParentIds = contextNodes.map(node => findParentId(page.components, node.id))
    const contextCanGroup = contextNodes.length > 1 &&
        contextNodes.every(node => !node.locked) &&
        contextParentIds.every(parentId => parentId === contextParentIds[0])
    const contextCanUngroup = contextNodes.length > 0 &&
        contextNodes.every(node => node.type === "group" && !node.locked) &&
        contextParentIds.every(parentId => parentId === contextParentIds[0])
    const contextAllLocked = contextNodes.length > 0 && contextNodes.every(node => node.locked)
    const contextCanCopy = contextNodes.length > 0 && contextNodes.every(node => !node.locked)
    const contextCanCut = contextCanCopy
    const contextCanDuplicate = contextCanCopy
    const safeBackgroundUrl = page.canvas.background.imageUrl.replace(/["\\\n\r]/g, "")
    const contextZIndex = Math.max(100, ...allNodes.map(node => node.zIndex + 1))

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
                if (
                    event.target === event.currentTarget ||
                    (event.target instanceof Element && event.target.classList.contains("webpage-maker__canvas"))
                ) {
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
                    }}
                    onPointerDown={beginSelection}
                    onPointerMove={moveSelection}
                    onPointerUp={endSelection}
                    onPointerCancel={endSelection}
                >
                    {page.canvas.background.showGrid && (
                        <div
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 0,
                                pointerEvents: "none",
                                backgroundImage: "linear-gradient(rgba(67, 93, 108, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(67, 93, 108, .06) 1px, transparent 1px)",
                                backgroundSize: "20px 20px",
                            }}
                        />
                    )}
                    {safeBackgroundUrl && (
                        <div
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 0,
                                pointerEvents: "none",
                                backgroundImage: `url("${safeBackgroundUrl}")`,
                                backgroundPosition: "center",
                                backgroundRepeat: "no-repeat",
                                backgroundSize: "cover",
                                ...imageEffectsStyle(page.canvas.background.imageEffects ?? defaultImageEffects),
                            }}
                        />
                    )}
                    {snapGuides?.x !== null && snapGuides?.x !== undefined && (
                        <div className="webpage-maker__snap-guide webpage-maker__snap-guide--vertical" style={{ left: snapGuides.x }} />
                    )}
                    {snapGuides?.y !== null && snapGuides?.y !== undefined && (
                        <div className="webpage-maker__snap-guide webpage-maker__snap-guide--horizontal" style={{ top: snapGuides.y }} />
                    )}
                    {page.components.map(node => renderNode(node, page.components))}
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
                    style={{ left: contextMenu.x, top: contextMenu.y, zIndex: contextZIndex }}
                    onPointerDown={event => event.stopPropagation()}
                >
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanCopy}
                        onClick={() => copyNodes(contextMenu.nodeIds)}
                    >
                        Copy
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={clipboardRef.current.length === 0}
                        onClick={pasteNodes}
                    >
                        Paste
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanCut}
                        onClick={() => cutNodes(contextMenu.nodeIds)}
                    >
                        Cut
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!contextCanDuplicate}
                        onClick={() => duplicateNodes(contextMenu.nodeIds)}
                    >
                        Duplicate
                    </button>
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
                    {contextNodes.length > 0 && (
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => updateLocks(contextMenu.nodeIds, !contextAllLocked)}
                        >
                            {contextAllLocked ? "Unlock Item" : "Lock Item"}
                        </button>
                    )}
                </div>
            )}
            {sidebarOpen && (
                <ToolPanel
                    activeTool={activeTool}
                    onToolChange={setActiveTool}
                    onClose={() => setSidebarOpen(false)}
                    selectedNode={selectedNode}
                    selectedNodeIds={selectedNodeIds}
                    onNodeSelect={selectNodeFromTree}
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
                    publishedPages={publishedPages}
                    publishedPagesError={publishedPagesError}
                    isImporting={isImporting}
                    importMessage={importMessage}
                    localImportError={localImportError}
                    localImportMessage={localImportMessage}
                    onLayoutChange={updateNodeLayout}
                    onZIndexChange={updateComponentZIndex}
                    onReparent={reparentNode}
                    onAssetAdd={addAsset}
                    onSnapChange={setSnapEnabled}
                    onBackgroundChange={updatePageBackground}
                    onCanvasHeightChange={updateCanvasHeight}
                    onDownload={downloadPage}
                    onPreview={createPreview}
                    onPublish={publishPage}
                    onPublishTitleChange={setPublishTitle}
                    onPublishSlugChange={setPublishSlug}
                    onImportPublishedPage={importPublishedPage}
                    onImportLocalPage={file => void importLocalPage(file)}
                />
            )}
        </main>
    )
}
