import "./AboutPage.css"

export const pageLink = "about_me.html"

export default function AboutPage() {

    //
return (
    <main className="website-about">
        <a href="/">Back to Timeline home</a>
        <br/><br/><hr/><br/>

        <h1>About me</h1>
        <p>"Hi, since this is my personal portfolio, I am free to introduce myself however long I like, I suppose? Anyways, I am Dang Vu, a year 1 student of the ISE course in the University of Limerick (You've probably read that in my CV, but I feel like re-mentioning it because this course is really cool).</p>
        <p>I am a determined student who aspires to learn new things and implement some quite unconventional but effective solutions to solve problems, both real world and hypothetical.</p>
        <p>I've been greatly involved in some Model United Nation programmes before (run by student volunteers), and at one point, was a student volunteer helping write the guidebook, running the committee while also giving advice on writing the Draft Resolutions to the problem of the Persian Gulf War.</p>
        <p>That aside, I've been writing code for at least 2 years now; where my interest in writing code was kindled ever since I watched tutorials on how to make Roblox games. Well, my first attempts produced some unfathomably messy code, but I was happy then.</p>
        <p>That very experience of "solving problems" in the process of making a video game has since then led me to discover and develop upon my passion for problem solving with code. Eventually, I extended beyond just writing code for Roblox games and discovered the ISE course, where I could truly challenge myself to do vastly better than what I was in the past.</p>
        <p>Anyways, lengthy introductions aside, I am looking forward to working with you and solving whatever problem comes our way, together."</p>

        <br/><hr/><br/>

        <h3><b>Education</b></h3>
        <ul>
            <li>High School (Grade 9 - 12): The Olympia Schools, Hanoi</li>
            <li>Graduation Exam Subjects: Maths, IT, Literature, English</li>
            <li>Currently: Year 1 student at ISE program, UL</li>
            <li>Favorite ISE module: Java w/ Mr. Chris Exton</li>
        </ul><br/>

        <h3><b>Things I've done</b></h3>
        <ul>
            <li>
                <p><b>Project: </b>Website Inspector (Computer Architecture class)</p>
                <p><b>Description:</b> I made this website inspector while working in a group of 4 people. I designed the directory tree structure, implemented Windows compatibility and was the group leader leading the team. This project includes Linux and Windows compatibility, and exports your hardware data (PCI/USB devices, GPU, CPU, RAM, etc.) into a clean, readable HTML file.</p>
                <p><b>Source:</b> <a href="https://github.com/dangvu-forwork/markitechture-project"></a></p>
            </li><br/>

            <li>
                <p><b>Project: </b>This Portfolio Website</p>
                <p><b>Description:</b> I wanted to have a little different of an approach while designing my portfolio website. I don't want to have to make a new markdown file, or a new React.js file every single time I wanted to add an article as to what I'm doing here at this time. I designed the idea of the website by myself, and implemented the frontend and backend with the help of an AI assistant with very specific prompts on how to design the backend.</p>
                <p><b>Source:</b> <a href="https://github.com/dangvu-forwork/My-Portfolio-Website"></a></p>
            </li><br/>

            <li>
                <p><b>Project: </b>Art Blog (DevOps class)</p>
                <p><b>Description:</b> A blog made with the Astro framework, utilizing a flexible frontend framework that uses .mdx and Infrastructure as Code deployed on AWS. Although the blog itself was INCREDIBLY crude, actually designing it and making mistakes along the way helped me understand the DevOps cycle; including the terminologies and efficient methods for working together in a team, along with procedures for quick rollbacks, the costs of certain designs, etc. And as such, even though this blog is incomplete and definitely needs more features, I am still glad for making it.</p>
                <p><b>Source:</b> <a href="https://github.com/dangvu-forwork/my-astro-blog"></a></p>
            </li><br/>
            
        </ul><br/>

        {/* <h3><b>Achievements and Awards</b></h3>
        <ul>
            <li>
                <p><b></b></p>
            </li><br/>
            
        </ul><br/> */}


    </main>
)
    //
    
}