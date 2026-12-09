import { assetsById, getComponentOpacity } from "../model/assetCatalog"
import { imageEffectsStyle } from "../../../level1/inputBehaviors/ImageEffectsInput"
import { defaultImageEffects } from "../../../level1/inputBehaviors/types"
import type { PageNode, WebpageDocument } from "../model/types"

interface Props {
    document: WebpageDocument
}

function renderAsset(node: Extract<PageNode, { type: "component" }>) {
    const asset = assetsById[node.assetKey]
    if (!asset) {
        return <div role="alert">Missing asset: {node.assetKey}</div>
    }
    const AssetComponent = asset.Component
    return <AssetComponent {...node.props} />
}

function dimension(value: { scale: number; offset: number }) {
    return `calc(${value.scale}% + ${value.offset}px)`
}

function renderNode(node: PageNode) {
    return (
        <div
            key={node.id}
            style={{
                position: "absolute",
                left: dimension(node.transform.position.x),
                top: dimension(node.transform.position.y),
                width: dimension(node.transform.size.width),
                height: dimension(node.transform.size.height),
                zIndex: node.zIndex,
                overflow: "visible",
            }}
        >
            {node.type === "component" && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        containerType: "size",
                        opacity: getComponentOpacity(node.props.componentOpacity ?? node.props.opacity),
                    }}
                >
                    {renderAsset(node)}
                </div>
            )}
            {node.children.map(renderNode)}
        </div>
    )
}

export default function PagePreview({ document }: Props) {
    const backgroundUrl = document.canvas.background.imageUrl.replace(/["\\\n\r]/g, "")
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
            }}
        >
            {document.canvas.background.showGrid && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 0,
                        pointerEvents: "none",
                        backgroundImage: "linear-gradient(rgba(67, 93, 108, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(67, 93, 108, .06) 1px, transparent 1px)",
                        backgroundSize: "20px 20px",
                    }}
                />
            )}
            {backgroundUrl && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 0,
                        pointerEvents: "none",
                        backgroundImage: `url("${backgroundUrl}")`,
                        backgroundPosition: "center",
                        backgroundRepeat: "no-repeat",
                        backgroundSize: "cover",
                        ...imageEffectsStyle(document.canvas.background.imageEffects ?? defaultImageEffects),
                    }}
                />
            )}
            {document.components.map(renderNode)}
        </main>
    )
}
