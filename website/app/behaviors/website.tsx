import { useEffect, useState, type ComponentType, type FormEvent, type MouseEvent } from "react"
import type { BehaviorLaunchContext } from "./types"
import {
    getBrowserTabState,
    moveBrowserHistory,
    selectBrowserTab,
    setLink,
    type BrowserTabTarget,
} from "~/lib/misc/browser"
import { useWebsiteWindowSession } from "~/lib/window/windowSession"
import PagePreview from "~/components/level2/webpageMaker/preview/PagePreview"
import { getWebpagePreview } from "~/components/level2/webpageMaker/preview/previewStore"
import type { WebpageDocument } from "~/components/level2/webpageMaker/model/types"
import { normalizePageDocument, type LegacyWebpageDocument } from "~/components/level2/webpageMaker/model/normalizePage"

interface TimelinePageModule {
    default: ComponentType
    pageLink?: string
    HIDDEN?: boolean
}

interface TimelinePage {
    Component: ComponentType
    link: string
    title: string
    hidden: boolean
}

interface PublishedPageSummary {
    title: string
    slug: string
    publishedAt: string
}

interface PublishedPage extends PublishedPageSummary {
    document: WebpageDocument
}

const pageModules = import.meta.glob<TimelinePageModule>(
    "../components/level2/pages/*.tsx",
    { eager: true },
)

const pages: TimelinePage[] = Object.entries(pageModules).map(([path, module]) => {
    if (!module.pageLink) {
        throw new Error(`Timeline page "${path}" must export a pageLink`)
    }

    const fileName = path.slice(path.lastIndexOf("/") + 1, -".tsx".length)
    const title = fileName
        .replace(/Page$/, "")
        .replace(/([a-z])([A-Z])/g, "$1 $2")

    return {
        Component: module.default,
        link: module.pageLink,
        title,
        hidden: module.HIDDEN === true,
    }
})

const duplicatePageLink = pages.find((page, index) =>
    pages.some((otherPage, otherIndex) => otherIndex !== index && otherPage.link === page.link)
)
if (duplicatePageLink) {
    throw new Error(`Timeline page link "${duplicatePageLink.link}" is defined more than once`)
}

function getPage(url: string) {
    const normalizedUrl = url.replace(/^\/+/, "")
    return pages.find(page => page.link.replace(/^\/+/, "") === normalizedUrl)
}

function getPreviewId(url: string) {
    return url.replace(/^\/+/, "").match(/^webpage-preview\/([^/]+)$/)?.[1]
}

