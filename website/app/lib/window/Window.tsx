import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react"
import "./window.css"

export type WindowIcon = React.ImgHTMLAttributes<HTMLImageElement>["src"]

interface Props {
    children: ReactNode
    icon: WindowIcon
    name: string
    isMinimized: boolean
    zIndex: number
    initialSize?: { width: number; height: number }
    contentHeightLocked?: boolean
    onFocus: () => void
    onMinimize: () => void
    onClose: () => void
}

interface DragState {
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
}

type ResizeAxis = -1 | 0 | 1

interface ResizeState {
    pointerId: number
    xDirection: ResizeAxis
    yDirection: ResizeAxis
    startX: number
    startY: number
    left: number
    top: number
    width: number
    height: number
}

const resizeCorners = [
    { name: "top-left", x: -1, y: -1 },
    { name: "top-right", x: 1, y: -1 },
    { name: "bottom-left", x: -1, y: 1 },
    { name: "bottom-right", x: 1, y: 1 },
] as const

export default function Window({
    children,
    icon,
    name,
    isMinimized,
    zIndex,
    initialSize,
    contentHeightLocked = false,
    onFocus,
    onMinimize,
    onClose,
}: Props) {
    const [isMaximized, setIsMaximized] = useState(false)
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const [size, setSize] = useState<{ width: number; height: number } | null>(initialSize ?? null)
    const windowRef = useRef<HTMLElement>(null)
    const dragState = useRef<DragState | null>(null)
    const resizeState = useRef<ResizeState | null>(null)

    useLayoutEffect(() => {
        if (!contentHeightLocked) {
            return
        }

        const element = windowRef.current
        const content = element?.querySelector<HTMLElement>(".desktop-window-content")
        if (!element || !content) {
            return
        }

        const updateHeight = () => {
            const page = content.querySelector<HTMLElement>(".browser-page")
            const pageContent = page?.firstElementChild
            if (!page || !(pageContent instanceof HTMLElement)) {
                return
            }

            const bounds = element.getBoundingClientRect()
            const chromeHeight = page.getBoundingClientRect().top - bounds.top + 2
            const maxHeight = Math.max(180, window.innerHeight - 48)
            const height = Math.min(maxHeight, Math.max(180, chromeHeight + pageContent.scrollHeight))
            setSize(current => {
                const width = current?.width ?? bounds.width
                return current?.height === height && current.width === width
                    ? current
                    : { width, height }
            })
        }

        const mutationObserver = new MutationObserver(updateHeight)
        mutationObserver.observe(content, { childList: true, subtree: true, characterData: true })
        const resizeObserver = new ResizeObserver(updateHeight)
        resizeObserver.observe(content)
        window.addEventListener("resize", updateHeight)
        const frame = requestAnimationFrame(updateHeight)

        return () => {
            cancelAnimationFrame(frame)
            mutationObserver.disconnect()
            resizeObserver.disconnect()
            window.removeEventListener("resize", updateHeight)
        }
    }, [contentHeightLocked])

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        onFocus()
        if (
            event.button !== 0 ||
            isMaximized ||
            (event.target instanceof Element && event.target.closest("button"))
        ) {
            return
        }

        dragState.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: position.x,
            originY: position.y,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragState.current
        if (!drag || drag.pointerId !== event.pointerId) {
            return
        }

        const width = event.currentTarget.parentElement?.offsetWidth ?? 640
        const height = event.currentTarget.parentElement?.offsetHeight ?? 400
        const centeredLeft = window.innerWidth / 2 - width / 2
        const centeredTop = window.innerHeight / 2 - height / 2
        const desiredLeft = centeredLeft + drag.originX + event.clientX - drag.startX
        const desiredTop = centeredTop + drag.originY + event.clientY - drag.startY
        const left = Math.max(8, Math.min(desiredLeft, window.innerWidth - width - 8))
        const top = Math.max(8, Math.min(desiredTop, window.innerHeight - 48))

        setPosition({
            x: left - centeredLeft,
            y: top - centeredTop,
        })
    }

    const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        if (dragState.current?.pointerId === event.pointerId) {
            dragState.current = null
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
            }
        }
    }

    const handleResizePointerDown = (
        xDirection: ResizeAxis,
        yDirection: ResizeAxis,
        event: PointerEvent<HTMLDivElement>,
    ) => {
        onFocus()
        if (event.button !== 0 || isMaximized) {
            return
        }

        const bounds = windowRef.current?.getBoundingClientRect()
        if (!bounds) {
            return
        }

        resizeState.current = {
            pointerId: event.pointerId,
            xDirection,
            yDirection: contentHeightLocked ? 0 : yDirection,
            startX: event.clientX,
            startY: event.clientY,
            left: bounds.left,
            top: bounds.top,
            width: bounds.width,
            height: bounds.height,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handleResizePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const resize = resizeState.current
        if (!resize || resize.pointerId !== event.pointerId) {
            return
        }

        const maxWidth = resize.xDirection < 0
            ? resize.left + resize.width - 8
            : window.innerWidth - resize.left - 8
        const maxHeight = resize.yDirection < 0
            ? resize.top + resize.height - 40
            : window.innerHeight - resize.top - 40
        const minWidth = Math.min(280, maxWidth)
        const minHeight = Math.min(180, maxHeight)
        const width = Math.max(
            minWidth,
            Math.min(
                resize.width + (event.clientX - resize.startX) * resize.xDirection,
                maxWidth,
            ),
        )
        const height = Math.max(
            minHeight,
            Math.min(
                resize.height + (event.clientY - resize.startY) * resize.yDirection,
                maxHeight,
            ),
        )
        const left = resize.left + (resize.xDirection < 0 ? resize.width - width : 0)
        const top = resize.top + (resize.yDirection < 0 ? resize.height - height : 0)

        setSize({ width, height })
        setPosition({
            x: left + width / 2 - window.innerWidth / 2,
            y: top + height / 2 - window.innerHeight / 2,
        })
    }

    const handleResizePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        if (resizeState.current?.pointerId === event.pointerId) {
            resizeState.current = null
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
            }
        }
    }

    const toggleMaximized = () => {
        onFocus()
        setIsMaximized(current => !current)
    }

    return (
        <section
            className={`desktop-window${isMaximized ? " maximized" : ""}${isMinimized ? " minimized" : ""}`}
            style={{
                zIndex,
                left: isMaximized ? 0 : `calc(50% + ${position.x}px)`,
                top: isMaximized ? 0 : `calc(50% + ${position.y}px)`,
                ...(size && !isMaximized
                    ? {
                        width: size.width,
                        height: size.height,
                        ...(contentHeightLocked ? { minHeight: size.height, maxHeight: size.height } : {}),
                    }
                    : {}),
            }}
            aria-label={name}
            ref={windowRef}
        >
            <div
                className="desktop-window-titlebar"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onDoubleClick={event => {
                    if (!(event.target instanceof Element && event.target.closest("button"))) {
                        toggleMaximized()
                    }
                }}
            >
                <div className="desktop-window-title">
                    <img src={icon} alt="" />
                    <span>{name}</span>
                </div>
                <div className="desktop-window-controls">
                    <button type="button" aria-label="Minimize" title="Minimize" onClick={onMinimize}>
                        <svg viewBox="0 0 12 12" aria-hidden="true">
                            <path d="M2 9.5h8" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        aria-label={isMaximized ? "Restore" : "Maximize"}
                        title={isMaximized ? "Restore" : "Maximize"}
                        onClick={toggleMaximized}
                    >
                        {isMaximized ? (
                            <svg viewBox="0 0 12 12" aria-hidden="true">
                                <path d="M4.5 2.5h5v5h-1v-4h-4zM2.5 4.5h5v5h-5z" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 12 12" aria-hidden="true">
                                <rect x="2.5" y="2.5" width="7" height="7" />
                            </svg>
                        )}
                    </button>
                    <button type="button" className="close" aria-label="Close" title="Close" onClick={onClose}>
                        <svg viewBox="0 0 12 12" aria-hidden="true">
                            <path d="m3 3 6 6m0-6L3 9" />
                        </svg>
                    </button>
                </div>
            </div>
            <div className="desktop-window-content">{children}</div>
            {!isMaximized && !isMinimized && (
                <div className="desktop-window-resize-handles" aria-hidden="true">
                    {resizeCorners.map(corner => (
                        <div
                            key={corner.name}
                            className={`desktop-window-resize-handle ${corner.name}`}
                            onPointerDown={event => handleResizePointerDown(corner.x, corner.y, event)}
                            onPointerMove={handleResizePointerMove}
                            onPointerUp={handleResizePointerUp}
                            onPointerCancel={handleResizePointerUp}
                        />
                    ))}
                </div>
            )}
        </section>
    )
}