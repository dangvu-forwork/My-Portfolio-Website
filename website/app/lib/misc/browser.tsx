import type { BrowserTab, WebsiteBehaviorProps } from "~/behaviors/types"

export interface BrowserTabState {
    tabs: BrowserTab[]
    selectedTabId: string
}

export type BrowserTabTarget = "current" | "new" | { id: string }

export function getBrowserTabState(props: WebsiteBehaviorProps): BrowserTabState {
    const tabs = props.tabs?.length
        ? props.tabs
        : [{ id: "tab-1", url: props.url || "/" }]
    const activeTab = tabs.find(tab => tab.id === props.selectedTabId) ?? tabs[0]
    if (!activeTab) {
        throw new Error("A browser session must contain at least one tab")
    }

    return { tabs, selectedTabId: activeTab.id }
}

export function setLink(
    url: string,
    state: BrowserTabState,
    options: { tab?: BrowserTabTarget } = {},
): BrowserTabState {
    if (options.tab === "new") {
        let index = 1
        while (state.tabs.some(tab => tab.id === `tab-${index}`)) {
            index++
        }
        const id = `tab-${index}`
        return {
            tabs: [...state.tabs, { id, url }],
            selectedTabId: id,
        }
    }

    const targetTabId = typeof options.tab === "object"
        ? options.tab.id
        : state.selectedTabId
    if (!state.tabs.some(tab => tab.id === targetTabId)) {
        throw new Error(`Cannot navigate missing browser tab "${targetTabId}"`)
    }

    return {
        tabs: state.tabs.map(tab => tab.id === targetTabId ? { ...tab, url } : tab),
        selectedTabId: targetTabId,
    }
}
