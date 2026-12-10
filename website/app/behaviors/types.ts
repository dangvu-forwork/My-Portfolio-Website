import type { OpenWindowOptions } from "~/lib/window/WindowManager"
import type { WindowIcon } from "~/lib/window/Window"

export interface WebsiteBehaviorProps {
    url: string
    newTab?: boolean
    tabs?: BrowserTab[]
    selectedTabId?: string
}

export interface BrowserTab {
    id: string
    url: string
    history?: string[]
    historyIndex?: number
}

export interface MinesweeperBehaviorProps {
    gridWidth: number
    gridHeight: number
    mineCount: number
}

export type WebpageMakerBehaviorProps = Record<string, never>

export type PersistedWindow =
    | {
        version: number
        fileName: string
        fileIcon: WindowIcon
        behavior: "website"
        behaviorProps: WebsiteBehaviorProps
        isMinimized?: boolean
    }
    | {
        version: number
        fileName: string
        fileIcon: WindowIcon
        behavior: "minesweeper"
        behaviorProps: MinesweeperBehaviorProps
        isMinimized?: boolean
    }
    | {
        version: number
        fileName: string
        fileIcon: WindowIcon
        behavior: "webpageMaker"
        behaviorProps: WebpageMakerBehaviorProps
        isMinimized?: boolean
    }

export type FileBehavior =
    | { behavior: "website"; behaviorProps: WebsiteBehaviorProps }
    | { behavior: "minesweeper"; behaviorProps: MinesweeperBehaviorProps }
    | { behavior: "webpageMaker"; behaviorProps: WebpageMakerBehaviorProps }
    | { behavior?: undefined; behaviorProps?: never }

interface BehaviorLaunchBase {
    fileName: string
    fileIcon: WindowIcon
    openWindow: (options: OpenWindowOptions) => void
}

export type BehaviorLaunchContext =
    | (BehaviorLaunchBase & { behavior: "website"; behaviorProps: WebsiteBehaviorProps })
    | (BehaviorLaunchBase & { behavior: "minesweeper"; behaviorProps: MinesweeperBehaviorProps })
    | (BehaviorLaunchBase & { behavior: "webpageMaker"; behaviorProps: WebpageMakerBehaviorProps })
