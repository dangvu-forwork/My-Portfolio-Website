import { useRef, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react"
import type { ElementTransform, PageNode, SnapGuides } from "../model/types"
import { clamp, pixelsToSize, sizeToPixels } from "../geometry/geometry"

interface TransformGesture {
    mode: "move" | "resize"
    pointerId: number
    startX: number
    startY: number
    transform: ElementTransform
}

interface Props {
    id: string
    transform: ElementTransform
    zIndex: number
    selected: boolean
    locked: boolean
    snapEnabled: boolean
    otherNodes: PageNode[]
    canvasRef: RefObject<HTMLDivElement | null>
    onSelect: (addToSelection: boolean) => void
    onContextMenu: (nodeId: string, event: MouseEvent<HTMLDivElement>) => void
    onTransformChange: (transform: ElementTransform) => void
    onSnapGuidesChange: (guides: SnapGuides | null) => void
    children: ReactNode
}

function findPositionSnap(
    movingPoints: number[],
    targetPoints: number[],
    threshold: number,
): { offset: number; guide: number } | null {
    let bestMatch: { offset: number; guide: number; distance: number } | null = null

    for (const movingPoint of movingPoints) {
        for (const targetPoint of targetPoints) {
            const offset = targetPoint - movingPoint
            const distance = Math.abs(offset)
            if (distance <= threshold && (!bestMatch || distance < bestMatch.distance)) {
                bestMatch = { offset, guide: targetPoint, distance }
            }
        }
    }

    return bestMatch
}

function findResizeSnap(
    left: number,
    currentSize: number,
    targetPoints: number[],
    matchingSizes: number[],
    minSize: number,
    maxSize: number,
    threshold: number,
): { size: number; guide: number } | null {
    let bestMatch: { size: number; guide: number; distance: number } | null = null

    function consider(size: number, guide: number, distance: number) {
        if (
            size >= minSize &&
            size <= maxSize &&
            distance <= threshold &&
            (!bestMatch || distance < bestMatch.distance)
        ) {
            bestMatch = { size, guide, distance }
        }
    }

    for (const targetPoint of targetPoints) {
        const edgeSize = targetPoint - left
        consider(edgeSize, targetPoint, Math.abs(edgeSize - currentSize))
        const centerSize = (targetPoint - left) * 2
        consider(centerSize, targetPoint, Math.abs(centerSize - currentSize) / 2)
    }

    for (const matchingSize of matchingSizes) {
        consider(matchingSize, left + matchingSize, Math.abs(matchingSize - currentSize))
    }

    return bestMatch
}

export default function WebpageMakerFrame({
    id,
    transform,
    zIndex,
    selected,
    locked,
    snapEnabled,
    otherNodes,
    canvasRef,
    onSelect,
    onContextMenu,
    onTransformChange,
    onSnapGuidesChange,
    children,
}: Props) {
    const gestureRef = useRef<TransformGesture | null>(null)

    function beginTransform(mode: TransformGesture["mode"], event: PointerEvent<HTMLElement>) {
        event.stopPropagation()
        if (event.button !== 0) {
            return
        }

        onSelect(event.shiftKey)
        if (locked || event.shiftKey || (mode === "resize" && !selected)) {
            return
        }

        event.preventDefault()
        gestureRef.current = {
            mode,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            transform,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    function moveTransform(event: PointerEvent<HTMLElement>) {
        const gesture = gestureRef.current
        const sizeBounds = canvasRef.current?.getBoundingClientRect()
        const canvasBounds = canvasRef.current?.getBoundingClientRect()
        if (
            !gesture ||
            gesture.pointerId !== event.pointerId ||
            !sizeBounds ||
            !canvasBounds ||
            sizeBounds.width === 0 ||
            sizeBounds.height === 0 ||
            canvasBounds.width === 0 ||
            canvasBounds.height === 0
        ) {
            return
        }

        const deltaXCanvas = (event.clientX - gesture.startX) / canvasBounds.width * 100
        const deltaYCanvas = (event.clientY - gesture.startY) / canvasBounds.height * 100
        const { position, size } = gesture.transform

        if (gesture.mode === "move") {
            const frameWidth = sizeToPixels(size.width, "width", size.unit, sizeBounds)
            const frameHeight = sizeToPixels(size.height, "height", size.unit, sizeBounds)
            const maxX = Math.max(0, 100 - frameWidth / canvasBounds.width * 100)
            const maxY = Math.max(0, 100 - frameHeight / canvasBounds.height * 100)
            let x = clamp(position.x + deltaXCanvas, 0, maxX)
            let y = clamp(position.y + deltaYCanvas, 0, maxY)
            let xGuide: number | null = null
            let yGuide: number | null = null

            if (snapEnabled) {
                const left = x * canvasBounds.width / 100
                const top = y * canvasBounds.height / 100
                const otherRects = otherNodes.map(other => ({
                    left: other.transform.position.x * canvasBounds.width / 100,
                    top: other.transform.position.y * canvasBounds.height / 100,
                    width: sizeToPixels(other.transform.size.width, "width", other.transform.size.unit, sizeBounds),
                    height: sizeToPixels(other.transform.size.height, "height", other.transform.size.unit, sizeBounds),
                }))
                const xSnap = findPositionSnap(
                    [left, left + frameWidth / 2, left + frameWidth],
                    otherRects.flatMap(rect => [rect.left, rect.left + rect.width / 2, rect.left + rect.width]),
                    8,
                )
                const ySnap = findPositionSnap(
                    [top, top + frameHeight / 2, top + frameHeight],
                    otherRects.flatMap(rect => [rect.top, rect.top + rect.height / 2, rect.top + rect.height]),
                    8,
                )
                if (xSnap) {
                    x = clamp(x + xSnap.offset / canvasBounds.width * 100, 0, maxX)
                    xGuide = xSnap.guide
                }
                if (ySnap) {
                    y = clamp(y + ySnap.offset / canvasBounds.height * 100, 0, maxY)
                    yGuide = ySnap.guide
                }
            }

            onTransformChange({ ...gesture.transform, position: { ...position, x, y } })
            onSnapGuidesChange(xGuide === null && yGuide === null ? null : { x: xGuide, y: yGuide })
            return
        }

        const maxWidthPixels = Math.max(0, canvasBounds.width * (1 - position.x / 100))
        const maxHeightPixels = Math.max(0, canvasBounds.height * (1 - position.y / 100))
        const minWidthPixels = Math.min(sizeBounds.width * 0.08, maxWidthPixels)
        const minHeightPixels = Math.min(sizeBounds.height * 0.08, maxHeightPixels)
        const widthPixels = sizeToPixels(size.width, "width", size.unit, sizeBounds)
        const heightPixels = sizeToPixels(size.height, "height", size.unit, sizeBounds)
        const deltaX = event.clientX - gesture.startX
        const deltaY = event.clientY - gesture.startY
        let width = pixelsToSize(
            clamp(widthPixels + deltaX, minWidthPixels, maxWidthPixels),
            "width",
            size.unit,
            sizeBounds,
        )
        let height = pixelsToSize(
            clamp(heightPixels + deltaY, minHeightPixels, maxHeightPixels),
            "height",
            size.unit,
            sizeBounds,
        )
        let xGuide: number | null = null
        let yGuide: number | null = null

        if (snapEnabled) {
            const left = position.x * canvasBounds.width / 100
            const top = position.y * canvasBounds.height / 100
            const widthPx = sizeToPixels(width, "width", size.unit, sizeBounds)
            const heightPx = sizeToPixels(height, "height", size.unit, sizeBounds)
            const otherRects = otherNodes.map(other => ({
                left: other.transform.position.x * canvasBounds.width / 100,
                top: other.transform.position.y * canvasBounds.height / 100,
                width: sizeToPixels(other.transform.size.width, "width", other.transform.size.unit, sizeBounds),
                height: sizeToPixels(other.transform.size.height, "height", other.transform.size.unit, sizeBounds),
            }))
            const xSnap = findResizeSnap(
                left,
                widthPx,
                otherRects.flatMap(rect => [rect.left, rect.left + rect.width / 2, rect.left + rect.width]),
                otherRects.map(rect => rect.width),
                minWidthPixels,
                maxWidthPixels,
                8,
            )
            const ySnap = findResizeSnap(
                top,
                heightPx,
                otherRects.flatMap(rect => [rect.top, rect.top + rect.height / 2, rect.top + rect.height]),
                otherRects.map(rect => rect.height),
                minHeightPixels,
                maxHeightPixels,
                8,
            )
            if (xSnap) {
                width = pixelsToSize(xSnap.size, "width", size.unit, sizeBounds)
                xGuide = xSnap.guide
            }
            if (ySnap) {
                height = pixelsToSize(ySnap.size, "height", size.unit, sizeBounds)
                yGuide = ySnap.guide
            }
        }

        onTransformChange({ ...gesture.transform, size: { ...size, width, height } })
        onSnapGuidesChange(xGuide === null && yGuide === null ? null : { x: xGuide, y: yGuide })
    }

    function endTransform(event: PointerEvent<HTMLElement>) {
        if (gestureRef.current?.pointerId === event.pointerId) {
            gestureRef.current = null
            onSnapGuidesChange(null)
        }
    }

    return (
        <div
            className={`webpage-maker__frame${selected ? " webpage-maker__frame--selected" : ""}${locked ? " webpage-maker__frame--locked" : ""}`}
            data-page-node-id={id}
            style={{
                left: `${transform.position.x}%`,
                top: `${transform.position.y}%`,
                width: `${transform.size.width}${transform.size.unit === "pixel" ? "px" : "%"}`,
                height: `${transform.size.height}${transform.size.unit === "pixel" ? "px" : "%"}`,
                zIndex,
            }}
            onPointerDown={event => beginTransform("move", event)}
            onPointerMove={moveTransform}
            onPointerUp={endTransform}
            onPointerCancel={endTransform}
            onContextMenu={event => {
                event.preventDefault()
                event.stopPropagation()
                onContextMenu(id, event)
            }}
        >
            {children}
            {selected && !locked && (
                <button
                    type="button"
                    className="webpage-maker__resize-handle"
                    aria-label="Resize component"
                    title="Drag the corner to resize"
                    onPointerDown={event => beginTransform("resize", event)}
                    onPointerMove={event => {
                        event.stopPropagation()
                        moveTransform(event)
                    }}
                    onPointerUp={event => {
                        event.stopPropagation()
                        endTransform(event)
                    }}
                    onPointerCancel={event => {
                        event.stopPropagation()
                        endTransform(event)
                    }}
                />
            )}
        </div>
    )
}
