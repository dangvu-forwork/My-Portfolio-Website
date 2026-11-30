import { type ReactNode } from "react"
import { useWindowManager } from "~/lib/window/WindowManager"
import Task from "./Task"
import "./components.css"

interface Props {
    children?: ReactNode;
}

export default function({ children }: Props){
    const { windows, activeWindowId, toggleTaskWindow } = useWindowManager()

    return <div id="taskholder">
        {windows.map(window => (
            <Task
                key={window.id}
                taskIcon={window.icon}
                taskName={window.name}
                active={activeWindowId === window.id}
                onClick={() => toggleTaskWindow(window.id)}
            />
        ))}
        {children}
    </div>
}