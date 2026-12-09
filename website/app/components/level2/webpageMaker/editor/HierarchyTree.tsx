import { useState, type DragEvent } from "react"
import type { PageNode } from "../model/types"
import { isDescendant } from "../model/tree"

interface Props {
    nodes: PageNode[]
    selectedNodeIds: string[]
    onSelect: (nodeId: string) => void
    onReparent: (nodeId: string, parentId: string | null) => void
}

export default function HierarchyTree({ nodes, selectedNodeIds, onSelect, onReparent }: Props) {
    const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null)
    const [dropTargetId, setDropTargetId] = useState<string | null | undefined>()

    function canDropOn(parentId: string | null, nodeId = draggedNodeId) {
        return Boolean(nodeId && nodeId !== parentId && !(parentId && isDescendant(nodes, nodeId, parentId)))
    }

    function dragOver(parentId: string | null, event: DragEvent<HTMLElement>) {
        event.preventDefault()
        setDropTargetId(canDropOn(parentId) ? parentId : undefined)
    }

    function dragLeave(parentId: string | null, event: DragEvent<HTMLElement>) {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDropTargetId(current => current === parentId ? undefined : current)
        }
    }

    function dropOn(parentId: string | null, event: DragEvent<HTMLElement>) {
        event.preventDefault()
        const nodeId = event.dataTransfer.getData("text/plain") || draggedNodeId
        if (nodeId && canDropOn(parentId, nodeId)) {
            onReparent(nodeId, parentId)
        }
        setDropTargetId(undefined)
        setDraggedNodeId(null)
    }

    function renderNode(node: PageNode, depth: number) {
        const label = node.type === "group" ? node.name : node.assetKey.split("/").at(-1) ?? node.assetKey
        return (
            <li key={node.id}>
                <button
                    type="button"
                    className={`webpage-maker__hierarchy-node${dropTargetId === node.id ? " is-drop-target" : ""}`}
                    aria-current={selectedNodeIds.includes(node.id) ? "true" : undefined}
                    draggable={!node.locked}
                    style={{ paddingInlineStart: `${8 + depth * 16}px` }}
                    onClick={() => onSelect(node.id)}
                    onDragStart={event => {
                        event.dataTransfer.setData("text/plain", node.id)
                        event.dataTransfer.effectAllowed = "move"
                        setDraggedNodeId(node.id)
                    }}
                    onDragEnd={() => {
                        setDraggedNodeId(null)
                        setDropTargetId(undefined)
                    }}
                    onDragOver={event => dragOver(node.id, event)}
                    onDragLeave={event => dragLeave(node.id, event)}
                    onDrop={event => dropOn(node.id, event)}
                >
                    <span>{label}</span>
                    <span>{node.locked ? "Locked" : node.type}</span>
                </button>
                {node.children.length > 0 && (
                    <ul>{node.children.map(child => renderNode(child, depth + 1))}</ul>
                )}
            </li>
        )
    }

    return (
        <section className="webpage-maker__hierarchy" aria-label="Page hierarchy">
            <ul>
                <li>
                    <button
                        type="button"
                        className={`webpage-maker__hierarchy-root${dropTargetId === null ? " is-drop-target" : ""}`}
                        onDragOver={event => dragOver(null, event)}
                        onDragLeave={event => dragLeave(null, event)}
                        onDrop={event => dropOn(null, event)}
                    >
                        Window / Canvas
                    </button>
                    <ul>{nodes.map(node => renderNode(node, 0))}</ul>
                </li>
            </ul>
        </section>
    )
}
