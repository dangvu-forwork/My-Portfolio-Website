import "./components.css"

const options = ["Guest", "Documents", "Pictures", "Music", "Games"]

export default function({ state } : {state: boolean}) {
    return (
        <div id="start-menu" style={{ display: state ? "flex" : "none" }}>
            <div className="holder">
                <div id="program-container" />
                <input type="text" id="start-searchbar" placeholder="Start Search" />
            </div>

            <aside id="option-listing">
                <div id="start-profile">
                    <div className="start-avatar" aria-hidden="true">
                        <svg viewBox="0 0 56 56">
                            <circle cx="28" cy="28" r="26" />
                            <path d="M8 48c2.6-9.2 9.5-14 20-14s17.4 4.8 20 14" />
                            <ellipse cx="28" cy="22" rx="10" ry="12" />
                            <path d="M17.5 21c.8-9.3 5.2-14 11.6-14 6 0 9.7 4.4 10.1 11.8-3.3-.4-6.7-2.3-9.5-5.3-2.7 3.4-7.3 5.7-12.2 6.2Z" />
                        </svg>
                    </div>
                </div>

                <ul id="options">
                    {options.map((label) => (
                        <li
                            className={`start-option${label === "Guest" ? " start-user-option" : ""}`}
                            key={label}
                        >
                            {label}
                        </li>
                    ))}
                </ul>

                <button id="shutdown" type="button" aria-label="Shut down">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v9" />
                        <path d="M7.1 6.9a8 8 0 1 0 9.8 0" />
                    </svg>
                </button>
            </aside>
        </div>
    )
}