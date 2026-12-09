import { createPortal } from "react-dom"
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react"
import type { ElementTransform, PageNode, SnapGuides } from "../model/types"
import {
    axisFromPixelsPreservingOffset,
    axisToPixels,
    clamp,
    dimensionCss,
} from "../geometry/geometry"

interface TransformGesture {
    pointerId: number
    startX: number
    startY: number
    direction: { x: -1 | 0 | 1; y: -1 | 0 | 1 }
    transform: ElementTransform
    frame: DOMRect
    parent: DOMRect
    nested: boolean
}

interface OverlayRect {
    left: number
    top: number
    width: number
    height: number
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
    onSelectionPriority: (nodeId: string, event: PointerEvent<HTMLElement>) => boolean
    onTransformChange: (transform: ElementTransform) => void
    onSnapGuidesChange: (guides: SnapGuides | null) => void
    children: ReactNode
}

function nodeRect(node: PageNode, parent: DOMRect) {
    const left = axisToPixels(node.transform.position.x, parent.width)
    const top = axisToPixels(node.transform.position.y, parent.height)
    return {
        left,
        top,
        width: axisToPixels(node.transform.size.width, parent.width),
        height: axisToPixels(node.transform.size.height, parent.height),
    }
}

function snapSize(
    left: number,
    size: number,
    targets: number[],
    threshold: number,
): { size: number; guide: number } | null {
    let match: { size: number; guide: number; distance: number } | null = null
    for (const guide of targets) {
        const candidate = guide - left
        const distance = Math.abs(candidate - size)
        if (candidate > 0 && distance <= threshold && (!match || distance < match.distance)) {
            match = { size: candidate, guide, distance }
        }
    }
    return match
}

function snapPosition(
    points: number[],
    targets: number[],
    threshold: number,
): { offset: number; guide: number } | null {
    let match: { offset: number; guide: number; distance: number } | null = null
    for (const point of points) {
        for (const guide of targets) {
            const offset = guide - point
            const distance = Math.abs(offset)
            if (distance <= threshold && (!match || distance < match.distance)) {
                match = { offset, guide, distance }
            }
        }
    }
    return match
}

export interface WebpageMakerFrameHandle {
    beginPriorityTransform: (event: PointerEvent<HTMLElement>) => void
}

