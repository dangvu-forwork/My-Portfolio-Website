import { useEffect, useRef } from "react"
import type { EditablePropertyBehavior } from "../../level1/inputBehaviors/types"

export const editableProperties = {
    text: "TextAreaInput",
    alignment: "AlignmentInput",
    fontSize: "TextInput",
    fontFamily: 'SwitchInput:"Arial"|"Georgia"|"Times New Roman"|"Courier New"|"Verdana"|"Trebuchet MS"',
    bold: 'SwitchInput:"Off"|"On"',
    italic: 'SwitchInput:"Off"|"On"',
    scaleWithContainer: 'SwitchInput:"On"|"Off"',
    border: 'SwitchInput:"On"|"Off"',
    textColor: "ColorInput",
    borderColor: "ColorInput",
} as const satisfies Record<string, EditablePropertyBehavior>

export interface TextComponentProps {
    text: string
    alignment?: string
    fontSize: string
    fontFamily: string
    bold: string
    italic: string
    scaleWithContainer?: string
    border?: string
    textColor: string
    borderColor: string
}

export const defaultProps: TextComponentProps = {
    text: "Text",
    alignment: "Left",
    fontSize: "24",
    fontFamily: "Arial",
    bold: "Off",
    italic: "Off",
    scaleWithContainer: "Off",
    border: "Off",
    textColor: "#000000",
    borderColor: "#000000",
}

export default function Text({
    text,
    alignment,
    fontSize,
    fontFamily,
    bold,
    italic,
    scaleWithContainer,
    border,
    textColor,
    borderColor,
}: TextComponentProps) {
    const parsedFontSize = Number.parseFloat(fontSize)
    const resolvedFontSize = Number.isFinite(parsedFontSize) && parsedFontSize > 0 ? parsedFontSize : 24
    const textAlignment = alignment === "Center" ? "center" : alignment === "Right" ? "right" : "left"
    const containerRef = useRef<HTMLDivElement>(null)
    const textRef = useRef<HTMLParagraphElement>(null)

    useEffect(() => {
        if (scaleWithContainer !== "On") {
            return
        }

        function fitText() {
            const container = containerRef.current
            const paragraph = textRef.current
            if (!container || !paragraph) {
                return
            }
            const width = container.clientWidth
            const height = container.clientHeight
            if (width <= 0 || height <= 0) {
                return
            }

            let min = 0.1
            let max = Math.max(width, height)
            for (let iteration = 0; iteration < 16; iteration += 1) {
                const candidate = (min + max) / 2
                paragraph.style.fontSize = `${candidate}px`
                if (
                    paragraph.scrollWidth <= paragraph.clientWidth &&
                    paragraph.scrollHeight <= paragraph.clientHeight
                ) {
                    min = candidate
                } else {
                    max = candidate
                }
            }
            paragraph.style.fontSize = `${min}px`
        }

        const container = containerRef.current
        if (!container) {
            return
        }
        fitText()
        const observer = new ResizeObserver(fitText)
        observer.observe(container)
        return () => observer.disconnect()
    }, [text, fontFamily, bold, italic, border, scaleWithContainer])

    return (
        <div
            ref={containerRef}
            style={{ width: "100%", height: "100%", containerType: "size", overflow: "hidden" }}
        >
            <p
                ref={textRef}
                style={{
                    boxSizing: "border-box",
                    width: "100%",
                    minHeight: "100%",
                    maxHeight: "100%",
                    overflow: scaleWithContainer === "On" ? "hidden" : "auto",
                    overflowWrap: "anywhere",
                    margin: 0,
                    fontSize: scaleWithContainer === "Off"
                        ? `${resolvedFontSize}px`
                        : "1px",
                    fontWeight: bold === "On" ? "bold" : "normal",
                    fontStyle: italic === "On" ? "italic" : "normal",
                    fontFamily,
                    textAlign: textAlignment,
                    color: textColor,
                    border: border === "Off" ? "none" : `1px solid ${borderColor}`,
                    whiteSpace: "pre-wrap",
                }}
            >
                {text}
            </p>
        </div>
    )
}
