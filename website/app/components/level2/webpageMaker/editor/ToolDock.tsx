import type { ReactNode } from "react"
import type { ToolMode } from "../model/types"

const tools: { mode: ToolMode; label: string; icon: ReactNode }[] = [
    {
        mode: "edit",
        label: "Edit",
        icon: <><path d="m4 16.8-.8 4 4-.8L20 7.2 16.8 4z" /><path d="m14.8 6 3.2 3.2" /></>,
    },
    {
        mode: "components",
        label: "Components",
        icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    },
    {
        mode: "hierarchy",
        label: "Hierarchy",
        icon: <><path d="M5 5h5v5H5zM14 14h5v5h-5zM10 7.5h4v9h-4" /><path d="M10 16.5h4" /></>,
    },
    {
        mode: "options",
        label: "Options",
        icon: <><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 13.5 1.1.8-1.2 2.1-1.3-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.4h-2.5l-.3-1.4a7.8 7.8 0 0 1-1.7 0l-.8 1.2-2.1-1.2.5-1.3a7.8 7.8 0 0 1-.9-1.5l-1.4-.2v-2.5l1.4-.3a7.8 7.8 0 0 1 0-1.7l-1.2-.8 1.2-2.1 1.3.5a7.8 7.8 0 0 1 1.5-.9l.2-1.4h2.5l.3 1.4a7.8 7.8 0 0 1 1.7 0l.8-1.2 2.1 1.2-.5 1.3a7.8 7.8 0 0 1 .9 1.5l1.4.2v2.5l-1.4.3" /></>,
    },
]

interface Props {
    activeTool: ToolMode
    onToolChange: (tool: ToolMode) => void
}

export default function ToolDock({ activeTool, onToolChange }: Props) {
    return (
        <nav className="webpage-maker__bottom-toolbar" aria-label="Webpage Maker tools">
            {tools.map(tool => (
                <button
                    type="button"
                    className="webpage-maker__toolbar-button"
                    key={tool.mode}
                    title={tool.label}
                    aria-label={tool.label}
                    aria-pressed={activeTool === tool.mode}
                    onClick={() => onToolChange(tool.mode)}
                >
                    <span className="webpage-maker__toolbar-icon">
                        <svg viewBox="0 0 24 24" aria-hidden="true">{tool.icon}</svg>
                    </span>
                    <span className="webpage-maker__toolbar-label">{tool.label}</span>
                </button>
            ))}
        </nav>
    )
}
