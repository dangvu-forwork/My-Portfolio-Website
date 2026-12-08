import { assetsById } from "../model/assetCatalog"
import type { PageComponent, PageNode, WebpageDocument } from "../model/types"

interface Props {
    document: WebpageDocument
}

function renderAsset(component: PageComponent) {
    const asset = assetsById[component.assetKey]
    if (!asset) {
        return <div role="alert">Missing asset: {component.assetKey}</div>
    }
    const AssetComponent = asset.Component
    return <AssetComponent {...component.props} />
}

function renderNode(node: PageNode) {
    const style = {
        position: "absolute" as const,
        left: `${node.transform.position.x}%`,
        top: `${node.transform.position.y}%`,
        width: `${node.transform.size.width}${node.transform.size.unit === "pixel" ? "px" : "%"}`,
        height: `${node.transform.size.height}${node.transform.size.unit === "pixel" ? "px" : "%"}`,
        zIndex: node.zIndex,
    }

    return (
        <div key={node.id} style={style}>
            {node.type === "group" ? (
                <div style={{ position: "absolute", inset: 0 }}>
                    {node.children.map(child => (
                        <div
                            key={child.id}
                            style={{
                                position: "absolute",
                                left: `${child.transform.position.x}%`,
                                top: `${child.transform.position.y}%`,
                                width: `${child.transform.size.width}%`,
                                height: `${child.transform.size.height}%`,
                                zIndex: child.zIndex,
                            }}
                        >
                            {renderAsset(child)}
                        </div>
                    ))}
                </div>
            ) : renderAsset(node)}
        </div>
    )
}

export default function PagePreview({ document }: Props) {
    const backgroundUrl = document.canvas.background.imageUrl.replace(/["\\\n\r]/g, "")
    const backgroundLayers = [
        document.canvas.background.showGrid
            ? "linear-gradient(rgba(67, 93, 108, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(67, 93, 108, .06) 1px, transparent 1px)"
            : "",
        backgroundUrl ? `url("${backgroundUrl}")` : "",
    ].filter(Boolean).join(", ")

    return (
        <main
            style={{
                position: "relative",
                containerType: "size",
                width: "100%",
                minHeight: "100%",
                height: `${document.canvas.height}cqh`,
                overflow: "hidden",
                backgroundColor: document.canvas.background.color,
                backgroundImage: backgroundLayers || "none",
                backgroundSize: [
                    ...(document.canvas.background.showGrid ? ["20px 20px"] : []),
                    ...(backgroundUrl ? ["cover"] : []),
                ].join(", ") || undefined,
                backgroundRepeat: [
                    ...(document.canvas.background.showGrid ? ["repeat"] : []),
                    ...(backgroundUrl ? ["no-repeat"] : []),
                ].join(", ") || undefined,
            }}
        >
            {document.components.map(renderNode)}
        </main>
    )
}