const WebpageMakerFrame = forwardRef<WebpageMakerFrameHandle, Props>(function WebpageMakerFrame({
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
    onSelectionPriority,
    onTransformChange,
    onSnapGuidesChange,
    children,
}: Props, ref) {
    const gestureRef = useRef<TransformGesture | null>(null)
    const frameRef = useRef<HTMLDivElement>(null)
    const [overlayRect, setOverlayRect] = useState<OverlayRect | null>(null)

    useLayoutEffect(() => {
        if (!selected) {
            setOverlayRect(null)
            return
        }

        let resizeObserver: ResizeObserver | null = null
        function updateOverlayRect() {
            const frameElement = frameRef.current
            const canvas = canvasRef.current
            if (!frameElement || !canvas) {
                return
            }
            const frame = frameElement.getBoundingClientRect()
            const canvasBounds = canvas.getBoundingClientRect()
            const nextRect = {
                left: frame.left - canvasBounds.left - canvas.clientLeft,
                top: frame.top - canvasBounds.top - canvas.clientTop,
                width: frame.width,
                height: frame.height,
            }
            setOverlayRect(current =>
                current &&
                current.left === nextRect.left &&
                current.top === nextRect.top &&
                current.width === nextRect.width &&
                current.height === nextRect.height
                    ? current
                    : nextRect,
            )
            if (!resizeObserver) {
                resizeObserver = new ResizeObserver(updateOverlayRect)
                resizeObserver.observe(frameElement)
                resizeObserver.observe(canvas)
            }
        }

        const timer = window.setTimeout(updateOverlayRect, 0)
        window.addEventListener("scroll", updateOverlayRect, true)
        window.addEventListener("resize", updateOverlayRect)
        return () => {
            window.clearTimeout(timer)
            resizeObserver?.disconnect()
            window.removeEventListener("scroll", updateOverlayRect, true)
            window.removeEventListener("resize", updateOverlayRect)
        }
    }, [canvasRef, selected, transform])

    useImperativeHandle(ref, () => ({
        beginPriorityTransform(event) {
            if (locked) {
                return
            }
            const frameElement = frameRef.current
            const frame = frameElement?.getBoundingClientRect()
            const parent = frameElement?.parentElement?.getBoundingClientRect()
            const nested = Boolean(frameElement?.parentElement?.closest("[data-page-node-id]"))
            if (!frameElement || !frame || !parent || parent.width === 0 || parent.height === 0) {
                return
            }
            event.preventDefault()
            gestureRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                direction: { x: 0, y: 0 },
                transform,
                frame,
                parent,
                nested,
            }
            frameElement.setPointerCapture(event.pointerId)
        },
    }), [locked, transform])

    function beginTransform(
        direction: TransformGesture["direction"],
        event: PointerEvent<HTMLElement>,
    ) {
        if (event.button !== 0) {
            return
        }
        event.stopPropagation()
        if (onSelectionPriority(id, event)) {
            event.preventDefault()
            return
        }

        onSelect(event.shiftKey)
        if (locked || event.shiftKey || (direction.x !== 0 || direction.y !== 0) && !selected) {
            return
        }

        const frameElement = frameRef.current
        const frame = frameElement?.getBoundingClientRect()
        const parent = frameElement?.parentElement?.getBoundingClientRect()
        const nested = Boolean(frameElement?.parentElement?.closest("[data-page-node-id]"))
        if (!frame || !parent || parent.width === 0 || parent.height === 0) {
            return
        }

        event.preventDefault()
        gestureRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            direction,
            transform,
            frame,
            parent,
            nested,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    function moveTransform(event: PointerEvent<HTMLElement>) {
        const gesture = gestureRef.current
        if (!gesture || gesture.pointerId !== event.pointerId) {
            return
        }

        const { frame, parent, direction } = gesture
        const deltaX = event.clientX - gesture.startX
        const deltaY = event.clientY - gesture.startY
        const minWidth = Math.max(
            gesture.nested ? 24 : Math.min(24, parent.width),
            Math.max(0, gesture.transform.size.width.offset),
        )
        const minHeight = Math.max(
            gesture.nested ? 24 : Math.min(24, parent.height),
            Math.max(0, gesture.transform.size.height.offset),
        )
        let left = frame.left - parent.left
        let top = frame.top - parent.top
        let width = frame.width
        let height = frame.height
        let xGuide: number | null = null
        let yGuide: number | null = null

        if (direction.x === 0 && direction.y === 0) {
            left = gesture.nested
                ? left + deltaX
                : clamp(left + deltaX, 0, Math.max(0, parent.width - width))
            top = gesture.nested
                ? top + deltaY
                : clamp(top + deltaY, 0, Math.max(0, parent.height - height))
            if (snapEnabled) {
                const rects = otherNodes.map(node => nodeRect(node, parent))
                const xSnap = snapPosition(
                    [left, left + width / 2, left + width],
                    rects.flatMap(rect => [rect.left, rect.left + rect.width / 2, rect.left + rect.width]),
                    8,
                )
                const ySnap = snapPosition(
                    [top, top + height / 2, top + height],
                    rects.flatMap(rect => [rect.top, rect.top + rect.height / 2, rect.top + rect.height]),
                    8,
                )
                if (xSnap) {
                    left = gesture.nested
                        ? left + xSnap.offset
                        : clamp(left + xSnap.offset, 0, Math.max(0, parent.width - width))
                    const canvasLeft = canvasRef.current?.getBoundingClientRect().left ?? parent.left
                    xGuide = parent.left + xSnap.guide - canvasLeft
                }
                if (ySnap) {
                    top = gesture.nested
                        ? top + ySnap.offset
                        : clamp(top + ySnap.offset, 0, Math.max(0, parent.height - height))
                    const canvasTop = canvasRef.current?.getBoundingClientRect().top ?? parent.top
                    yGuide = parent.top + ySnap.guide - canvasTop
                }
            }
        } else {
            if (direction.x < 0) {
                const nextLeft = gesture.nested
                    ? Math.min(left + deltaX, left + width - minWidth)
                    : clamp(left + deltaX, 0, left + width - minWidth)
                width += left - nextLeft
                left = nextLeft
            } else if (direction.x > 0) {
                width = gesture.nested
                    ? Math.max(minWidth, width + deltaX)
                    : clamp(width + deltaX, minWidth, parent.width - left)
            }

            if (direction.y < 0) {
                const nextTop = gesture.nested
                    ? Math.min(top + deltaY, top + height - minHeight)
                    : clamp(top + deltaY, 0, top + height - minHeight)
                height += top - nextTop
                top = nextTop
            } else if (direction.y > 0) {
                height = gesture.nested
                    ? Math.max(minHeight, height + deltaY)
                    : clamp(height + deltaY, minHeight, parent.height - top)
            }

            if (snapEnabled) {
                const rects = otherNodes.map(node => nodeRect(node, parent))
                if (direction.x !== 0) {
                    const match = snapSize(
                        left,
                        width,
                        rects.flatMap(rect => [rect.left, rect.left + rect.width]),
                        8,
                    )
                    if (match && match.size >= minWidth &&
                        (gesture.nested || left + match.size <= parent.width)) {
                        width = match.size
                        const canvasLeft = canvasRef.current?.getBoundingClientRect().left ?? parent.left
                        xGuide = parent.left + match.guide - canvasLeft
                    }
                }
                if (direction.y !== 0) {
                    const match = snapSize(
                        top,
                        height,
                        rects.flatMap(rect => [rect.top, rect.top + rect.height]),
                        8,
                    )
                    if (match && match.size >= minHeight &&
                        (gesture.nested || top + match.size <= parent.height)) {
                        height = match.size
                        const canvasTop = canvasRef.current?.getBoundingClientRect().top ?? parent.top
                        yGuide = parent.top + match.guide - canvasTop
                    }
                }
            }
        }

        const nextTransform: ElementTransform = {
            position: {
                x: gesture.nested
                    ? { scale: 0, offset: left }
                    : { scale: left / parent.width * 100, offset: 0 },
                y: gesture.nested
                    ? { scale: 0, offset: top }
                    : { scale: top / parent.height * 100, offset: 0 },
            },
            size: {
                width: axisFromPixelsPreservingOffset(
                    width,
                    parent.width,
                    gesture.transform.size.width.offset,
                ),
                height: axisFromPixelsPreservingOffset(
                    height,
                    parent.height,
                    gesture.transform.size.height.offset,
                ),
            },
        }
        onTransformChange(nextTransform)
        onSnapGuidesChange(xGuide === null && yGuide === null ? null : { x: xGuide, y: yGuide })
    }

    function endTransform(event: PointerEvent<HTMLElement>) {
        if (gestureRef.current?.pointerId === event.pointerId) {
            gestureRef.current = null
            onSnapGuidesChange(null)
        }
    }

    function handlePointerMove(event: PointerEvent<HTMLElement>) {
        if (gestureRef.current) {
            moveTransform(event)
        }
    }

    function beginHandle(
        direction: TransformGesture["direction"],
        event: PointerEvent<HTMLButtonElement>,
    ) {
        beginTransform(direction, event)
    }

    const handles = [
        { name: "north", x: 0, y: -1 },
        { name: "northeast", x: 1, y: -1 },
        { name: "east", x: 1, y: 0 },
        { name: "southeast", x: 1, y: 1 },
        { name: "south", x: 0, y: 1 },
        { name: "southwest", x: -1, y: 1 },
        { name: "west", x: -1, y: 0 },
        { name: "northwest", x: -1, y: -1 },
    ] as const

    return (
        <>
            <div
                ref={frameRef}
                className={`webpage-maker__frame${selected ? " webpage-maker__frame--selected" : ""}${locked ? " webpage-maker__frame--locked" : ""}`}
                data-page-node-id={id}
                style={{
                    left: dimensionCss(transform.position.x),
                    top: dimensionCss(transform.position.y),
                    width: dimensionCss(transform.size.width),
                    height: dimensionCss(transform.size.height),
                    zIndex,
                }}
                onPointerDown={event => beginTransform({ x: 0, y: 0 }, event)}
                onPointerMove={handlePointerMove}
                onPointerUp={endTransform}
                onPointerCancel={endTransform}
                onContextMenu={event => {
                    event.preventDefault()
                    event.stopPropagation()
                    onContextMenu(id, event)
                }}
            >
                <div className="webpage-maker__node-content">{children}</div>
            </div>
            {selected && overlayRect && canvasRef.current && createPortal(
                <div
                    className="webpage-maker__selection-overlay"
                    style={{
                        left: overlayRect.left,
                        top: overlayRect.top,
                        width: overlayRect.width,
                        height: overlayRect.height,
                        pointerEvents: locked ? "none" : "auto",
                    }}
                    onPointerDown={event => {
                        event.stopPropagation()
                        beginTransform({ x: 0, y: 0 }, event)
                    }}
                    onPointerMove={event => {
                        event.stopPropagation()
                        handlePointerMove(event)
                    }}
                    onPointerUp={event => {
                        event.stopPropagation()
                        endTransform(event)
                    }}
                    onPointerCancel={event => {
                        event.stopPropagation()
                        endTransform(event)
                    }}
                    onContextMenu={event => {
                        event.preventDefault()
                        event.stopPropagation()
                        onContextMenu(id, event)
                    }}
                >
                    {!locked && handles.map(handle => (
                        <button
                            key={handle.name}
                            type="button"
                            className={`webpage-maker__resize-handle webpage-maker__resize-handle--${handle.name}`}
                            aria-label={`Resize component from ${handle.name}`}
                            title={`Drag ${handle.name} to resize`}
                            onPointerDown={event => beginHandle(handle, event)}
                        />
                    ))}
                </div>,
                canvasRef.current,
            )}
        </>
    )
})

export default WebpageMakerFrame
