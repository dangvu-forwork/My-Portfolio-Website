export function writeLocalStorage(key: string, value: unknown): void {
    if (typeof window === "undefined") {
        throw new Error("localStorage can only be written in the browser")
    }

    const serialized = JSON.stringify(value)
    if (serialized === undefined) {
        throw new TypeError("The value cannot be serialized to localStorage")
    }

    window.localStorage.setItem(key, serialized)
}
