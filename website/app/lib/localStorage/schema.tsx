import { z } from "zod"
import * as DatabaseVersions from "./versions/_dbversion"
import type { PersistedWindow } from "~/behaviors/types"

export const LOCAL_STORAGE_KEY = "portfolio-session"
export const CURRENT_STORAGE_VERSION = DatabaseVersions.schemas.length - 1

interface BehaviorVersionModule {
    schemas: readonly z.ZodType<PersistedWindow>[]
    migrations: Readonly<Record<number, (value: PersistedWindow) => unknown>>
}

const importedVersionModules = import.meta.glob<BehaviorVersionModule>(
    ["./versions/*.tsx", "!./versions/_dbversion.tsx", "!./versions/behavior.tsx"],
    { eager: true },
)

const behaviorVersionModules: Record<string, BehaviorVersionModule> = {}
for (const [path, module] of Object.entries(importedVersionModules)) {
    const fileName = path.slice(path.lastIndexOf("/") + 1, -".tsx".length)
    behaviorVersionModules[fileName] = module
}

const versionTagSchema = z.object({
    version: z.number().int().nonnegative().default(0),
})

function reconcileVersioned<T>(
    value: unknown,
    schemas: readonly z.ZodType<T>[],
    migrations: Readonly<Record<number, (value: T) => unknown>>,
    label: string,
): T {
    if (schemas.length === 0) {
        throw new Error(`No schema versions are defined for ${label}`)
    }

    let version = versionTagSchema.parse(value).version
    const latestVersion = schemas.length - 1
    if (version > latestVersion) {
        throw new Error(
            `Unsupported ${label} schema version ${version}; this application supports up to ${latestVersion}`,
        )
    }

    let reconciled: unknown = value

    while (version < latestVersion) {
        const nextVersion = version + 1
        const currentSchema = schemas[version]
        const nextSchema = schemas[nextVersion]
        if (!currentSchema) {
            throw new Error(`No ${label} schema is defined for version ${version}`)
        }
        if (!nextSchema) {
            throw new Error(`No ${label} schema is defined for version ${nextVersion}`)
        }

        const currentValue = currentSchema.parse(reconciled)
        const migrate = migrations[nextVersion]
        if (migrate) {
            reconciled = migrate(currentValue)
            const migratedVersion = versionTagSchema.parse(reconciled).version
            if (migratedVersion !== nextVersion) {
                throw new Error(
                    `The ${label} migration must set version ${nextVersion}, received ${migratedVersion}`,
                )
            }
        } else {
            const currentRecord = z.record(z.string(), z.unknown()).parse(currentValue)
            reconciled = { ...currentRecord, version: nextVersion }
        }

        reconciled = nextSchema.parse(reconciled)
        version = nextVersion
    }

    const latestSchema = schemas[latestVersion]
    if (!latestSchema) {
        throw new Error(`No latest ${label} schema is defined`)
    }
    return latestSchema.parse(reconciled)
}

function getBehaviorVersionModule(behavior: string): BehaviorVersionModule {
    const module = behaviorVersionModules[behavior]
    if (!module) {
        throw new Error(`No localStorage version schemas were found for behavior "${behavior}"`)
    }
    return module
}

export function getLatestBehaviorVersion(behavior: string): number {
    const schemaCount = getBehaviorVersionModule(behavior).schemas.length
    if (schemaCount === 0) {
        throw new Error(`No schema versions are defined for behavior "${behavior}"`)
    }
    return schemaCount - 1
}

export function reconcilePersistedWindow(value: unknown): PersistedWindow {
    const { behavior } = z.object({ behavior: z.string().min(1) }).parse(value)
    const schemas = getBehaviorVersionModule(behavior)
    return reconcileVersioned(value, schemas.schemas, schemas.migrations, `behavior "${behavior}"`)
}

export interface LocalStorageSnapshot {
    version: number
    openTabs: PersistedWindow[]
}

export function createLatestSnapshot(): LocalStorageSnapshot {
    const latestSchema = DatabaseVersions.schemas[CURRENT_STORAGE_VERSION]
    if (!latestSchema) {
        throw new Error("No latest database schema is defined")
    }
    const database = latestSchema.parse({})
    return { version: database.version, openTabs: [] }
}

export function reconcileLocalStorage(value: unknown): LocalStorageSnapshot {
    if (value === null) {
        return createLatestSnapshot()
    }

    const database = reconcileVersioned(
        value,
        DatabaseVersions.schemas,
        DatabaseVersions.migrations,
        "database",
    )
    return {
        version: database.version,
        openTabs: database.openTabs.map(reconcilePersistedWindow),
    }
}
