// This is the ONLY page in this website... Because it is designed after an actual desktop environment

// css imports

import { useState } from "react"
import "./landing.css"

// component imports
import Taskbar from "~/components/level1/Taskbar"
import Start from "~/components/level1/Start"
import StartMenu from "~/components/level1/StartMenu"
import Time from "~/components/level1/Time"
import Taskholder from "~/components/level1/Taskholder"

import Background from "~/components/level1/Background"
import Filegrid from "~/components/level1/Filegrid"
import File from "~/components/level1/File"
import WindowManager from "~/lib/window/WindowManager"

export default function() {
    const [startMenuOpen, setStartMenuOpen] = useState(false)

    return (
        <Background>
            <WindowManager>
                <Filegrid>
                    <File
                        fileIcon="/favicon.ico"
                        fileName="About Me"
                        behavior="website"
                        behaviorProps={{ url: "published/about_me.html", newTab: true }}
                    />

                    <File
                        fileIcon="/favicon.ico"
                        fileName="Development"
                        behavior="website"
                        behaviorProps={{ url: "published/development.html", newTab: true }}
                    />

                    <File
                        fileIcon="/favicon.ico"
                        fileName="Learn More"
                        behavior="website"
                        behaviorProps={{ url: "published/learn_more.html", newTab: true }}
                    />

                    <File
                        fileIcon="/favicon.ico"
                        fileName="Future Plans"
                        behavior="website"
                        behaviorProps={{ url: "published/plans.html", newTab: true }}
                    />

                    {/* */}

                    <File
                        fileIcon="/favicon.ico"
                        fileName="Timeline"
                        behavior="website"
                        behaviorProps={{ url: "/" }}
                    />

                    <File
                        fileIcon="/favicon.ico"
                        fileName="Webpage Maker"
                        behavior="webpageMaker"
                        behaviorProps={{}}
                    />

                     <File
                        fileIcon="/favicon.ico"
                        fileName="Minesweeper"
                        behavior="minesweeper"
                        behaviorProps={{ gridWidth: 10, gridHeight: 10, mineCount: 10 }}
                    />
                </Filegrid>

                <StartMenu state={startMenuOpen}/>

                <Taskbar>
                    <Start onClick={() => setStartMenuOpen(open => !open)}/>

                    <Taskholder />

                    <Time/>
                </Taskbar>

            </WindowManager>
        </Background>
    )
}