function getPublishedSlug(url: string) {
    return url.replace(/^\/+/, "").match(/^published\/([^/]+)$/)?.[1]
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isWebpageDocument(value: unknown): value is WebpageDocument | LegacyWebpageDocument {
    if (
        !isRecord(value) ||
        (value.version !== 3 && value.version !== 4) ||
        !Array.isArray(value.components) ||
        !isRecord(value.canvas)
    ) {
        return false
    }
    return value.canvas.width === 100 &&
        typeof value.canvas.height === "number" &&
        value.canvas.unit === "window-percent" &&
        isRecord(value.canvas.background) &&
        typeof value.canvas.background.color === "string" &&
        typeof value.canvas.background.imageUrl === "string" &&
        typeof value.canvas.background.showGrid === "boolean"
}

function isPublishedPageList(value: unknown): value is PublishedPageSummary[] {
    return Array.isArray(value) && value.every(page =>
        isRecord(page) &&
        typeof page.title === "string" &&
        typeof page.slug === "string" &&
        typeof page.publishedAt === "string",
    )
}

function TimelineHome({
    publishedPages,
    publishedPagesError,
}: {
    publishedPages: PublishedPageSummary[]
    publishedPagesError: string | null
}) {
    return (
        <main className="browser-home">
            <h1>Timeline</h1>
            <p>Currently a Work in Progress. Click the file names on the "desktop" for now.</p>
            {/* <p>Displays all the pages associated with this website for now (Including dynamically inserted ones)</p>

            <ul>
                {pages.filter(page => !page.hidden).map(page => (
                    <li key={page.link}>
                        <a href={page.link}>{page.title}</a>
                    </li>
                ))}
                {publishedPages.map(page => (
                    <li key={page.slug}>
                        <a href={`/published/${encodeURIComponent(page.slug)}`}>{page.title}</a>
                    </li>
                ))}
            </ul>

            
            {publishedPagesError && <p role="alert">{publishedPagesError}</p>} */}
        </main>
    )
}

function NotFoundPage({ url }: { url: string }) {
    return (
        <main className="browser-not-found">
            <h1>This site can't be reached</h1>
            <p>No Timeline page was found at <code>{url}</code>.</p>
            <p>Check the address and press Enter to try again.</p>
        </main>
    )
}

function getTabTitle(url: string, publishedPages: PublishedPageSummary[]) {
    if (url === "/" || url === "") {
        return "Timeline"
    }
    if (getPreviewId(url)) {
        return "Webpage preview"
    }
    const publishedSlug = getPublishedSlug(url)
    if (publishedSlug) {
        return publishedPages.find(page => page.slug === publishedSlug)?.title ?? "Published page"
    }
    return getPage(url)?.title ?? "404"
}

function WebsiteContent() {
    const { behaviorProps, updateBehaviorProps } = useWebsiteWindowSession()
    const browserState = getBrowserTabState(behaviorProps)
    const activeTab = browserState.tabs.find(tab => tab.id === browserState.selectedTabId)
    if (!activeTab) {
        throw new Error("The selected browser tab does not exist")
    }
    const activeHistoryIndex = activeTab.historyIndex ?? 0
    const canGoBack = activeHistoryIndex > 0
    const canGoForward = activeHistoryIndex < (activeTab.history?.length ?? 1) - 1

    const [address, setAddress] = useState(activeTab.url)
    const [publishedPages, setPublishedPages] = useState<PublishedPageSummary[]>([])
    const [publishedPagesError, setPublishedPagesError] = useState<string | null>(null)
    const [publishedPage, setPublishedPage] = useState<PublishedPage | null>(null)
    const [publishedPageError, setPublishedPageError] = useState<string | null>(null)
    const [isLoadingPublishedPage, setIsLoadingPublishedPage] = useState(false)
    const publishedSlug = getPublishedSlug(activeTab.url)

    useEffect(() => {
        setAddress(activeTab.url)
    }, [activeTab.id, activeTab.url])

    useEffect(() => {
        let controller = new AbortController()
        async function refreshPublishedPages() {
            controller.abort()
            const requestController = new AbortController()
            controller = requestController
            setPublishedPagesError(null)
            try {
                const response = await fetch("/api/pages", { signal: requestController.signal })
                const result: unknown = await response.json()
                if (!response.ok) {
                    throw new Error(isRecord(result) && typeof result.error === "string"
                        ? result.error
                        : "Published pages could not be loaded.")
                }
                if (!isRecord(result) || !isPublishedPageList(result.pages)) {
                    throw new Error("The server returned an invalid Timeline page list.")
                }
                setPublishedPages(result.pages)
            } catch (error) {
                if (!requestController.signal.aborted) {
                    setPublishedPagesError(error instanceof Error ? error.message : "Published pages could not be loaded.")
                }
            }
        }

        window.addEventListener("published-pages-changed", refreshPublishedPages)
        void refreshPublishedPages()
        return () => {
            window.removeEventListener("published-pages-changed", refreshPublishedPages)
            controller.abort()
        }
    }, [])

    useEffect(() => {
        if (!publishedSlug) {
            setPublishedPage(null)
            setPublishedPageError(null)
            setIsLoadingPublishedPage(false)
            return
        }

        const controller = new AbortController()
        setPublishedPage(null)
        setPublishedPageError(null)
        setIsLoadingPublishedPage(true)
        fetch(`/api/pages/${encodeURIComponent(publishedSlug)}`, { signal: controller.signal })
            .then(async response => {
                const result: unknown = await response.json()
                if (!response.ok) {
                    throw new Error(isRecord(result) && typeof result.error === "string"
                        ? result.error
                        : "The published page could not be loaded.")
                }
                if (
                    !isRecord(result) ||
                    typeof result.title !== "string" ||
                    typeof result.slug !== "string" ||
                    typeof result.publishedAt !== "string" ||
                    !isWebpageDocument(result.document)
                ) {
                    throw new Error("The server returned an invalid published page.")
                }
                return {
                    title: result.title,
                    slug: result.slug,
                    publishedAt: result.publishedAt,
                    document: normalizePageDocument(result.document),
                }
            })
            .then(setPublishedPage)
            .catch(error => {
                if (!controller.signal.aborted) {
                    setPublishedPageError(error instanceof Error ? error.message : "The published page could not be loaded.")
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoadingPublishedPage(false)
                }
            })
        return () => controller.abort()
    }, [publishedSlug])

    const updateBrowserState = (
        next: ReturnType<typeof setLink>,
    ) => {
        const selectedTab = next.tabs.find(tab => tab.id === next.selectedTabId)
        if (!selectedTab) {
            throw new Error("The selected browser tab does not exist")
        }

        updateBehaviorProps({
            ...behaviorProps,
            url: selectedTab.url,
            newTab: false,
            tabs: next.tabs,
            selectedTabId: next.selectedTabId,
        })
    }

    const navigate = (url: string, tab: BrowserTabTarget = "current") => {
        const next = setLink(url.trim() || "/", browserState, tab ? { tab } : {})
        updateBrowserState(next)
    }

    const handleAddressSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        navigate(address)
    }

    const handlePageClick = (event: MouseEvent<HTMLDivElement>) => {
        if (!(event.target instanceof Element)) {
            return
        }
        const link = event.target.closest("a")
        if (!link || !event.currentTarget.contains(link)) {
            return
        }

        event.preventDefault()
        if (link.matches('[href^="https://"]')){ // <a> custom behavior, when you access something that is not in this page. 
            return window.open(link.href);
        }

        const openInNewTab = link.target === "_blank" || event.ctrlKey || event.metaKey || event.button === 1
        navigate(link.getAttribute("href") || "/", openInNewTab ? "new" : undefined)
    }

    const activePage = getPage(activeTab.url)
    const previewId = getPreviewId(activeTab.url)
    const previewDocument = previewId ? getWebpagePreview(previewId) : undefined
    const isHome = activeTab.url === "/" || activeTab.url === ""

    return (
        <div className="timeline-browser">
            <div className="browser-tabbar">
                {browserState.tabs.map(tab => (
                    <div
                        key={tab.id}
                        className={`browser-tab${tab.id === activeTab.id ? " active" : ""}`}
                    >
                        <button
                            type="button"
                            className="browser-tab-select"
                            aria-label={`Select ${getTabTitle(tab.url, publishedPages)} tab`}
                            onClick={() => updateBrowserState(selectBrowserTab(browserState, tab.id))}
                        >
                            {getTabTitle(tab.url, publishedPages)}
                        </button>
                        <button
                            type="button"
                            className="browser-tab-close"
                            aria-label={`Close ${getTabTitle(tab.url, publishedPages)} tab`}
                            onClick={() => {
                                if (browserState.tabs.length === 1) {
                                    navigate("/")
                                    return
                                }
                                const tabs = browserState.tabs.filter(item => item.id !== tab.id)
                                const selectedTabId = tab.id === activeTab.id
                                    ? tabs[Math.max(0, browserState.tabs.findIndex(item => item.id === tab.id) - 1)]!.id
                                    : activeTab.id
                                updateBrowserState({ tabs, selectedTabId })
                            }}
                        >
                            x
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    className="browser-new-tab"
                    aria-label="New tab"
                    title="New tab"
                    onClick={() => navigate("/", "new")}
                >
                    +
                </button>
            </div>

            <form className="browser-toolbar" onSubmit={handleAddressSubmit}>
                <button
                    type="button"
                    className="browser-history-button"
                    aria-label="Go back"
                    title="Go back"
                    disabled={!canGoBack}
                    onClick={() => updateBrowserState(moveBrowserHistory(browserState, "back"))}
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M8 4 2.5 9.5 8 15M3 9.5h8a6 6 0 0 1 6 6" />
                    </svg>
                </button>
                <button
                    type="button"
                    className="browser-history-button"
                    aria-label="Go forward"
                    title="Go forward"
                    disabled={!canGoForward}
                    onClick={() => updateBrowserState(moveBrowserHistory(browserState, "forward"))}
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="m12 4 5.5 5.5L12 15m5-5.5H9a6 6 0 0 0-6 6" />
                    </svg>
                </button>
                <span aria-hidden="true">URL</span>
                <input
                    aria-label="Address"
                    value={address}
                    onChange={event => setAddress(event.currentTarget.value)}
                    onFocus={event => event.currentTarget.select()}
                />
                <button type="submit">Go</button>
            </form>

            <div className="browser-page" onClick={handlePageClick}>
                {isHome ? (
                    <TimelineHome
                        publishedPages={publishedPages}
                        publishedPagesError={publishedPagesError}
                    />
                ) : previewId ? (
                    previewDocument ? <PagePreview document={previewDocument} /> : <NotFoundPage url={activeTab.url} />
                ) : publishedSlug ? (
                    publishedPage
                        ? <PagePreview document={publishedPage.document} />
                        : publishedPageError
                            ? <main role="alert">{publishedPageError}</main>
                            : isLoadingPublishedPage
                                ? <main>Loading published page...</main>
                                : <NotFoundPage url={activeTab.url} />
                ) : activePage ? (
                    <activePage.Component />
                ) : (
                    <NotFoundPage url={activeTab.url} />
                )}
            </div>
        </div>
    )
}

export function openWindow(context: BehaviorLaunchContext) {
    if (context.behavior !== "website") {
        throw new Error("The website behavior received mismatched props")
    }

    context.openWindow({
        name: context.fileName,
        icon: context.fileIcon,
        content: <WebsiteContent />,
        context,
        contentHeightLocked: true,
    })
}
