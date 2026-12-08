import { useId } from "react"
import { useFileSelection } from "./FileSelection"
import { useWindowManager } from "~/lib/window/WindowManager"
import type { FileBehavior } from "~/behaviors/types"
import { launchBehavior } from "~/lib/window/behaviorLauncher"
import "./components.css"

type Props = {
    fileName: string,
    fileIcon: React.ImgHTMLAttributes<HTMLImageElement>['src'];
} & FileBehavior


export default function File(props: Props) {
    const { fileName, fileIcon } = props
    const id = useId()
    const { selectedFileId, selectFile } = useFileSelection()
    const { openWindow, openBrowserLink } = useWindowManager()
    const selected = selectedFileId === id

    const handleDoubleClick = () => {
        if (!props.behavior) {
            return
        }

        if (props.behavior === "website" && props.behaviorProps.newTab) {
            openBrowserLink(
                { ...props, openWindow },
                props.behaviorProps.url,
                "new",
            )
            return
        }

        launchBehavior({ ...props, openWindow })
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