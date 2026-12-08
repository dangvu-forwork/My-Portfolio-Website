import type { BehaviorLaunchContext } from "~/behaviors/types"

interface BehaviorModule {
    openWindow?: (context: BehaviorLaunchContext) => void
}

const behaviorModules = import.meta.glob<BehaviorModule>("../../behaviors/*.tsx", { eager: true })

export function launchBehavior(context: BehaviorLaunchContext) {
    const modulePath = `../../behaviors/${context.behavior}.tsx`
    const behaviorModule = behaviorModules[modulePath]

    if (!behaviorModule || typeof behaviorModule.openWindow !== "function") {
        throw new Error(`Behavior "${context.behavior}" has no openWindow function`)
    }

    behaviorModule.openWindow(context)
}
