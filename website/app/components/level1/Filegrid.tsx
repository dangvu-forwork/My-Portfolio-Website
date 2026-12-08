import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import File from "./File"
import { FileSelectionContext } from "./FileSelection"
import { getTemporaryDesktopFiles, subscribeToTemporaryDesktopFiles } from "./TemporaryDesktopFiles"
import "./components.css"

interface Props {
    children?: ReactNode;
}

export default function({ children }: Props){
    const [selectedFileId, setSelectedFileId] = useState<string | null>(null)
    const gridRef = useRef<HTMLDivElement>(null)
    const temporaryFiles = useSyncExternalStore(
        subscribeToTemporaryDesktopFiles,
        getTemporaryDesktopFiles,
        getTemporaryDesktopFiles,
    )

    useEffect(() => {
        const handleDocumentClick = (event: MouseEvent) => {
            const target = event.target
            if (
                !(target instanceof Element) ||
                !gridRef.current?.contains(target) ||
                !target.closest(".desktop-file")
            ) {
                setSelectedFileId(null)
            }
        }

        document.addEventListener("click", handleDocumentClick)
        return () => document.removeEventListener("click", handleDocumentClick)
    }, [])

    return <FileSelectionContext.Provider value={{ selectedFileId, selectFile: setSelectedFileId }}>
        <div ref={gridRef} id="filegrid" className="down-gradient">
            {children}
            {temporaryFiles.map(file => (
                <File
                    key={file.id}
                    fileName={file.fileName}
                    fileIcon={file.fileIcon}
                    behavior={file.behavior}
                    behaviorProps={file.behaviorProps}
                />
            ))}
        </div>
    </FileSelectionContext.Provider>
}