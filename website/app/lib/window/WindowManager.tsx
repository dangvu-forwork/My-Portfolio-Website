import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react"
import Window, { type WindowIcon } from "./Window"

export interface OpenWindowOptions {
    icon: WindowIcon
    name: string
    content: ReactNode
}

interface ManagedWindow extends OpenWindowOptions {
    id: string
    isMinimized: boolean
    zIndex: number
}

interface WindowManagerContextValue {
    activeWindowId: string | null
    windows: ManagedWindow[]
    openWindow: (options: OpenWindowOptions) => void
    focusWindow: (id: string) => void
    minimizeWindow: (id: string) => void
    closeWindow: (id: string) => void
    toggleTaskWindow: (id: string) => void
}

const WindowManagerContext = createContext<WindowManagerContextValue | null>(null)

export function useWindowManager() {
    const manager = useContext(WindowManagerContext)
    if (!manager) {
        throw new Error("Window controls must be used inside WindowManager")
    }
    return manager
}

interface Props {
    children: ReactNode
}

export default function WindowManager({ children }: Props) {
    const [windows, setWindows] = useState<ManagedWindow[]>([])
    const [activeWindowId, setActiveWindowId] = useState<string | null>(null)
    const nextId = useRef(0)
    const nextZIndex = useRef(20)

    const openWindow = useCallback((options: OpenWindowOptions) => {
        const id = `desktop-window-${++nextId.current}`
        const zIndex = nextZIndex.current++
        setWindows(current => [...current, { ...options, id, isMinimized: false, zIndex }])
        setActiveWindowId(id)
    }, [])

    const focusWindow = useCallback((id: string) => {
        const zIndex = nextZIndex.current++
        setWindows(current => current.map(window =>
            window.id === id ? { ...window, isMinimized: false, zIndex } : window
        ))
        setActiveWindowId(id)
    }, [])

    const minimizeWindow = useCallback((id: string) => {
        setWindows(current => current.map(window =>
            window.id === id ? { ...window, isMinimized: true } : window
        ))
        const nextActiveWindow = windows
            .filter(window => window.id !== id && !window.isMinimized)
            .sort((left, right) => right.zIndex - left.zIndex)[0]
        setActiveWindowId(current => current === id ? nextActiveWindow?.id ?? null : current)
    }, [windows])

    const closeWindow = useCallback((id: string) => {
        setWindows(current => current.filter(window => window.id !== id))
        const nextActiveWindow = windows
            .filter(window => window.id !== id && !window.isMinimized)
            .sort((left, right) => right.zIndex - left.zIndex)[0]
        setActiveWindowId(current => current === id ? nextActiveWindow?.id ?? null : current)
    }, [windows])

    const toggleTaskWindow = useCallback((id: string) => {
        const window = windows.find(item => item.id === id)
        if (!window) {
            return
        }

        if (window.isMinimized || activeWindowId !== id) {
            focusWindow(id)
        } else {
            minimizeWindow(id)
        }
    }, [activeWindowId, focusWindow, minimizeWindow, windows])

    const manager = {
        activeWindowId,
        windows,
        openWindow,
        focusWindow,
        minimizeWindow,
        closeWindow,
        toggleTaskWindow,
    }

    return (
        <WindowManagerContext.Provider value={manager}>
            {children}
            {windows.map(window => (
                <Window
                    key={window.id}
                    icon={window.icon}
                    name={window.name}
                    isMinimized={window.isMinimized}
                    zIndex={window.zIndex}
                    onFocus={() => focusWindow(window.id)}
                    onMinimize={() => minimizeWindow(window.id)}
                    onClose={() => closeWindow(window.id)}
                >
                    {window.content}
                </Window>
            ))}
        </WindowManagerContext.Provider>
    )
}
