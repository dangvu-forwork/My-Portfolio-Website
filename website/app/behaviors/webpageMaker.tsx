import WebpageMaker from "~/components/level2/apps/WebpageMaker"
import type { BehaviorLaunchContext } from "./types"

export function openWindow(context: BehaviorLaunchContext) {
    if (context.behavior !== "webpageMaker") {
        throw new Error("The webpage maker behavior received mismatched props")
    }

    const availableWidth = Math.max(280, window.innerWidth - 24)
    const availableHeight = Math.max(180, window.innerHeight - 80)

    context.openWindow({
        name: context.fileName,
        icon: context.fileIcon,
        content: <WebpageMaker />,
        context,
        initialSize: {
            width: Math.min(1400, Math.round(availableWidth * 0.94)),
            height: Math.min(1000, Math.round(availableHeight * 0.94)),
        },
    })
}
