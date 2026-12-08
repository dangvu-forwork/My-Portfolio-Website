import type { WebpageDocument } from "./types"

export const initialPage: WebpageDocument = {
    version: 3,
    canvas: {
        width: 100,
        height: 200,
        unit: "window-percent",
        background: {
            color: "#ffffff",
            imageUrl: "",
            showGrid: true,
        },
    },
    components: [{
        type: "component",
        id: "image-1",
        assetKey: "level2/Image",
        zIndex: 0,
        locked: false,
        props: {
            src: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=80",
            altText: "A cat sitting and looking toward the camera",
            fit: "contain",
            hue: "0",
            saturation: "100",
            brightness: "100",
        },
        transform: {
            position: { x: 38, y: 10, unit: "canvas-percent" },
            size: { width: 24, height: 55, unit: "window-percent" },
        },
    }],
}
