import type { PageNode } from "./types"

export function flattenNodes(nodes: PageNode[]): PageNode[] {
    return nodes.flatMap(node => [node, ...flattenNodes(node.children)])
}

export function findNode(nodes: PageNode[], id: string): PageNode | undefined {
    for (const node of nodes) {
        if (node.id === id) {
            return node
        }
        const child = findNode(node.children, id)
        if (child) {
            return child
        }
    }
    return undefined
}

export function findParentId(nodes: PageNode[], id: string, parentId: string | null = null): string | null | undefined {
    for (const node of nodes) {
        if (node.id === id) {
            return parentId
        }
        const parent = findParentId(node.children, id, node.id)
        if (parent !== undefined) {
            return parent
        }
    }
    return undefined
}

export function updateNode(
    nodes: PageNode[],
    id: string,
    update: (node: PageNode) => PageNode,
): PageNode[] {
    return nodes.map(node => {
        if (node.id === id) {
            return update(node)
        }
        const children = updateNode(node.children, id, update)
        return children.some((child, index) => child !== node.children[index])
            ? { ...node, children }
            : node
    })
}

export function removeNode(nodes: PageNode[], id: string): { nodes: PageNode[]; removed?: PageNode } {
    const index = nodes.findIndex(node => node.id === id)
    if (index >= 0) {
        return {
            nodes: nodes.filter(node => node.id !== id),
            removed: nodes[index],
        }
    }

    let removed: PageNode | undefined
    const next = nodes.map(node => {
        const result = removeNode(node.children, id)
        if (result.removed) {
            removed = result.removed
            return { ...node, children: result.nodes }
        }
        return node
    })
    return { nodes: next, removed }
}

export function insertNode(nodes: PageNode[], parentId: string | null, inserted: PageNode): PageNode[] {
    if (parentId === null) {
        return [...nodes, inserted]
    }
    return updateNode(nodes, parentId, node => ({
        ...node,
        children: [...node.children, inserted],
    }))
}

export function isDescendant(nodes: PageNode[], ancestorId: string, candidateId: string): boolean {
    const ancestor = findNode(nodes, ancestorId)
    return ancestor ? Boolean(findNode(ancestor.children, candidateId)) : false
}
