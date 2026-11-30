import type { OpenWindowOptions } from "~/lib/window/WindowManager"
import type { WindowIcon } from "~/lib/window/Window"

export interface WebsiteBehaviorProps {
    url: string
    newTab?: boolean
}

export interface MinesweeperBehaviorProps {
    gridWidth: number
    gridHeight: number
    mineCount: number
}

export type FileBehavior =
    | { behavior: "website"; behaviorProps: WebsiteBehaviorProps }
    | { behavior: "minesweeper"; behaviorProps: MinesweeperBehaviorProps }
    | { behavior?: undefined; behaviorProps?: never }

interface BehaviorLaunchBase {
    fileName: string
    fileIcon: WindowIcon
    openWindow: (options: OpenWindowOptions) => void
}

export type BehaviorLaunchContext =
    | (BehaviorLaunchBase & { behavior: "website";      behaviorProps: WebsiteBehaviorProps })
    | (BehaviorLaunchBase & { behavior: "minesweeper";  behaviorProps: MinesweeperBehaviorProps })
