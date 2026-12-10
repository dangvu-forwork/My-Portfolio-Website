import PropertyEditorMenu, { type EditableComponentProps } from "../../../level1/PropertyEditorMenu"
import ColorInput from "../../../level1/inputBehaviors/ColorInput"
import ImageEffectsInput from "../../../level1/inputBehaviors/ImageEffectsInput"
import { defaultImageEffects, type ImageEffectsValue } from "../../../level1/inputBehaviors/types"
import type { ComponentAsset, PageNode, ToolMode, WebpageDocument } from "../model/types"
import HierarchyTree from "./HierarchyTree"

interface Props {
    activeTool: ToolMode
    onToolChange: (tool: ToolMode) => void
    onClose: () => void
    selectedNode?: PageNode
    selectedNodeIds: string[]
    onNodeSelect: (nodeId: string) => void
    selectedAsset?: ComponentAsset
    editorProps: EditableComponentProps | null
    groupedAssets: Record<string, ComponentAsset[]>
    componentAssetIssues: string[]
    page: WebpageDocument
    snapEnabled: boolean
    backgroundUrlInput: string
    backgroundUrlError: string | null
    canvasHeightInput: string
    canvasHeightError: string | null
    adminAuthenticated: boolean
    publishTitle: string
    publishSlug: string
    publishError: string | null
    publishMessage: string | null
    publishedUrl: string | null
    isPublishing: boolean
    publishedPages: Array<{ title: string; slug: string; publishedAt: string }>
    publishedPagesError: string | null
    isImporting: boolean
    importMessage: string | null
    localImportError: string | null
    localImportMessage: string | null
    onLayoutChange: (
        group: "position" | "size",
        axis: "x" | "y" | "width" | "height",
        channel: "scale" | "offset",
        value: string,
    ) => void
    onZIndexChange: (value: string) => void
    onReparent: (nodeId: string, parentId: string | null) => void
    onAssetAdd: (asset: ComponentAsset) => void
    onSnapChange: (enabled: boolean) => void
    onBackgroundChange: (
        field: "color" | "imageUrl" | "imageEffects" | "showGrid",
        value: string | boolean | ImageEffectsValue,
    ) => void
    onCanvasHeightChange: (value: string) => void
    onDownload: () => void
    onPreview: () => void
    onPublish: () => void
    onPublishTitleChange: (value: string) => void
    onPublishSlugChange: (value: string) => void
    onImportPublishedPage: (slug: string) => void
    onImportLocalPage: (file: File) => void
}

