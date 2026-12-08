import type { BehaviorLaunchContext } from "~/behaviors/types"
import {
    getLatestBehaviorVersion,
    reconcilePersistedWindow,
} from "~/lib/localStorage/schema"
import type { PersistedWindow } from "~/behaviors/types"
import type { OpenWindowOptions } from "~/lib/window/WindowManager"

export function selectPersistedContext(
    context: BehaviorLaunchContext,
    isMinimized = false,
): PersistedWindow {
    return reconcilePersistedWindow({
        version: getLatestBehaviorVersion(context.behavior),
        fileName: context.fileName,
        fileIcon: context.fileIcon,
        behavior: context.behavior,
        isMinimized,
        behaviorProps: context.behaviorProps,
    })
}

export function selectBehaviorLaunchContext(
    persisted: PersistedWindow,
    openWindow: (options: OpenWindowOptions) => void,
): BehaviorLaunchContext {
    const { version: _version, isMinimized: _isMinimized, ...context } = persisted
    return { ...context, openWindow }
}
