import { createContext, useContext } from "react"

interface FileSelection {
    selectedFileId: string | null
    selectFile: (id: string) => void
}

export const FileSelectionContext = createContext<FileSelection | null>(null)

export function useFileSelection() {
    const selection = useContext(FileSelectionContext)
    if (!selection) {
        throw new Error("File must be rendered inside Filegrid")
    }
    return selection
}
