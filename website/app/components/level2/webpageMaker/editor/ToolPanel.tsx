import PropertyEditorMenu, { type EditableComponentProps } from "../../../level1/PropertyEditorMenu"
import type { ComponentAsset, PageNode, ToolMode, WebpageDocument } from "../model/types"
import { isSizeUnit } from "../geometry/geometry"

interface Props {
    activeTool: ToolMode
    onToolChange: (tool: ToolMode) => void
    onClose: () => void
    selectedNode?: PageNode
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
    onSizeUnitChange: (unit: "window-percent" | "pixel") => void
    onSizeChange: (axis: "width" | "height", value: string) => void
    onZIndexChange: (value: string) => void
    onLockChange: (locked: boolean) => void
    onAssetAdd: (asset: ComponentAsset) => void
    onSnapChange: (enabled: boolean) => void
    onBackgroundChange: (field: "color" | "imageUrl" | "showGrid", value: string | boolean) => void
    onCanvasHeightChange: (value: string) => void
    onDownload: () => void
    onPreview: () => void
    onPublish: () => void
    onPublishTitleChange: (value: string) => void
    onPublishSlugChange: (value: string) => void
}

export default function ToolPanel({
    activeTool,
    onToolChange,
    onClose,
    selectedNode,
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
    onSizeUnitChange,
    onSizeChange,
    onZIndexChange,
    onLockChange,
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
    onPublish,
    onPublishTitleChange,
    onPublishSlugChange,
}: Props) {
    return (
        <aside id="webpage-maker-tools" className="webpage-maker__sidebar" aria-label="Webpage Maker tools">
            <header className="webpage-maker__sidebar-header">
                <h1>Tools</h1>
                <button type="button" aria-label="Close tools sidebar" onClick={onClose}>×</button>
            </header>
            <nav className="webpage-maker__tool-tabs" aria-label="Tool selection">
                {(["edit", "components", "options"] as const).map(tool => (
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
                                <label className="property-editor__field">
                                    <span>Scale mode</span>
                                    <select
                                        aria-label="Scale mode"
                                        disabled={selectedNode.locked}
                                        value={selectedNode.transform.size.unit}
                                        onChange={event => {
                                            const unit = event.currentTarget.value
                                            if (isSizeUnit(unit)) {
                                                onSizeUnitChange(unit)
                                            }
                                        }}
                                    >
                                        <option value="window-percent">Scale with canvas</option>
                                        <option value="pixel">Fixed pixels</option>
                                    </select>
                                </label>
                                <label className="property-editor__field">
                                    <span>Width ({selectedNode.transform.size.unit === "pixel" ? "px" : "% of canvas"})</span>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        aria-label="Component width"
                                        disabled={selectedNode.locked}
                                        value={selectedNode.transform.size.width}
                                        onChange={event => onSizeChange("width", event.currentTarget.value)}
                                    />
                                </label>
                                <label className="property-editor__field">
                                    <span>Height ({selectedNode.transform.size.unit === "pixel" ? "px" : "% of canvas"})</span>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        aria-label="Component height"
                                        disabled={selectedNode.locked}
                                        value={selectedNode.transform.size.height}
                                        onChange={event => onSizeChange("height", event.currentTarget.value)}
                                    />
                                </label>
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
                                <label className="webpage-maker__checkbox-field">
                                    <input
                                        type="checkbox"
                                        aria-label="Lock movement and resizing"
                                        checked={selectedNode.locked}
                                        onChange={event => onLockChange(event.currentTarget.checked)}
                                    />
                                    <span>Lock movement and resizing</span>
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
                            <label className="property-editor__field">
                                <span>Page background color</span>
                                <input
                                    type="color"
                                    aria-label="Page background color"
                                    value={page.canvas.background.color}
                                    onChange={event => onBackgroundChange("color", event.currentTarget.value)}
                                />
                            </label>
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
                            <button type="button" onClick={onPreview}>Create desktop preview</button>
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
