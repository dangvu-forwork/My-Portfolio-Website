import "./components.css"

export default function({ onClick }: { onClick: () => void }){
    return (
        <button id="start-icon" onClick={onClick}>
            <img src="/windows7.webp"/>
        </button>
    )
}