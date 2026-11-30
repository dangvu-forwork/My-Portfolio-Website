import type { BehaviorLaunchContext, WebsiteBehaviorProps } from "./types"

const headerCheck = (url: string, header: string) => url.startsWith(header)

function AboutPage() {
    return (
        <main className="website-about">
            <h1>About me</h1>
            <p>This page is a placeholder for your About content.</p>
        </main>
    )
}

function WebsiteContent({ url, newTab }: WebsiteBehaviorProps) {
    if (url === "/about") {
        return <AboutPage />
    }

    if (headerCheck(url, "https://www.youtube.com/")){
        
        return <div className="website-content">
            {newTab && (
                <a href={url} target="_blank" rel="noreferrer">
                    Open in a new tab
                </a>
            )}
            <iframe
                src={url}
                title={url}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        </div>
    }

    return (
        <div className="website-content">
            {newTab && (
                <a href={url} target="_blank" rel="noreferrer">
                    Open in a new tab
                </a>
            )}
            <iframe
                src={url}
                title={url}
            />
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
        content: <WebsiteContent {...context.behaviorProps} />,
    })
}