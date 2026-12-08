import type { BehaviorLaunchContext } from "./types"

export function openWindow(context: BehaviorLaunchContext) {
    if (context.behavior !== "minesweeper") {
        throw new Error("The minesweeper behavior received mismatched props")
    }

    context.openWindow({
        name: context.fileName,
        icon: context.fileIcon,
        content: <div className="minesweeper-placeholder">Sorry, not implemented.</div>,
        context,
    })
}
