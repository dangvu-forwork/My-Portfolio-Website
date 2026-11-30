import { useRef, useState, type PointerEvent, type ReactNode } from "react"
import "./window.css"

export type WindowIcon = React.ImgHTMLAttributes<HTMLImageElement>["src"]

interface Props {
    children: ReactNode
    icon: WindowIcon
    name: string
    isMinimized: boolean
    zIndex: number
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

export default function Window({
    children,
    icon,
    name,
    isMinimized,
    zIndex,
    onFocus,
    onMinimize,
    onClose,
}: Props) {
    const [isMaximized, setIsMaximized] = useState(false)
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const dragState = useRef<DragState | null>(null)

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
            }}
            aria-label={name}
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
        </section>
    )
}