export default function ToolPanel({
    activeTool,
    onToolChange,
    onClose,
    selectedNode,
    selectedNodeIds,
    onNodeSelect,
    selectedAsset,
    editorProps,
    groupedAssets,
    componentAssetIssues,
    page,
    snapEnabled,
    backgroundUrlInput,
    backgroundUrlError,
    canvasHeightInput,
    canvasHeightError,
    onLayoutChange,
    onZIndexChange,
    onReparent,
    onAssetAdd,
    onSnapChange,
    onBackgroundChange,
    onCanvasHeightChange,
    onDownload,
    onPreview,
    adminAuthenticated,
    publishTitle,
    publishSlug,
    publishError,
    publishMessage,
    publishedUrl,
    isPublishing,
    publishedPages,
    publishedPagesError,
    isImporting,
    importMessage,
    localImportError,
    localImportMessage,
    onPublish,
    onPublishTitleChange,
    onPublishSlugChange,
    onImportPublishedPage,
    onImportLocalPage,
}: Props) {
    const layoutFields = selectedNode
        ? [
            { label: "Position X", group: "position", axis: "x", value: selectedNode.transform.position.x },
            { label: "Position Y", group: "position", axis: "y", value: selectedNode.transform.position.y },
            { label: "Width", group: "size", axis: "width", value: selectedNode.transform.size.width },
            { label: "Height", group: "size", axis: "height", value: selectedNode.transform.size.height },
        ] as const
        : []

    return (
        <aside id="webpage-maker-tools" className="webpage-maker__sidebar" aria-label="Webpage Maker tools">
            <header className="webpage-maker__sidebar-header">
                <h1>Tools</h1>
                <button type="button" aria-label="Close tools sidebar" onClick={onClose}>×</button>
            </header>
            <nav className="webpage-maker__tool-tabs" aria-label="Tool selection">
                {(["edit", "components", "hierarchy", "options"] as const).map(tool => (
                    <button
                        type="button"
                        key={tool}
                        aria-pressed={activeTool === tool}
                        onClick={() => onToolChange(tool)}
                    >
                        {tool[0].toUpperCase() + tool.slice(1)}
                    </button>
                ))}
            </nav>
            <section className="webpage-maker__tool-panel">
                {activeTool === "edit" && (
                    <div className="webpage-maker__tool-section">
                        <h2>{selectedAsset ? `${selectedAsset.name} properties` : selectedNode?.type === "group" ? selectedNode.name : "Edit component"}</h2>
                        {selectedNode && (
                            <section className="webpage-maker__frame-properties">
                                <h3>Component layout</h3>
                                {layoutFields.map(({ label, group, axis, value }) => (
                                    <fieldset className="webpage-maker__layout-field" key={label} disabled={selectedNode.locked}>
                                        <legend>{label}</legend>
                                        <label>
                                            <span>Scale (%)</span>
                                            <input
                                                type="number"
                                                step="any"
                                                aria-label={`${label} scale`}
                                                value={value.scale}
                                                onChange={event => onLayoutChange(group, axis, "scale", event.currentTarget.value)}
                                            />
                                        </label>
                                        <label>
                                            <span>Offset (px)</span>
                                            <input
                                                type="number"
                                                step="any"
                                                aria-label={`${label} offset`}
                                                value={value.offset}
                                                onChange={event => onLayoutChange(group, axis, "offset", event.currentTarget.value)}
                                            />
                                        </label>
                                    </fieldset>
                                ))}
                                <label className="property-editor__field">
                                    <span>Z-index</span>
                                    <input
                                        type="number"
                                        step="1"
                                        aria-label="Component z-index"
                                        disabled={selectedNode.locked}
                                        value={selectedNode.zIndex}
                                        onChange={event => onZIndexChange(event.currentTarget.value)}
                                    />
                                </label>
                            </section>
                        )}
                        {editorProps
                            ? <PropertyEditorMenu componentProps={editorProps} />
                            : selectedNode?.type === "group"
                                ? <p>Right-click the group to ungroup it.</p>
                                : <p>Select a component on the canvas to edit its properties.</p>}
                    </div>
                )}

                {activeTool === "components" && (
                    <div className="webpage-maker__tool-section">
                        <h2>Components</h2>
                        {Object.entries(groupedAssets).map(([levelName, assets]) => (
                            <section className="webpage-maker__asset-group" key={levelName}>
                                <h3>{levelName}</h3>
                                <div className="webpage-maker__asset-list">
                                    {assets.map(asset => (
                                        <button type="button" key={asset.id} onClick={() => onAssetAdd(asset)}>
                                            {asset.name}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        ))}
                        {Object.keys(groupedAssets).length === 0 && <p>No editable assets were found in level2 or above.</p>}
                        {componentAssetIssues.length > 0 && (
                            <ul className="webpage-maker__catalog-issues">
                                {componentAssetIssues.map(issue => <li key={issue}>{issue}</li>)}
                            </ul>
                        )}
                    </div>
                )}

                {activeTool === "hierarchy" && (
                    <div className="webpage-maker__tool-section">
                        <h2>Hierarchy</h2>
                        <p>Drag an element onto another element to make it a child. Drag it to Window / Canvas to move it to the root.</p>
                        <HierarchyTree
                            nodes={page.components}
                            selectedNodeIds={selectedNodeIds}
                            onSelect={onNodeSelect}
                            onReparent={onReparent}
                        />
                    </div>
                )}

                {activeTool === "options" && (
                    <>
                        <section className="webpage-maker__tool-section">
                            <h2>Options</h2>
                            <label className="webpage-maker__checkbox-field">
                                <input
                                    type="checkbox"
                                    checked={snapEnabled}
                                    onChange={event => onSnapChange(event.currentTarget.checked)}
                                />
                                <span>Snap to nearby components while moving and resizing</span>
                            </label>
                            <div className="property-editor__field">
                                <span>Page background color</span>
                                <ColorInput
                                    label="Page background color"
                                    value={page.canvas.background.color}
                                    onChange={value => {
                                        if (typeof value === "string") {
                                            onBackgroundChange("color", value)
                                        }
                                    }}
                                />
                            </div>
                            <label className="property-editor__field">
                                <span>Background image URL</span>
                                <input
                                    type="url"
                                    aria-label="Background image URL"
                                    placeholder="https://example.com/background.jpg"
                                    value={backgroundUrlInput}
                                    onChange={event => onBackgroundChange("imageUrl", event.currentTarget.value)}
                                />
                                <span>External URL only; image data is not included in the page JSON.</span>
                            </label>
                            {backgroundUrlError && <p role="alert">{backgroundUrlError}</p>}
                            <div className="property-editor__field">
                                <span>Background image effects</span>
                                <ImageEffectsInput
                                    label="Background image effects"
                                    value={page.canvas.background.imageEffects ?? defaultImageEffects}
                                    onChange={value => {
                                        if (value !== null && typeof value === "object" && "hue" in value) {
                                            onBackgroundChange("imageEffects", value)
                                        }
                                    }}
                                />
                            </div>
                            <label className="webpage-maker__checkbox-field">
                                <input
                                    type="checkbox"
                                    checked={page.canvas.background.showGrid}
                                    onChange={event => onBackgroundChange("showGrid", event.currentTarget.checked)}
                                />
                                <span>Show alignment grid</span>
                            </label>
                            <label className="property-editor__field">
                                <span>Canvas height (% of visible area)</span>
                                <input
                                    type="number"
                                    min="100"
                                    step="25"
                                    value={canvasHeightInput}
                                    onChange={event => onCanvasHeightChange(event.currentTarget.value)}
                                />
                            </label>
                            {canvasHeightError && <p role="alert">{canvasHeightError}</p>}
                            <button type="button" onClick={onDownload}>Download page JSON</button>
                            <label className="property-editor__field">
                                <span>Import page JSON from this device</span>
                                <input
                                    type="file"
                                    accept=".json,application/json"
                                    disabled={isImporting}
                                    onChange={event => {
                                        const file = event.currentTarget.files?.[0]
                                        event.currentTarget.value = ""
                                        if (file) {
                                            onImportLocalPage(file)
                                        }
                                    }}
                                />
                            </label>
                            {localImportError && <p role="alert">{localImportError}</p>}
                            {localImportMessage && <p role="status">{localImportMessage}</p>}
                            <button type="button" onClick={onPreview}>Create desktop preview</button>
                            <h3>Import published page</h3>
                            {publishedPages.length > 0 ? (
                                <div className="webpage-maker__published-list">
                                    {publishedPages.map(publishedPage => (
                                        <button
                                            type="button"
                                            key={publishedPage.slug}
                                            disabled={isImporting}
                                            onClick={() => onImportPublishedPage(publishedPage.slug)}
                                        >
                                            {publishedPage.title} <code>/{publishedPage.slug}</code>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <p>No published pages are available.</p>
                            )}
                            {publishedPagesError && <p role="alert">{publishedPagesError}</p>}
                            {importMessage && <p role="status">{importMessage}</p>}
                            <h3>Publish page</h3>
                            <label className="property-editor__field">
                                <span>Page title</span>
                                <input
                                    type="text"
                                    maxLength={120}
                                    value={publishTitle}
                                    disabled={!adminAuthenticated || isPublishing}
                                    onChange={event => onPublishTitleChange(event.currentTarget.value)}
                                />
                            </label>
                            <label className="property-editor__field">
                                <span>URL slug</span>
                                <input
                                    type="text"
                                    maxLength={64}
                                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                    placeholder="my-page"
                                    value={publishSlug}
                                    disabled={!adminAuthenticated || isPublishing}
                                    onChange={event => onPublishSlugChange(event.currentTarget.value)}
                                />
                                <span>Address: /published/{publishSlug || "your-slug"}</span>
                            </label>
                            <button
                                type="button"
                                disabled={!adminAuthenticated || isPublishing}
                                onClick={onPublish}
                            >
                                {isPublishing ? "Publishing..." : "Publish"}
                            </button>
                            {!adminAuthenticated && <p>Sign in from the Start menu to publish.</p>}
                            {publishError && <p role="alert">{publishError}</p>}
                            {publishMessage && (
                                <p role="status">
                                    {publishMessage}
                                    {publishedUrl && <> Address: <code>{publishedUrl}</code></>}
                                </p>
                            )}
                        </section>
                        <details className="webpage-maker__json-preview">
                            <summary>Page JSON preview</summary>
                            <pre>{JSON.stringify(page, null, 2)}</pre>
                        </details>
                    </>
                )}
            </section>
        </aside>
    )
}
