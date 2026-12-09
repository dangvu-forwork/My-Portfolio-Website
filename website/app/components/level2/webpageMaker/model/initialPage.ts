import type { WebpageDocument } from "./types"
import { defaultImageEffects } from "../../../level1/inputBehaviors/types"

export const initialPage: WebpageDocument = {
    version: 4,
    canvas: {
        width: 100,
        height: 200,
        unit: "window-percent",
        background: {
            color: "#ffffff",
            imageUrl: "",
            imageEffects: defaultImageEffects,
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
            image: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=80",
            altText: "A cat sitting and looking toward the camera",
            fit: "contain",
            imageEffects: defaultImageEffects,
        },
        transform: {
            position: {
                x: { scale: 38, offset: 0 },
                y: { scale: 10, offset: 0 },
            },
            size: {
                width: { scale: 24, offset: 0 },
                height: { scale: 55, offset: 0 },
            },
        },
        children: [],
    }],
}
