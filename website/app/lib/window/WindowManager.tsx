import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import {
    CURRENT_STORAGE_VERSION,
    LOCAL_STORAGE_KEY,
    readLocalStorage,
    reconcileLocalStorage,
    writeLocalStorage,
} from "~/lib/localStorage/main"
import { selectBehaviorLaunchContext, selectPersistedContext } from "~/lib/misc/persistenceContext"
import { getBrowserTabState, setLink, type BrowserTabTarget } from "~/lib/misc/browser"
import { launchBehavior } from "./behaviorLauncher"
import Window, { type WindowIcon } from "./Window"
import { WebsiteWindowSessionProvider } from "./windowSession"
import type { BehaviorLaunchContext, PersistedWindow, WebsiteBehaviorProps } from "~/behaviors/types"

export interface OpenWindowOptions {
    icon: WindowIcon
    name: string
    content: ReactNode
    context: BehaviorLaunchContext
    initialSize?: { width: number; height: number }
    contentHeightLocked?: boolean
    isMinimized?: boolean
}

interface ManagedWindow {
    icon: WindowIcon
    name: string
    content: ReactNode
    persisted: PersistedWindow
    id: string
    isMinimized: boolean
    zIndex: number
    initialSize?: { width: number; height: number }
    contentHeightLocked?: boolean
}

interface WindowManagerContextValue {
    activeWindowId: string | null
    windows: ManagedWindow[]
    openWindow: (options: OpenWindowOptions) => void
    focusWindow: (id: string) => void
    minimizeWindow: (id: string) => void
    closeWindow: (id: string) => void
    toggleTaskWindow: (id: string) => void
    openBrowserLink: (
        context: Extract<BehaviorLaunchContext, { behavior: "website" }>,
        url: string,
        tab?: BrowserTabTarget,
    ) => void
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
    const [storageInitialized, setStorageInitialized] = useState(false)
    const nextId = useRef(0)
    const nextZIndex = useRef(20)
    const hasRestoredWindows = useRef(false)

    const openWindow = useCallback((options: OpenWindowOptions) => {
        const id = `desktop-window-${++nextId.current}`
        const zIndex = nextZIndex.current++
        const { context, isMinimized = false, ...windowOptions } = options
        const persisted = selectPersistedContext(context, isMinimized)
        setWindows(current => [...current, { ...windowOptions, persisted, id, isMinimized, zIndex }])
        if (!isMinimized) {
            setActiveWindowId(id)
        }
    }, [])

    const updateWebsiteBehaviorProps = useCallback((id: string, behaviorProps: WebsiteBehaviorProps) => {
        setWindows(current => current.map(window => {
            if (window.id !== id || window.persisted.behavior !== "website") {
                return window
            }

            const persisted = selectPersistedContext({
                fileName: window.persisted.fileName,
                fileIcon: window.persisted.fileIcon,
                behavior: "website",
                behaviorProps,
                openWindow,
            }, window.isMinimized)
            return { ...window, persisted }
        }))
    }, [openWindow])

    const focusWindow = useCallback((id: string) => {
        const zIndex = nextZIndex.current++
        setWindows(current => current.map(window => window.id === id
            ? {
                ...window,
                isMinimized: false,
                persisted: { ...window.persisted, isMinimized: false },
                zIndex,
            }
            : window
        ))
        setActiveWindowId(id)
    }, [])

    const minimizeWindow = useCallback((id: string) => {
        setWindows(current => current.map(window => window.id === id
            ? {
                ...window,
                isMinimized: true,
                persisted: { ...window.persisted, isMinimized: true },
            }
            : window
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

    const openBrowserLink = useCallback((
        context: Extract<BehaviorLaunchContext, { behavior: "website" }>,
        url: string,
        tab?: BrowserTabTarget,
    ) => {
        const timelineWindow = windows.find(window =>
            window.persisted.behavior === "website" && window.persisted.fileName === "Timeline"
        )

        if (timelineWindow?.persisted.behavior === "website") {
            const state = getBrowserTabState(timelineWindow.persisted.behaviorProps)
            const next = setLink(url, state, tab ? { tab } : {})
            const selectedTab = next.tabs.find(item => item.id === next.selectedTabId)
            if (!selectedTab) {
                throw new Error("The selected browser tab does not exist")
            }
            updateWebsiteBehaviorProps(timelineWindow.id, {
                ...timelineWindow.persisted.behaviorProps,
                url: selectedTab.url,
                newTab: false,
                tabs: next.tabs,
                selectedTabId: next.selectedTabId,
            })
            focusWindow(timelineWindow.id)
            return
        }

        const initialState = setLink(url, {
            tabs: [{ id: "tab-1", url: "/" }],
            selectedTabId: "tab-1",
        }, { tab: tab ?? "current" })
        const selectedTab = initialState.tabs.find(item => item.id === initialState.selectedTabId)
        if (!selectedTab) {
            throw new Error("The selected browser tab does not exist")
        }
        launchBehavior({
            ...context,
            fileName: "Timeline",
            behaviorProps: {
                url: selectedTab.url,
                newTab: false,
                tabs: initialState.tabs,
                selectedTabId: initialState.selectedTabId,
            },
        })
    }, [focusWindow, updateWebsiteBehaviorProps, windows])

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

    useEffect(() => {
        if (hasRestoredWindows.current) {
            return
        }
        hasRestoredWindows.current = true

        const stored = reconcileLocalStorage(readLocalStorage(LOCAL_STORAGE_KEY))
        for (const persisted of stored.openTabs) {
            const restoreWindow = (options: OpenWindowOptions) => openWindow({
                ...options,
                isMinimized: persisted.isMinimized ?? false,
            })
            launchBehavior(selectBehaviorLaunchContext(persisted, restoreWindow))
        }
        setStorageInitialized(true)
    }, [openWindow])

    useEffect(() => {
        if (!storageInitialized) {
            return
        }

        writeLocalStorage(LOCAL_STORAGE_KEY, {
            version: CURRENT_STORAGE_VERSION,
            openTabs: windows.map(window => window.persisted),
        })
    }, [storageInitialized, windows])

    const manager = {
        activeWindowId,
        windows,
        openWindow,
        focusWindow,
        minimizeWindow,
        closeWindow,
        toggleTaskWindow,
        openBrowserLink,
    }

    return (
        <WindowManagerContext.Provider value={manager}>
            {children}
            {windows.map(window => {
                const content = window.persisted.behavior === "website"
                    ? (
                        <WebsiteWindowSessionProvider
                            value={{
                                behaviorProps: window.persisted.behaviorProps,
                                updateBehaviorProps: props => updateWebsiteBehaviorProps(window.id, props),
                            }}
                        >
                            {window.content}
                        </WebsiteWindowSessionProvider>
                    )
                    : window.content

                return (
                    <Window
                        key={window.id}
                        icon={window.icon}
                        name={window.name}
                        isMinimized={window.isMinimized}
                        zIndex={window.zIndex}
                        initialSize={window.initialSize}
                        contentHeightLocked={window.contentHeightLocked}
                        onFocus={() => focusWindow(window.id)}
                        onMinimize={() => minimizeWindow(window.id)}
                        onClose={() => closeWindow(window.id)}
                    >
                        {content}
                    </Window>
                )
            })}
        </WindowManagerContext.Provider>
    )
}
