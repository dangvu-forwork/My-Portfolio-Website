import { createContext, useContext, type ReactNode } from "react"
import type { WebsiteBehaviorProps } from "~/behaviors/types"

interface WebsiteWindowSessionValue {
    behaviorProps: WebsiteBehaviorProps
    updateBehaviorProps: (props: WebsiteBehaviorProps) => void
}

const WebsiteWindowSessionContext = createContext<WebsiteWindowSessionValue | null>(null)

export function WebsiteWindowSessionProvider({
    value,
    children,
}: {
    value: WebsiteWindowSessionValue
    children: ReactNode
}) {
    return (
        <WebsiteWindowSessionContext.Provider value={value}>
            {children}
        </WebsiteWindowSessionContext.Provider>
    )
}

export function useWebsiteWindowSession() {
    const session = useContext(WebsiteWindowSessionContext)
    if (!session) {
        throw new Error("Website browser controls must be used inside a website window")
    }
    return session
}
