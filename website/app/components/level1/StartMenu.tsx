import "./components.css"
import { useEffect, useState, type FormEvent } from "react"

const options = ["Documents", "Pictures", "Music", "Games"]

function errorMessage(value: unknown, fallback: string) {
    return typeof value === "object" &&
        value !== null &&
        "error" in value &&
        typeof value.error === "string"
        ? value.error
        : fallback
}

export default function({ state }: { state: boolean }) {
    const [isAdministrator, setIsAdministrator] = useState<boolean | null>(null)
    const [loginOpen, setLoginOpen] = useState(false)
    const [password, setPassword] = useState("")
    const [loginError, setLoginError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        let cancelled = false
        fetch("/api/admin/session")
            .then(async response => {
                if (!response.ok) {
                    throw new Error("The administrator session could not be checked.")
                }
                return await response.json() as { authenticated?: unknown }
            })
            .then(result => {
                if (!cancelled) {
                    setIsAdministrator(result.authenticated === true)
                }
            })
            .catch(error => {
                if (!cancelled) {
                    setIsAdministrator(false)
                    setLoginError(error instanceof Error ? error.message : "The session could not be checked.")
                }
            })
        return () => {
            cancelled = true
        }
    }, [])

    async function handleAccountAction() {
        setLoginError(null)
        if (!isAdministrator) {
            setPassword("")
            setLoginOpen(true)
            return
        }

        try {
            const response = await fetch("/api/admin/logout", { method: "POST" })
            if (!response.ok) {
                const result: unknown = await response.json()
                throw new Error(errorMessage(result, "Administrator logout failed."))
            }
            setIsAdministrator(false)
            window.dispatchEvent(new Event("admin-session-change"))
        } catch (error) {
            setLoginError(error instanceof Error ? error.message : "Administrator logout failed.")
        }
    }

    async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setIsSubmitting(true)
        setLoginError(null)
        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            })
            const result: unknown = await response.json()
            if (!response.ok) {
                throw new Error(errorMessage(result, "Administrator login failed."))
            }
            setIsAdministrator(true)
            setLoginOpen(false)
            setPassword("")
            window.dispatchEvent(new Event("admin-session-change"))
        } catch (error) {
            setLoginError(error instanceof Error ? error.message : "Administrator login failed.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div id="start-menu" style={{ display: state ? "flex" : "none" }}>
            <div className="holder">
                <div id="program-container" />
                <input type="text" id="start-searchbar" placeholder="Search Not Yet Implemented" />
            </div>

            <aside id="option-listing">
                <div id="start-profile">
                    <div className="start-avatar" aria-hidden="true">
                        <svg viewBox="0 0 56 56">
                            <circle cx="28" cy="28" r="26" />
                            <path d="M8 48c2.6-9.2 9.5-14 20-14s17.4 4.8 20 14" />
                            <ellipse cx="28" cy="22" rx="10" ry="12" />
                            <path d="M17.5 21c.8-9.3 5.2-14 11.6-14 6 0 9.7 4.4 10.1 11.8-3.3-.4-6.7-2.3-9.5-5.3-2.7 3.4-7.3 5.7-12.2 6.2Z" />
                        </svg>
                    </div>
                </div>

                <ul id="options">
                    <li>
                        <button
                            type="button"
                            className="start-option start-user-option start-option-button"
                            disabled={isAdministrator === null}
                            onClick={handleAccountAction}
                        >
                            {isAdministrator ? "Switch to Guest" : "Switch to Administrator"}
                        </button>
                    </li>
                    {options.map((label) => (
                        <li key={label}>
                            <span className="start-option">{label}</span>
                        </li>
                    ))}
                </ul>
                {loginError && <p className="start-account-error" role="alert">{loginError}</p>}

                <button id="shutdown" type="button" aria-label="Shut down">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v9" />
                        <path d="M7.1 6.9a8 8 0 1 0 9.8 0" />
                    </svg>
                </button>
            </aside>
            {loginOpen && (
                <div className="start-login-backdrop">
                    <form className="start-login-dialog" onSubmit={handleLogin}>
                        <h2>Switch to Administrator</h2>
                        <label htmlFor="admin-password">Password</label>
                        <input
                            id="admin-password"
                            type="password"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={event => setPassword(event.currentTarget.value)}
                        />
                        {loginError && <p role="alert">{loginError}</p>}
                        <div>
                            <button type="button" onClick={() => setLoginOpen(false)}>Cancel</button>
                            <button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Signing in..." : "Sign in"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    )
}