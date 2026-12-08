export function readLocalStorage(key: string): unknown | null {
    if (typeof window === "undefined") {
        throw new Error("localStorage can only be read in the browser")
    }

    const value = window.localStorage.getItem(key)
    return value === null ? null : JSON.parse(value)
}
