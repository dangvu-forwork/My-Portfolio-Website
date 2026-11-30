import { useId } from "react"
import { useFileSelection } from "./Filegrid"
import { useWindowManager } from "~/lib/window/WindowManager"
import type { BehaviorLaunchContext, FileBehavior } from "~/behaviors/types"
import "./components.css"

interface BehaviorModule {
    openWindow?: (context: BehaviorLaunchContext) => void
}

const behaviorModules = import.meta.glob<BehaviorModule>("../../behaviors/*.tsx", { eager: true })

type Props = {
    fileName: string,
    fileIcon: React.ImgHTMLAttributes<HTMLImageElement>['src'];
} & FileBehavior


export default function File(props: Props) {
    const { fileName, fileIcon } = props
    const id = useId()
    const { selectedFileId, selectFile } = useFileSelection()
    const { openWindow } = useWindowManager()
    const selected = selectedFileId === id

    const handleDoubleClick = () => {
        if (!props.behavior) {
            return
        }

        const modulePath = `../../behaviors/${props.behavior}.tsx`
        const behaviorModule = behaviorModules[modulePath]

        if (!behaviorModule || typeof behaviorModule.openWindow !== "function") {
            throw new Error(`Behavior "${props.behavior}" has no openWindow function`)
        }

        behaviorModule.openWindow({ ...props, openWindow })
    }

    return <div
        className={`desktop-file${selected ? " selected" : ""}`}
        onClick={() => selectFile(id)}
        onDoubleClick={handleDoubleClick}
    >
        <img src={fileIcon}/>
        <p>{fileName.replace('.', '\u200B.')}</p>
    </div>
}