import "./components.css"

interface Props {
    taskIcon: React.ImgHTMLAttributes<HTMLImageElement>['src'];
    taskName: string;
    active: boolean;
    onClick: () => void;
}

export default function({ taskIcon, taskName, active, onClick }: Props){
    return <button
        type="button"
        className={`task down-gradient${active ? " active" : ""}`}
        aria-pressed={active}
        onClick={onClick}
    >
        <img src={taskIcon}/>
        <p>{taskName}</p>
    </button>
}