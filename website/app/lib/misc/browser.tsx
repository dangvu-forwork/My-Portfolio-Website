import type { BrowserTab, WebsiteBehaviorProps } from "~/behaviors/types"

export interface BrowserTabState {
    tabs: BrowserTab[]
    selectedTabId: string
}

export type BrowserTabTarget = "current" | "new" | { id: string }

function normalizeTab(tab: BrowserTab): BrowserTab {
    const history = tab.history?.length ? tab.history : [tab.url]
    const historyIndex = Number.isInteger(tab.historyIndex) &&
        tab.historyIndex! >= 0 &&
        tab.historyIndex! < history.length
        ? tab.historyIndex!
        : history.length - 1
    const normalizedHistory = history[historyIndex] === tab.url
        ? history
        : [...history.slice(0, historyIndex), tab.url, ...history.slice(historyIndex + 1)]
    return { ...tab, history: normalizedHistory, historyIndex }
}

export function getBrowserTabState(props: WebsiteBehaviorProps): BrowserTabState {
    const tabs = (props.tabs?.length
        ? props.tabs
        : [{ id: "tab-1", url: props.url || "/" }]).map(normalizeTab)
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
            tabs: [...state.tabs, { id, url, history: [url], historyIndex: 0 }],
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
        tabs: state.tabs.map(tab => {
            if (tab.id !== targetTabId) {
                return tab
            }
            const current = normalizeTab(tab)
            if (current.url === url) {
                return current
            }
            const history = current.history!.slice(0, current.historyIndex! + 1)
            history.push(url)
            return { ...current, url, history, historyIndex: history.length - 1 }
        }),
        selectedTabId: targetTabId,
    }
}

export function moveBrowserHistory(
    state: BrowserTabState,
    direction: "back" | "forward",
): BrowserTabState {
    const activeTab = state.tabs.find(tab => tab.id === state.selectedTabId)
    if (!activeTab) {
        throw new Error("The selected browser tab does not exist")
    }

    const current = normalizeTab(activeTab)
    const nextIndex = current.historyIndex! + (direction === "back" ? -1 : 1)
    if (nextIndex < 0 || nextIndex >= current.history!.length) {
        return state
    }

    return {
        tabs: state.tabs.map(tab => tab.id === current.id
            ? { ...current, url: current.history![nextIndex]!, historyIndex: nextIndex }
            : tab),
        selectedTabId: current.id,
    }
}

export function selectBrowserTab(state: BrowserTabState, tabId: string): BrowserTabState {
    const tab = state.tabs.find(item => item.id === tabId)
    if (!tab) {
        throw new Error(`Cannot select missing browser tab "${tabId}"`)
    }
    return { ...state, selectedTabId: tabId }
}
